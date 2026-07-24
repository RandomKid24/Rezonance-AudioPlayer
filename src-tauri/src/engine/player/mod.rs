pub mod mpv;

use std::sync::atomic::{AtomicBool, AtomicI64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, RwLock};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tokio::sync::mpsc;

use crate::engine::database::Track;
use crate::engine::settings::Settings;
use crate::error::AppResult;

use self::mpv::{MpvDiagnostic, MpvEvent, MpvHandle, PropValue};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum RepeatMode {
    Off,
    One,
    All,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PlaybackState {
    Stopped,
    Playing,
    Paused,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PlayerEvent {
    pub kind: PlayerEventKind,
    pub timestamp: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PlayerEventKind {
    TrackChanged { track_id: Option<i64> },
    PlaybackStarted { track_id: i64 },
    PlaybackPaused { position_ms: i64 },
    PlaybackResumed { position_ms: i64 },
    PlaybackStopped,
    PlaybackFinished { track_id: i64 },
    PositionChanged { position_ms: i64, duration_ms: i64 },
    VolumeChanged { volume: f64 },
    MuteChanged { muted: bool },
    Error { message: String },
}

struct PlayerInner {
    state: AtomicUsize,
    volume: Mutex<f64>,
    muted: AtomicBool,
    position_ms: AtomicI64,
    duration_ms: AtomicI64,
    current_track: Mutex<Option<Track>>,
    queue: Mutex<Vec<Track>>,
    queue_index: AtomicI64,
    shuffle: AtomicBool,
    repeat: AtomicUsize,
    crossfade_enabled: AtomicBool,
    crossfade_duration: Mutex<f64>,
}

impl Default for PlayerInner {
    fn default() -> Self {
        Self {
            state: AtomicUsize::new(0),
            volume: Mutex::new(0.8),
            muted: AtomicBool::new(false),
            position_ms: AtomicI64::new(0),
            duration_ms: AtomicI64::new(0),
            current_track: Mutex::new(None),
            queue: Mutex::new(Vec::new()),
            queue_index: AtomicI64::new(-1),
            shuffle: AtomicBool::new(false),
            repeat: AtomicUsize::new(0),
            crossfade_enabled: AtomicBool::new(false),
            crossfade_duration: Mutex::new(5.0),
        }
    }
}

pub struct PlayerEngine {
    inner: Arc<PlayerInner>,
    mpv: Option<Arc<MpvHandle>>,
    event_tx: mpsc::UnboundedSender<PlayerEvent>,
    event_rx: RwLock<Option<mpsc::UnboundedReceiver<PlayerEvent>>>,
}

impl PlayerEngine {
    pub fn new() -> Self {
        let (event_tx, event_rx) = mpsc::unbounded_channel();
        let inner = Arc::new(PlayerInner::default());

        let mpv = match MpvHandle::new() {
            Ok(handle) => {
                tracing::info!("libmpv2 initialized successfully");
                Some(Arc::new(handle))
            }
            Err(e) => {
                tracing::error!("Failed to initialize libmpv2: {}", e);
                None
            }
        };

        let engine = Self {
            inner: inner.clone(),
            mpv: mpv.clone(),
            event_tx: event_tx.clone(),
            event_rx: RwLock::new(Some(event_rx)),
        };

        // Start mpv event loop thread
        if let Some(ref mpv_ref) = mpv {
            let inner_ev = inner.clone();
            let event_tx_ev = event_tx.clone();
            let mpv_clone = mpv_ref.clone();
            std::thread::Builder::new()
                .name("mpv-event-loop".into())
                .spawn(move || {
                    Self::mpv_event_loop(mpv_clone, inner_ev, event_tx_ev);
                })
                .ok();
        }

        // Start position polling thread (polls mpv every 200ms)
        if let Some(ref mpv_ref) = mpv {
            let inner_pos = inner.clone();
            let event_tx_pos = event_tx.clone();
            let mpv_clone = mpv_ref.clone();
            std::thread::Builder::new()
                .name("position-poller".into())
                .spawn(move || {
                    Self::position_poll_loop(mpv_clone, inner_pos, event_tx_pos);
                })
                .ok();
        }

        engine
    }

    fn mpv_event_loop(
        mpv: Arc<MpvHandle>,
        inner: Arc<PlayerInner>,
        event_tx: mpsc::UnboundedSender<PlayerEvent>,
    ) {
        tracing::info!("mpv event loop started");
        loop {
            match mpv.wait_event(0.5) {
                Some(MpvEvent::StartFile) => {
                    tracing::info!("mpv: file starting");
                }
                Some(MpvEvent::EndFile { reason }) => {
                    // reason 0 = unknown, 1 = stop, 2 = quit, 3 = error, 4 = natural end
                    tracing::info!("mpv: end of file (reason: {})", reason);
                    if reason == 4 || reason == 0 {
                        // Natural end or unknown - advance queue
                        let current_idx = inner.queue_index.load(Ordering::Relaxed);
                        let queue = inner.queue.lock().unwrap();
                        let track_id = queue.get(current_idx as usize).and_then(|t| t.id);
                        drop(queue);
                        if let Some(id) = track_id {
                            let _ = event_tx.send(PlayerEvent {
                                kind: PlayerEventKind::PlaybackFinished { track_id: id },
                                timestamp: now_millis(),
                            });
                        }
                        inner.position_ms.store(0, Ordering::Relaxed);
                        inner.state.store(0, Ordering::Relaxed);
                    } else if reason == 3 {
                        tracing::error!("mpv: playback error (reason=3)");
                        inner.state.store(0, Ordering::Relaxed);
                        let _ = event_tx.send(PlayerEvent {
                            kind: PlayerEventKind::Error {
                                message: "mpv playback error".into(),
                            },
                            timestamp: now_millis(),
                        });
                    }
                }
                Some(MpvEvent::PropertyChanged { name, value }) => {
                    match name.as_str() {
                        "pause" => {
                            if let PropValue::Bool(paused) = value {
                                let state_val = if paused { 2 } else { 1 };
                                inner.state.store(state_val, Ordering::Relaxed);
                            }
                        }
                        "mute" => {
                            if let PropValue::Bool(muted) = value {
                                inner.muted.store(muted, Ordering::Relaxed);
                            }
                        }
                        "eof-reached" => {
                            if let PropValue::Bool(reached) = value {
                                if reached {
                                    tracing::info!("mpv: eof reached");
                                }
                            }
                        }
                        _ => {}
                    }
                }
                Some(MpvEvent::LogMessage { level, prefix, text }) => {
                    // mpv log levels: 0=terminal, 1=panic, 2=fatal, 3=error,
                    // 4=warn, 5=info, 6=status, 7=v, 8=trace, 9=debug
                    match level {
                        0..=3 => tracing::error!("mpv[{}] {}: {}", level, prefix, text.trim()),
                        4 => tracing::warn!("mpv[{}] {}: {}", level, prefix, text.trim()),
                        5..=6 => tracing::debug!("mpv[{}] {}: {}", level, prefix, text.trim()),
                        _ => tracing::trace!("mpv[{}] {}: {}", level, prefix, text.trim()),
                    }
                }
                None => {}
            }
        }
    }

    fn position_poll_loop(
        mpv: Arc<MpvHandle>,
        inner: Arc<PlayerInner>,
        event_tx: mpsc::UnboundedSender<PlayerEvent>,
    ) {
        tracing::info!("position poll loop started");
        loop {
            std::thread::sleep(Duration::from_millis(200));

            let state = inner.state.load(Ordering::Relaxed);
            if state == 0 {
                continue; // stopped, don't poll
            }

            // Read actual position from mpv
            if let Ok(pos_secs) = mpv.get_property_number("time-pos") {
                let pos_ms = (pos_secs * 1000.0) as i64;
                inner.position_ms.store(pos_ms, Ordering::Relaxed);

                let dur_secs = mpv.get_property_number("duration").unwrap_or(0.0);
                let dur_ms = (dur_secs * 1000.0) as i64;
                inner.duration_ms.store(dur_ms, Ordering::Relaxed);

                let _ = event_tx.send(PlayerEvent {
                    kind: PlayerEventKind::PositionChanged {
                        position_ms: pos_ms as i64,
                        duration_ms: dur_ms as i64,
                    },
                    timestamp: now_millis(),
                });
            }
        }
    }

    pub fn take_event_rx(&self) -> Option<mpsc::UnboundedReceiver<PlayerEvent>> {
        self.event_rx.write().unwrap().take()
    }

    pub fn play_track(&self, track: Track) -> AppResult<()> {
        let track_id = track.id.unwrap_or(0);
        let path = track.file_path.clone();

        tracing::info!("play_track ENTER: id={}, file={}", track_id, path);
        tracing::info!(
            "play_track file exists: {}",
            std::path::Path::new(&path).exists()
        );

        if let Some(ref mpv) = self.mpv {
            let vol = *self.inner.volume.lock().unwrap();
            let is_muted = self.inner.muted.load(Ordering::Relaxed);
            let vol_str = format!("{:.1}", vol * 100.0);
            tracing::info!("play_track: applying volume={}%, muted={}", vol * 100.0, is_muted);
            let _ = mpv.set_property_string("mute", if is_muted { "yes" } else { "no" });

            tracing::info!("play_track: calling mpv loadfile...");
            if let Err(e) = mpv.load_file(&path) {
                tracing::error!("play_track: mpv load_file FAILED: {}", e);
                self.send_event(PlayerEventKind::Error {
                    message: format!("Failed to load: {}", e),
                });
                return Err(e);
            }
            tracing::info!("play_track: mpv loadfile returned OK");

            // Wait for mpv to open the audio output and start decoding
            for attempt in 1..=10 {
                std::thread::sleep(Duration::from_millis(50));
                let diag = mpv.get_diagnostic();
                if diag.ao.is_some() {
                    tracing::info!("play_track: audio output opened after {}ms ({})", attempt * 50, diag.ao.as_deref().unwrap_or("?"));
                    break;
                }
                if attempt == 10 {
                    tracing::warn!("play_track: audio output still not open after 500ms — ao may be unavailable");
                }
            }

            // Set volume AFTER the file is loaded and AO is open
            let _ = mpv.set_property_string("volume", &vol_str);
            let _ = mpv.set_property_string("mute", if is_muted { "yes" } else { "no" });

            let diag = mpv.get_diagnostic();
            tracing::info!(
                "play_track diagnostic: vol={}, mute={}, ao={:?}, core_idle={}",
                diag.volume,
                diag.mute,
                diag.ao,
                diag.core_idle
            );
        } else {
            tracing::error!("play_track: NO mpv handle available!");
            self.send_event(PlayerEventKind::Error {
                message: "Player engine not initialized".into(),
            });
            return Err(crate::error::AppError::Player(
                "Player engine not initialized".into(),
            ));
        }

        *self.inner.current_track.lock().unwrap() = Some(track);
        self.inner.position_ms.store(0, Ordering::Relaxed);
        self.inner.state.store(1, Ordering::Relaxed);
        self.send_event(PlayerEventKind::PlaybackStarted { track_id });
        tracing::info!("play_track EXIT OK: id={}", track_id);
        Ok(())
    }

    pub fn play_queue(&self, tracks: Vec<Track>, start_index: usize) -> AppResult<()> {
        tracing::info!(
            "play_queue ENTER: queue_length={}, start_index={}",
            tracks.len(),
            start_index
        );
        {
            let mut queue = self.inner.queue.lock().unwrap();
            *queue = tracks;
            self.inner
                .queue_index
                .store(start_index as i64, Ordering::Relaxed);
        }
        match self.get_current_track_from_queue() {
            Some(track) => {
                tracing::info!(
                    "play_queue selected track: id={:?}, file={}",
                    track.id,
                    track.file_path
                );
                self.play_track(track)
            }
            None => {
                tracing::warn!("play_queue: no track at index — queue empty or index out of bounds");
                Ok(())
            }
        }
    }

    pub fn pause(&self) -> AppResult<()> {
        if let Some(ref mpv) = self.mpv {
            let _ = mpv.set_property_string("pause", "yes");
        }
        self.inner.state.store(2, Ordering::Relaxed);
        let pos = self.inner.position_ms.load(Ordering::Relaxed) as i64;
        self.send_event(PlayerEventKind::PlaybackPaused { position_ms: pos });
        Ok(())
    }

    pub fn resume(&self) -> AppResult<()> {
        if let Some(ref mpv) = self.mpv {
            let _ = mpv.set_property_string("pause", "no");
        }
        self.inner.state.store(1, Ordering::Relaxed);
        let pos = self.inner.position_ms.load(Ordering::Relaxed) as i64;
        self.send_event(PlayerEventKind::PlaybackResumed { position_ms: pos });
        Ok(())
    }

    pub fn toggle_play(&self) -> AppResult<()> {
        match self.get_state() {
            PlaybackState::Playing => self.pause(),
            PlaybackState::Paused => self.resume(),
            PlaybackState::Stopped => {
                if let Some(track) = self.get_current_track() {
                    self.play_track(track)?;
                }
                Ok(())
            }
        }
    }

    pub fn stop(&self) -> AppResult<()> {
        if let Some(ref mpv) = self.mpv {
            let _ = mpv.command(&["stop"]);
        }
        self.inner.state.store(0, Ordering::Relaxed);
        self.inner.position_ms.store(0, Ordering::Relaxed);
        self.inner.duration_ms.store(0, Ordering::Relaxed);
        self.send_event(PlayerEventKind::PlaybackStopped);
        Ok(())
    }

    pub fn next(&self) -> AppResult<Option<Track>> {
        let mut idx = self.inner.queue_index.load(Ordering::Relaxed);
        let queue = self.inner.queue.lock().unwrap();
        if queue.is_empty() {
            return Ok(None);
        }

        let repeat = RepeatMode::from_usize(self.inner.repeat.load(Ordering::Relaxed));
        idx += 1;
        if idx >= queue.len() as i64 {
            match repeat {
                RepeatMode::All => idx = 0,
                RepeatMode::Off => {
                    drop(queue);
                    self.stop()?;
                    return Ok(None);
                }
                RepeatMode::One => idx -= 1,
            }
        }

        self.inner.queue_index.store(idx, Ordering::Relaxed);
        if let Some(track) = queue.get(idx as usize).cloned() {
            drop(queue);
            self.play_track(track.clone())?;
            Ok(Some(track))
        } else {
            Ok(None)
        }
    }

    pub fn previous(&self) -> AppResult<Option<Track>> {
        let pos = self.inner.position_ms.load(Ordering::Relaxed);
        if pos > 3000 {
            self.seek(Duration::from_millis(0))?;
            return Ok(self.get_current_track());
        }

        let mut idx = self.inner.queue_index.load(Ordering::Relaxed);
        let queue = self.inner.queue.lock().unwrap();
        if queue.is_empty() {
            return Ok(None);
        }

        idx -= 1;
        if idx < 0 {
            idx = queue.len() as i64 - 1;
        }

        self.inner.queue_index.store(idx, Ordering::Relaxed);
        if let Some(track) = queue.get(idx as usize).cloned() {
            drop(queue);
            self.play_track(track.clone())?;
            Ok(Some(track))
        } else {
            Ok(None)
        }
    }

    pub fn seek(&self, position: Duration) -> AppResult<()> {
        if let Some(ref mpv) = self.mpv {
            let seek_secs = position.as_secs_f64();
            let _ = mpv.command(&["seek", &format!("{:.3}", seek_secs), "absolute"]);
        }
        let pos_ms = position.as_millis() as i64;
        self.inner.position_ms.store(pos_ms, Ordering::Relaxed);
        Ok(())
    }

    pub fn seek_relative(&self, offset_ms: i64) -> AppResult<()> {
        if let Some(ref mpv) = self.mpv {
            let offset_secs = offset_ms as f64 / 1000.0;
            let cmd = format!("{:+.3}", offset_secs);
            let _ = mpv.command(&["seek", &cmd, "relative"]);
        }
        Ok(())
    }

    pub fn set_volume(&self, volume: f64) -> AppResult<()> {
        let clamped = volume.clamp(0.0, 1.0);
        *self.inner.volume.lock().unwrap() = clamped;
        if let Some(ref mpv) = self.mpv {
            let vol_str = format!("{:.1}", clamped * 100.0);
            if let Err(e) = mpv.set_property_string("volume", &vol_str) {
                tracing::warn!("set_volume failed: {}", e);
            } else {
                tracing::info!("set_volume -> {} ({}%)", clamped, vol_str);
            }
            if clamped <= 0.001 {
                let _ = mpv.set_property_string("mute", "yes");
            } else {
                self.inner.muted.store(false, Ordering::Relaxed);
                let _ = mpv.set_property_string("mute", "no");
            }
        }
        self.send_event(PlayerEventKind::VolumeChanged { volume: clamped });
        Ok(())
    }

    pub fn toggle_mute(&self) -> AppResult<bool> {
        let prev = self.inner.muted.load(Ordering::Relaxed);
        let new = !prev;
        self.inner.muted.store(new, Ordering::Relaxed);
        if let Some(ref mpv) = self.mpv {
            let _ = mpv.set_property_string("mute", if new { "yes" } else { "no" });
        }
        self.send_event(PlayerEventKind::MuteChanged { muted: new });
        Ok(new)
    }

    pub fn set_mute(&self, muted: bool) -> AppResult<()> {
        self.inner.muted.store(muted, Ordering::Relaxed);
        if let Some(ref mpv) = self.mpv {
            let _ = mpv.set_property_string("mute", if muted { "yes" } else { "no" });
        }
        self.send_event(PlayerEventKind::MuteChanged { muted });
        Ok(())
    }

    pub fn toggle_shuffle(&self) -> bool {
        let prev = self.inner.shuffle.load(Ordering::Relaxed);
        self.inner.shuffle.store(!prev, Ordering::Relaxed);
        !prev
    }

    pub fn set_repeat(&self, mode: RepeatMode) {
        self.inner.repeat.store(mode as usize, Ordering::Relaxed);
    }

    pub fn cycle_repeat(&self) -> RepeatMode {
        let current = RepeatMode::from_usize(self.inner.repeat.load(Ordering::Relaxed));
        let next = match current {
            RepeatMode::Off => RepeatMode::All,
            RepeatMode::All => RepeatMode::One,
            RepeatMode::One => RepeatMode::Off,
        };
        self.inner.repeat.store(next as usize, Ordering::Relaxed);
        next
    }

    pub fn add_to_queue(&self, track: Track) {
        self.inner.queue.lock().unwrap().push(track);
    }

    pub fn remove_from_queue(&self, index: usize) -> Option<Track> {
        let mut queue = self.inner.queue.lock().unwrap();
        if index < queue.len() {
            let removed = queue.remove(index);
            let current_idx = self.inner.queue_index.load(Ordering::Relaxed);
            if (index as i64) < current_idx {
                self.inner
                    .queue_index
                    .store(current_idx - 1, Ordering::Relaxed);
            }
            Some(removed)
        } else {
            None
        }
    }

    pub fn clear_queue(&self) {
        self.inner.queue.lock().unwrap().clear();
        self.inner.queue_index.store(-1, Ordering::Relaxed);
    }

    pub fn set_crossfade(&self, enabled: bool, duration: f64) {
        self.inner
            .crossfade_enabled
            .store(enabled, Ordering::Relaxed);
        *self.inner.crossfade_duration.lock().unwrap() = duration;
    }

    pub fn apply_settings(&self, settings: &Settings) {
        self.set_crossfade(
            settings.playback.crossfade_enabled,
            settings.playback.crossfade_duration,
        );

        // Apply saved volume
        let _ = self.set_volume(settings.playback.volume);
        let _ = self.set_mute(settings.playback.mute);

        if let Some(ref mpv) = self.mpv {
            let gapless = if settings.playback.gapless_playback { "yes" } else { "no" };
            let _ = mpv.set_property_string("gapless-playback", gapless);

            let channels = match settings.audio.channels.as_str() {
                "mono" => "mono",
                "surround" => "5.1",
                _ => "stereo",
            };
            let _ = mpv.set_property_string("audio-channels", channels);

            if settings.playback.replay_gain_enabled {
                let _ = mpv.set_property_string("replaygain", "yes");
                let mode = match settings.playback.replay_gain_mode.as_str() {
                    "album" => "album",
                    "auto" => "auto",
                    _ => "track",
                };
                let _ = mpv.set_property_string("replaygain-mode", mode);
                let preamp = format!("{:.1}", settings.playback.replay_gain_preamp);
                let _ = mpv.set_property_string("replaygain-preamp", &preamp);
            } else {
                let _ = mpv.set_property_string("replaygain", "no");
            }

            if settings.audio.enable_eq && !settings.audio.eq_bands.is_empty() {
                let bands: Vec<String> = settings
                    .audio
                    .eq_bands
                    .iter()
                    .map(|v| format!("{:.1}", v))
                    .collect();
                let eq_str = bands.join(",");
                let _ = mpv.set_property_string("equalizer", &eq_str);
            }

            let normalize = if settings.audio.volume_normalize { "yes" } else { "no" };
            let _ = mpv.set_property_string("audio-normalize-downmix", normalize);

            tracing::info!(
                "Applied settings: gapless={}, channels={}, replaygain={}, eq={}, normalize={}",
                settings.playback.gapless_playback,
                settings.audio.channels,
                settings.playback.replay_gain_enabled,
                settings.audio.enable_eq,
                settings.audio.volume_normalize,
            );
        }
    }

    pub fn get_state(&self) -> PlaybackState {
        match self.inner.state.load(Ordering::Relaxed) {
            0 => PlaybackState::Stopped,
            1 => PlaybackState::Playing,
            2 => PlaybackState::Paused,
            _ => PlaybackState::Stopped,
        }
    }

    pub fn get_volume(&self) -> f64 {
        *self.inner.volume.lock().unwrap()
    }

    pub fn is_muted(&self) -> bool {
        self.inner.muted.load(Ordering::Relaxed)
    }

    pub fn get_position(&self) -> Duration {
        Duration::from_millis(self.inner.position_ms.load(Ordering::Relaxed) as u64)
    }

    pub fn get_duration(&self) -> Duration {
        Duration::from_millis(self.inner.duration_ms.load(Ordering::Relaxed) as u64)
    }

    pub fn get_current_track(&self) -> Option<Track> {
        self.inner.current_track.lock().unwrap().clone()
    }

    pub fn get_current_track_from_queue(&self) -> Option<Track> {
        let idx = self.inner.queue_index.load(Ordering::Relaxed);
        if idx >= 0 {
            self.inner.queue.lock().unwrap().get(idx as usize).cloned()
        } else {
            None
        }
    }

    pub fn get_queue(&self) -> Vec<Track> {
        self.inner.queue.lock().unwrap().clone()
    }

    pub fn get_queue_index(&self) -> isize {
        self.inner.queue_index.load(Ordering::Relaxed) as isize
    }

    pub fn get_queue_length(&self) -> usize {
        self.inner.queue.lock().unwrap().len()
    }

    pub fn is_shuffled(&self) -> bool {
        self.inner.shuffle.load(Ordering::Relaxed)
    }

    pub fn get_repeat_mode(&self) -> RepeatMode {
        RepeatMode::from_usize(self.inner.repeat.load(Ordering::Relaxed))
    }

    pub fn set_track_duration(&self, duration: Duration) {
        self.inner
            .duration_ms
            .store(duration.as_millis() as i64, Ordering::Relaxed);
    }

    pub fn get_mpv_diagnostic(&self) -> Option<MpvDiagnostic> {
        self.mpv.as_ref().map(|m| m.get_diagnostic())
    }

    fn send_event(&self, kind: PlayerEventKind) {
        let event = PlayerEvent {
            kind,
            timestamp: now_millis(),
        };
        let _ = self.event_tx.send(event);
    }
}

fn now_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

impl RepeatMode {
    pub fn from_u32(v: u32) -> Self {
        match v {
            0 => RepeatMode::Off,
            1 => RepeatMode::One,
            2 => RepeatMode::All,
            _ => RepeatMode::Off,
        }
    }

    pub fn from_usize(v: usize) -> Self {
        Self::from_u32(v as u32)
    }
}

impl Default for PlayerEngine {
    fn default() -> Self {
        Self::new()
    }
}
