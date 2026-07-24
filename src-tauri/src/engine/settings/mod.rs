use std::fs;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use crate::error::AppResult;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub general: GeneralSettings,
    pub playback: PlaybackSettings,
    pub library: LibrarySettings,
    pub audio: AudioSettings,
    pub network: NetworkSettings,
    pub ui: UISettings,
    pub privacy: PrivacySettings,
    pub shortcuts: ShortcutSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct GeneralSettings {
    pub language: String,
    pub start_on_login: bool,
    pub minimize_to_tray: bool,
    pub close_to_tray: bool,
    pub check_updates: bool,
    pub portable_mode: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct PlaybackSettings {
    pub volume: f64,
    pub mute: bool,
    pub crossfade_enabled: bool,
    pub crossfade_duration: f64,
    pub gapless_playback: bool,
    pub replay_gain_enabled: bool,
    pub replay_gain_mode: String,
    pub replay_gain_preamp: f64,
    pub output_device: Option<String>,
    pub audio_device: Option<String>,
    pub start_playback_on_startup: bool,
    pub last_playback_position: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct LibrarySettings {
    pub scan_paths: Vec<String>,
    pub auto_scan: bool,
    pub scan_interval_minutes: i64,
    pub file_extensions: Vec<String>,
    pub exclude_patterns: Vec<String>,
    pub cover_art_filenames: Vec<String>,
    pub watch_for_changes: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct AudioSettings {
    pub output_format: String,
    pub sample_rate: i64,
    pub bit_depth: i64,
    pub channels: String,
    pub enable_eq: bool,
    pub eq_preset: Option<String>,
    pub eq_bands: Vec<f64>,
    pub eq_preamp: f64,
    pub enable_reverb: bool,
    pub reverb_room_size: f64,
    pub reverb_damping: f64,
    pub enable_compressor: bool,
    pub volume_normalize: bool,
    pub normalization_target: f64,
    pub loudness_target: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct NetworkSettings {
    pub proxy_enabled: bool,
    pub proxy_url: Option<String>,
    pub proxy_username: Option<String>,
    pub proxy_password_id: Option<String>,
    pub smb_username: Option<String>,
    pub smb_password_id: Option<String>,
    pub smb_domain: Option<String>,
    pub ftp_username: Option<String>,
    pub ftp_password_id: Option<String>,
    pub webdav_username: Option<String>,
    pub webdav_password_id: Option<String>,
    pub plex_url: Option<String>,
    pub plex_token_id: Option<String>,
    pub jellyfin_url: Option<String>,
    pub jellyfin_token_id: Option<String>,
    pub emby_url: Option<String>,
    pub emby_token_id: Option<String>,
    pub navidrome_url: Option<String>,
    pub navidrome_username: Option<String>,
    pub navidrome_password_id: Option<String>,
    pub dlna_enabled: bool,
    pub stream_buffer_size: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct UISettings {
    pub theme: String,
    pub accent_color: String,
    pub font_size: i64,
    pub ui_density: String,
    pub show_album_art: bool,
    pub show_status_bar: bool,
    pub show_sidebar: bool,
    pub sidebar_width: i64,
    pub library_view: String,
    pub sort_by: String,
    pub sort_direction: String,
    pub now_playing_bar_style: String,
    pub blur_album_art: bool,
    pub animations_enabled: bool,
    pub window_opacity: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct PrivacySettings {
    pub lastfm_scrobble: bool,
    // TODO: Migrate session/token fields to platform keychain (macOS Keychain, Windows Credential Manager, Linux Secret Service)
    pub lastfm_session_id: Option<String>,
    pub listenbrainz_token: Option<String>,
    pub google_analytics: bool,
    pub crash_reporting: bool,
    pub usage_statistics: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct ShortcutSettings {
    pub global_play_pause: Option<String>,
    pub global_next: Option<String>,
    pub global_previous: Option<String>,
    pub global_volume_up: Option<String>,
    pub global_volume_down: Option<String>,
    pub global_mute: Option<String>,
    pub global_stop: Option<String>,
    pub app_play_pause: Option<String>,
    pub app_next: Option<String>,
    pub app_previous: Option<String>,
    pub app_volume_up: Option<String>,
    pub app_volume_down: Option<String>,
    pub app_mute: Option<String>,
    pub app_search: Option<String>,
    pub app_fullscreen: Option<String>,
    pub app_mini_player: Option<String>,
    pub app_settings: Option<String>,
    pub app_new_playlist: Option<String>,
    pub app_toggle_sidebar: Option<String>,
    pub app_shuffle: Option<String>,
    pub app_repeat: Option<String>,
    pub app_skip_forward: Option<String>,
    pub app_skip_backward: Option<String>,
    pub app_favorite: Option<String>,
}

impl Default for GeneralSettings {
    fn default() -> Self {
        Self {
            language: "en".to_string(),
            start_on_login: false,
            minimize_to_tray: true,
            close_to_tray: false,
            check_updates: true,
            portable_mode: false,
        }
    }
}

impl Default for PlaybackSettings {
    fn default() -> Self {
        Self {
            volume: 0.8,
            mute: false,
            crossfade_enabled: false,
            crossfade_duration: 5.0,
            gapless_playback: true,
            replay_gain_enabled: false,
            replay_gain_mode: "track".to_string(),
            replay_gain_preamp: 0.0,
            output_device: None,
            audio_device: None,
            start_playback_on_startup: false,
            last_playback_position: None,
        }
    }
}

impl Default for LibrarySettings {
    fn default() -> Self {
        Self {
            scan_paths: Vec::new(),
            auto_scan: true,
            scan_interval_minutes: 30,
            file_extensions: vec![
                "mp3".to_string(),
                "flac".to_string(),
                "wav".to_string(),
                "aac".to_string(),
                "ogg".to_string(),
                "opus".to_string(),
                "wma".to_string(),
                "m4a".to_string(),
                "aiff".to_string(),
                "alac".to_string(),
                "dsd".to_string(),
                "ape".to_string(),
                "mp4".to_string(),
                "mkv".to_string(),
                "avi".to_string(),
                "mov".to_string(),
                "webm".to_string(),
            ],
            exclude_patterns: vec![
                ".*".to_string(),
                #[cfg(target_os = "windows")]
                "Thumbs.db".to_string(),
                #[cfg(target_os = "windows")]
                "desktop.ini".to_string(),
                #[cfg(target_os = "windows")]
                "IconCache.db".to_string(),
                #[cfg(target_os = "macos")]
                ".DS_Store".to_string(),
                #[cfg(target_os = "linux")]
                ".directory".to_string(),
            ],
            cover_art_filenames: vec![
                "cover".to_string(),
                "folder".to_string(),
                "album".to_string(),
                "front".to_string(),
            ],
            watch_for_changes: true,
        }
    }
}

impl Default for AudioSettings {
    fn default() -> Self {
        Self {
            output_format: "automatic".to_string(),
            sample_rate: 48000,
            bit_depth: 16,
            channels: "stereo".to_string(),
            enable_eq: false,
            eq_preset: None,
            eq_bands: vec![0.0; 10],
            eq_preamp: 0.0,
            enable_reverb: false,
            reverb_room_size: 0.5,
            reverb_damping: 0.5,
            enable_compressor: false,
            volume_normalize: false,
            normalization_target: -14.0,
            loudness_target: -14.0,
        }
    }
}

impl Default for NetworkSettings {
    fn default() -> Self {
        Self {
            proxy_enabled: false,
            proxy_url: None,
            proxy_username: None,
            proxy_password_id: None,
            smb_username: None,
            smb_password_id: None,
            smb_domain: None,
            ftp_username: None,
            ftp_password_id: None,
            webdav_username: None,
            webdav_password_id: None,
            plex_url: None,
            plex_token_id: None,
            jellyfin_url: None,
            jellyfin_token_id: None,
            emby_url: None,
            emby_token_id: None,
            navidrome_url: None,
            navidrome_username: None,
            navidrome_password_id: None,
            dlna_enabled: false,
            stream_buffer_size: 64,
        }
    }
}

impl Default for UISettings {
    fn default() -> Self {
        Self {
            theme: "dark".to_string(),
            accent_color: "#6366f1".to_string(),
            font_size: 14,
            ui_density: "normal".to_string(),
            show_album_art: true,
            show_status_bar: true,
            show_sidebar: true,
            sidebar_width: 240,
            library_view: "detailed_list".to_string(),
            sort_by: "title".to_string(),
            sort_direction: "asc".to_string(),
            now_playing_bar_style: "full".to_string(),
            blur_album_art: true,
            animations_enabled: true,
            window_opacity: 1.0,
        }
    }
}

impl Default for PrivacySettings {
    fn default() -> Self {
        Self {
            lastfm_scrobble: false,
            lastfm_session_id: None,
            listenbrainz_token: None,
            google_analytics: false,
            crash_reporting: true,
            usage_statistics: false,
        }
    }
}

impl Default for ShortcutSettings {
    fn default() -> Self {
        Self {
            global_play_pause: Some("CmdOrCtrl+Shift+Space".to_string()),
            global_next: Some("CmdOrCtrl+Shift+Right".to_string()),
            global_previous: Some("CmdOrCtrl+Shift+Left".to_string()),
            global_volume_up: None,
            global_volume_down: None,
            global_mute: None,
            global_stop: None,
            app_play_pause: Some("Space".to_string()),
            app_next: Some("CmdOrCtrl+Shift+Right".to_string()),
            app_previous: Some("CmdOrCtrl+Shift+Left".to_string()),
            app_skip_forward: Some("CmdOrCtrl+Right".to_string()),
            app_skip_backward: Some("CmdOrCtrl+Left".to_string()),
            app_volume_up: Some("CmdOrCtrl+Up".to_string()),
            app_volume_down: Some("CmdOrCtrl+Down".to_string()),
            app_mute: Some("CmdOrCtrl+M".to_string()),
            app_search: Some("CmdOrCtrl+F".to_string()),
            app_fullscreen: Some("F11".to_string()),
            app_mini_player: Some("CmdOrCtrl+Shift+M".to_string()),
            app_settings: Some("CmdOrCtrl+,".to_string()),
            app_new_playlist: Some("CmdOrCtrl+N".to_string()),
            app_toggle_sidebar: Some("CmdOrCtrl+B".to_string()),
            app_shuffle: Some("S".to_string()),
            app_repeat: Some("R".to_string()),
            app_favorite: Some("CmdOrCtrl+L".to_string()),
        }
    }
}

impl Settings {
    pub fn load(settings_path: &PathBuf) -> Self {
        if settings_path.exists() {
            match fs::read_to_string(settings_path) {
                Ok(content) => match serde_json::from_str::<Settings>(&content) {
                    Ok(settings) => settings,
                    Err(e) => {
                        tracing::warn!("Failed to parse settings, using defaults: {}", e);
                        Self::default()
                    }
                },
                Err(e) => {
                    tracing::warn!("Failed to read settings file: {}", e);
                    Self::default()
                }
            }
        } else {
            let settings = Self::default();
            if let Err(e) = settings.save(settings_path) {
                tracing::warn!("Failed to save default settings: {}", e);
            }
            settings
        }
    }

    pub fn save(&self, settings_path: &PathBuf) -> AppResult<()> {
        if let Some(parent) = settings_path.parent() {
            fs::create_dir_all(parent)?;
        }
        let content = serde_json::to_string_pretty(self)?;
        fs::write(settings_path, content)?;
        Ok(())
    }

    pub fn reset(&self) -> Self {
        Self::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_settings() {
        let settings = Settings::default();
        assert_eq!(settings.general.language, "en");
        assert_eq!(settings.playback.volume, 0.8);
        assert!(settings.playback.gapless_playback);
        assert!(!settings.playback.crossfade_enabled);
    }

    #[test]
    fn test_serialize_deserialize() {
        let settings = Settings::default();
        let json = serde_json::to_string(&settings).unwrap();
        let loaded: Settings = serde_json::from_str(&json).unwrap();
        assert_eq!(loaded.playback.volume, 0.8);
    }
}
