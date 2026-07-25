use crate::engine::database;
use crate::engine::settings::Settings;
use crate::error::{AppError, AppResult};
use crate::state::AppState;

fn get_db_ref(
    state: &AppState,
) -> AppResult<std::sync::MutexGuard<'_, crate::state::AppStateInner>> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    if inner.database.is_none() {
        return Err(AppError::Player("Database not initialized".into()));
    }
    Ok(inner)
}

// ── Library Commands ──

#[tauri::command]
pub async fn library_scan(state: tauri::State<'_, AppState>, path: String) -> AppResult<i64> {
    let inner = get_db_ref(&state)?;
    let db = inner.database.as_ref().unwrap();
    let library_id = db.get_or_create_library(&path, &path, "local")?;
    let mut scanner = crate::engine::library::LibraryScanner::new();
    let stats = scanner.scan_directory(db, std::path::Path::new(&path), library_id)?;
    let _ = db.update_library_scan(library_id, stats.tracks_added as i64);
    Ok(library_id)
}

#[tauri::command]
pub async fn library_get_all_tracks(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_all_tracks()
}

#[tauri::command]
pub async fn library_search(
    state: tauri::State<'_, AppState>,
    query: String,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().search_tracks(&query)
}

#[tauri::command]
pub async fn library_get_track(
    state: tauri::State<'_, AppState>,
    id: i64,
) -> AppResult<Option<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_track(id)
}

#[tauri::command]
pub async fn library_toggle_favorite(
    state: tauri::State<'_, AppState>,
    id: i64,
) -> AppResult<bool> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().toggle_favorite(id)
}

#[tauri::command]
pub async fn library_update_rating(
    state: tauri::State<'_, AppState>,
    id: i64,
    rating: Option<f64>,
) -> AppResult<()> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().update_rating(id, rating)
}

#[tauri::command]
pub async fn library_get_favorites(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_favorite_tracks()
}

#[tauri::command]
pub async fn library_get_recently_played(
    state: tauri::State<'_, AppState>,
    limit: Option<i64>,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .get_recently_played(limit.unwrap_or(50))
}

#[tauri::command]
pub async fn library_get_most_played(
    state: tauri::State<'_, AppState>,
    limit: Option<i64>,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .get_most_played(limit.unwrap_or(50))
}

#[tauri::command]
pub async fn library_get_artists(state: tauri::State<'_, AppState>) -> AppResult<Vec<String>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_distinct_artists()
}

#[tauri::command]
pub async fn library_get_albums(state: tauri::State<'_, AppState>) -> AppResult<Vec<String>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_distinct_albums()
}

#[tauri::command]
pub async fn library_get_genres(state: tauri::State<'_, AppState>) -> AppResult<Vec<String>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_distinct_genres()
}

#[tauri::command]
pub async fn library_get_count(state: tauri::State<'_, AppState>) -> AppResult<i64> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_track_count()
}

// ── Playlist Commands ──

#[tauri::command]
pub async fn playlist_create(
    state: tauri::State<'_, AppState>,
    name: String,
    description: Option<String>,
) -> AppResult<i64> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .create_playlist(&name, description.as_deref())
}

#[tauri::command]
pub async fn playlist_get_all(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<database::Playlist>> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().get_all_playlists()
}

#[tauri::command]
pub async fn playlist_delete(state: tauri::State<'_, AppState>, id: i64) -> AppResult<bool> {
    let inner = get_db_ref(&state)?;
    inner.database.as_ref().unwrap().delete_playlist(id)
}

#[tauri::command]
pub async fn playlist_add_track(
    state: tauri::State<'_, AppState>,
    playlist_id: i64,
    track_id: i64,
    position: Option<i64>,
) -> AppResult<()> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .add_track_to_playlist(playlist_id, track_id, position)
}

#[tauri::command]
pub async fn playlist_remove_track(
    state: tauri::State<'_, AppState>,
    playlist_id: i64,
    track_id: i64,
) -> AppResult<bool> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .remove_track_from_playlist(playlist_id, track_id)
}

#[tauri::command]
pub async fn playlist_get_tracks(
    state: tauri::State<'_, AppState>,
    playlist_id: i64,
) -> AppResult<Vec<database::Track>> {
    let inner = get_db_ref(&state)?;
    inner
        .database
        .as_ref()
        .unwrap()
        .get_playlist_tracks(playlist_id)
}

// ── Player Commands ──

#[tauri::command]
pub async fn player_play(state: tauri::State<'_, AppState>, track_id: i64) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let db = inner
        .database
        .as_ref()
        .ok_or_else(|| AppError::Player("Database not initialized".into()))?;
    let track = db
        .get_track(track_id)?
        .ok_or_else(|| AppError::NotFound("Track not found".into()))?;
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.play_track(track)
}

#[tauri::command]
pub async fn player_play_tracks(
    state: tauri::State<'_, AppState>,
    track_ids: Vec<i64>,
    start_index: Option<usize>,
) -> AppResult<()> {
    tracing::info!(
        ">>> ENTER player_play_tracks: ids={:?}, start={:?}",
        track_ids,
        start_index
    );

    tracing::info!(">>> Locking state mutex...");
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    tracing::info!(">>> State mutex locked");

    let db = inner
        .database
        .as_ref()
        .ok_or_else(|| {
            tracing::error!(">>> Database not initialized");
            AppError::Player("Database not initialized".into())
        })?;
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| {
            tracing::error!(">>> Player not initialized");
            AppError::Player("Player not initialized".into())
        })?;

    tracing::info!(">>> Looking up track IDs...");
    let mut tracks = Vec::new();
    for id in &track_ids {
        match db.get_track(*id) {
            Ok(Some(track)) => {
                tracing::info!(">>>   Resolved id={}: {}", id, track.file_name);
                tracks.push(track);
            }
            Ok(None) => {
                tracing::warn!(">>>   No track found for id={}", id);
            }
            Err(e) => {
                tracing::error!(">>>   Error looking up id={}: {}", id, e);
            }
        }
    }
    tracing::info!(">>> Resolved {} tracks from {} ids", tracks.len(), track_ids.len());

    if tracks.is_empty() {
        tracing::error!(">>> No tracks resolved — aborting playback");
        return Err(AppError::Player(
            format!("No tracks found for the supplied IDs: {:?}", track_ids),
        ));
    }

    let start = start_index.unwrap_or(0).min(tracks.len());
    tracing::info!(">>> Calling play_queue with start_index={}", start);
    let result = player.play_queue(tracks, start);
    match &result {
        Ok(()) => tracing::info!(">>> play_queue returned OK"),
        Err(e) => tracing::error!(">>> play_queue returned ERROR: {}", e),
    }
    tracing::info!(">>> EXIT player_play_tracks");
    result
}

#[tauri::command]
pub async fn player_pause(state: tauri::State<'_, AppState>) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.pause()
}

#[tauri::command]
pub async fn player_resume(state: tauri::State<'_, AppState>) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.resume()
}

#[tauri::command]
pub async fn player_toggle(state: tauri::State<'_, AppState>) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.toggle_play()
}

#[tauri::command]
pub async fn player_stop(state: tauri::State<'_, AppState>) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.stop()
}

#[tauri::command]
pub async fn player_next(state: tauri::State<'_, AppState>) -> AppResult<Option<database::Track>> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.next()
}

#[tauri::command]
pub async fn player_previous(
    state: tauri::State<'_, AppState>,
) -> AppResult<Option<database::Track>> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.previous()
}

#[tauri::command]
pub async fn player_seek(state: tauri::State<'_, AppState>, position_ms: u64) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.seek(std::time::Duration::from_millis(position_ms))
}

#[tauri::command]
pub async fn player_seek_relative(state: tauri::State<'_, AppState>, offset_ms: i64) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.seek_relative(offset_ms)
}

#[tauri::command]
pub async fn player_set_volume(state: tauri::State<'_, AppState>, volume: f64) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.set_volume(volume)
}

#[tauri::command]
pub async fn player_toggle_mute(state: tauri::State<'_, AppState>) -> AppResult<bool> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.toggle_mute()
}

#[tauri::command]
pub async fn player_toggle_shuffle(state: tauri::State<'_, AppState>) -> AppResult<bool> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    Ok(player.toggle_shuffle())
}

#[tauri::command]
pub async fn player_cycle_repeat(state: tauri::State<'_, AppState>) -> AppResult<String> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    let mode = player.cycle_repeat();
    Ok(format!("{:?}", mode))
}

#[tauri::command]
pub async fn player_get_state(state: tauri::State<'_, AppState>) -> AppResult<PlayerStateResponse> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    Ok(PlayerStateResponse {
        state: format!("{:?}", player.get_state()),
        volume: player.get_volume(),
        muted: player.is_muted(),
        position_ms: player.get_position().as_millis() as i64,
        duration_ms: player.get_duration().as_millis() as i64,
        current_track: player.get_current_track(),
        queue_length: player.get_queue_length(),
        queue_index: player.get_queue_index(),
        shuffle: player.is_shuffled(),
        repeat: format!("{:?}", player.get_repeat_mode()),
    })
}

#[tauri::command]
pub async fn player_add_to_queue(
    state: tauri::State<'_, AppState>,
    track_id: i64,
) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let db = inner
        .database
        .as_ref()
        .ok_or_else(|| AppError::Player("Database not initialized".into()))?;
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    let track = db
        .get_track(track_id)?
        .ok_or_else(|| AppError::NotFound("Track not found".into()))?;
    player.add_to_queue(track);
    Ok(())
}

#[tauri::command]
pub async fn player_remove_from_queue(
    state: tauri::State<'_, AppState>,
    index: usize,
) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.remove_from_queue(index);
    Ok(())
}

#[tauri::command]
pub async fn player_clear_queue(state: tauri::State<'_, AppState>) -> AppResult<()> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    player.clear_queue();
    Ok(())
}

#[tauri::command]
pub async fn player_get_queue(
    state: tauri::State<'_, AppState>,
) -> AppResult<Vec<database::Track>> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    Ok(player.get_queue())
}

// ── Diagnostics ──

#[tauri::command]
pub async fn player_get_mpv_diagnostic(
    state: tauri::State<'_, AppState>,
) -> AppResult<serde_json::Value> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let player = inner
        .player
        .as_ref()
        .ok_or_else(|| AppError::Player("Player not initialized".into()))?;
    match player.get_mpv_diagnostic() {
        Some(diag) => Ok(serde_json::to_value(diag).unwrap_or_default()),
        None => Ok(serde_json::json!({ "error": "mpv not available" })),
    }
}

// ── Settings Commands ──

#[tauri::command]
pub async fn settings_get(state: tauri::State<'_, AppState>) -> AppResult<Settings> {
    let inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    Ok(inner.settings.clone())
}

#[tauri::command]
pub async fn settings_update(
    state: tauri::State<'_, AppState>,
    settings: Settings,
) -> AppResult<()> {
    let mut inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    let old_settings = inner.settings.clone();
    inner.settings = settings;
    if let Some(ref path) = inner.settings_path {
        inner.settings.save(path).map_err(|e| {
            AppError::Player(format!("Failed to save settings: {}", e))
        })?;
    }
    if inner.settings.library.auto_scan != old_settings.library.auto_scan
        || inner.settings.library.watch_for_changes != old_settings.library.watch_for_changes
        || inner.settings.library.scan_paths != old_settings.library.scan_paths
    {
        tracing::warn!("Scan/watcher settings changed — restart required for changes to take effect");
    }
    if let Some(ref player) = inner.player {
        player.apply_settings(&inner.settings);
    }
    Ok(())
}

#[tauri::command]
pub async fn settings_reset(state: tauri::State<'_, AppState>) -> AppResult<Settings> {
    let mut inner = state.inner.lock().unwrap_or_else(|e| e.into_inner());
    inner.settings = Settings::default();
    if let Some(ref path) = inner.settings_path {
        inner.settings.save(path).map_err(|e| {
            AppError::Player(format!("Failed to save settings: {}", e))
        })?;
    }
    if let Some(ref player) = inner.player {
        player.apply_settings(&inner.settings);
    }
    Ok(inner.settings.clone())
}

#[derive(serde::Serialize)]
pub struct PlayerStateResponse {
    pub state: String,
    pub volume: f64,
    pub muted: bool,
    pub position_ms: i64,
    pub duration_ms: i64,
    pub current_track: Option<database::Track>,
    pub queue_length: usize,
    pub queue_index: isize,
    pub shuffle: bool,
    pub repeat: String,
}

// ── Echo (IPC diagnostic) ──

#[tauri::command]
pub fn echo(value: String) -> String {
    tracing::info!(">>> ECHO received: {}", value);
    value
}

// ── System Tray Update ──

#[tauri::command]
pub fn update_tray_info(
    app: tauri::AppHandle,
    title: Option<String>,
    artist: Option<String>,
) -> Result<(), String> {
    let tooltip = match (title, artist) {
        (Some(t), Some(a)) if !t.is_empty() && !a.is_empty() => {
            format!("Now Playing: {} - {}", t, a)
        }
        (Some(t), _) if !t.is_empty() => format!("Now Playing: {}", t),
        _ => "Rezonance Audio Player".to_string(),
    };

    if let Some(tray) = app.tray_by_id("main-tray") {
        let _ = tray.set_tooltip(Some(&tooltip));
    }
    Ok(())
}
