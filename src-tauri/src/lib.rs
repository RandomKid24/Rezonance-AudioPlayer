#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tracing::info;

pub mod commands;
pub mod engine;
pub mod error;
pub mod integrations;
pub mod state;
pub mod updater;
pub mod watcher;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .setup(|app| {
            use tauri::Manager;

            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data dir");
            let _ = std::fs::create_dir_all(&app_data_dir);

            let log_paths = engine::logging::init_logging(&app_data_dir.join("logs"));
            info!("Resonance v{} starting", env!("CARGO_PKG_VERSION"));
            info!("App data dir: {:?}", app_data_dir);
            info!("Log files: {:?}", log_paths);

            let db_path = app_data_dir.join("resonance.db");
            let settings_path = app_data_dir.join("settings.json");

            let settings = engine::settings::Settings::load(&settings_path);
            info!("Settings loaded from {:?}", settings_path);

            let database = match engine::database::Database::new(&db_path) {
                Ok(db) => {
                    info!("Database initialized at {:?}", db_path);
                    Some(db)
                }
                Err(e) => {
                    tracing::error!("Failed to initialize database: {}", e);
                    None
                }
            };

            let player = Some(engine::player::PlayerEngine::new());
            info!("Player engine initialized");

            let state = state::AppState {
                inner: std::sync::Mutex::new(state::AppStateInner {
                    database,
                    settings,
                    player,
                }),
            };
            app.manage(state);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            state::greet,
            commands::library_scan,
            commands::library_get_all_tracks,
            commands::library_search,
            commands::library_get_track,
            commands::library_toggle_favorite,
            commands::library_update_rating,
            commands::library_get_favorites,
            commands::library_get_recently_played,
            commands::library_get_most_played,
            commands::library_get_artists,
            commands::library_get_albums,
            commands::library_get_genres,
            commands::library_get_count,
            commands::playlist_create,
            commands::playlist_get_all,
            commands::playlist_delete,
            commands::playlist_add_track,
            commands::playlist_remove_track,
            commands::playlist_get_tracks,
            commands::player_play,
            commands::player_play_tracks,
            commands::player_pause,
            commands::player_resume,
            commands::player_toggle,
            commands::player_stop,
            commands::player_next,
            commands::player_previous,
            commands::player_seek,
            commands::player_seek_relative,
            commands::player_set_volume,
            commands::player_toggle_mute,
            commands::player_toggle_shuffle,
            commands::player_cycle_repeat,
            commands::player_get_state,
            commands::player_add_to_queue,
            commands::player_remove_from_queue,
            commands::player_clear_queue,
            commands::player_get_queue,
            commands::player_get_mpv_diagnostic,
            commands::echo,
            commands::settings_get,
            commands::settings_update,
            commands::settings_reset,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Resonance");
}
