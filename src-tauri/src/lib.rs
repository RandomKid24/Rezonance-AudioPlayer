#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::time::Duration;
use tracing::info;
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_updater::UpdaterExt;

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
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            use tauri::Manager;

            let app_data_dir = {
                let exe_dir = std::env::current_exe()
                    .ok()
                    .and_then(|p| p.parent().map(|p| p.to_path_buf()))
                    .unwrap_or_default();
                if exe_dir.join("portable").exists() || exe_dir.join(".portable").exists() {
                    exe_dir
                } else {
                    match app.path().app_data_dir() {
                        Ok(p) => p,
                        Err(e) => {
                            tracing::error!("Failed to resolve app data dir: {}", e);
                            return Ok(());
                        }
                    }
                }
            };
            let _ = std::fs::create_dir_all(&app_data_dir);

            let log_paths = engine::logging::init_logging(&app_data_dir.join("logs"));
            info!("Rezonance v{} starting", env!("CARGO_PKG_VERSION"));
            info!("App data dir: {:?}", app_data_dir);
            info!("Log files: {:?}", log_paths);

            let db_path = app_data_dir.join("resonance.db");
            let settings_path = app_data_dir.join("settings.json");

            let settings = engine::settings::Settings::load(&settings_path);
            info!("Settings loaded from {:?}", settings_path);

            let database = match engine::database::Database::new(&db_path) {
                Ok(db) => {
                    info!("Database initialized at {:?}", db_path);
                    Some(std::sync::Arc::new(db))
                }
                Err(e) => {
                    tracing::error!("Failed to initialize database: {}", e);
                    None
                }
            };

            let player = Some(engine::player::PlayerEngine::new());
            info!("Player engine initialized");

            if let Some(ref p) = player {
                p.apply_settings(&settings);
                info!("Player settings applied");
            }

            let state = state::AppState {
                inner: std::sync::Mutex::new(state::AppStateInner {
                    database,
                    settings: settings.clone(),
                    settings_path: Some(settings_path),
                    player,
                }),
            };
            app.manage(state);

            // ── Start on login ──
            {
                let autostart = app.autolaunch();
                if settings.general.start_on_login {
                    let _ = autostart.enable();
                    info!("Start on login enabled");
                } else {
                    let _ = autostart.disable();
                }
            }

            // ── System tray ──
            {
                use tauri::tray::TrayIconBuilder;
                use tauri::menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem};

                let header_item = MenuItemBuilder::with_id("header", "Rezonance Audio Player")
                    .enabled(false)
                    .build(app)?;
                let toggle_item = MenuItemBuilder::with_id("toggle", "Show / Hide Rezonance").build(app)?;
                let play_pause_item = MenuItemBuilder::with_id("play_pause", "Play / Pause").build(app)?;
                let next_item = MenuItemBuilder::with_id("next", "Next Track").build(app)?;
                let prev_item = MenuItemBuilder::with_id("prev", "Previous Track").build(app)?;
                let quit_item = MenuItemBuilder::with_id("quit", "Quit Rezonance").build(app)?;

                let sep1 = PredefinedMenuItem::separator(app)?;
                let sep2 = PredefinedMenuItem::separator(app)?;
                let sep3 = PredefinedMenuItem::separator(app)?;

                let tray_menu = MenuBuilder::new(app)
                    .item(&header_item)
                    .item(&sep1)
                    .item(&toggle_item)
                    .item(&sep2)
                    .item(&play_pause_item)
                    .item(&next_item)
                    .item(&prev_item)
                    .item(&sep3)
                    .item(&quit_item)
                    .build()?;

                let tray_icon = image::load_from_memory(include_bytes!("../icons/32x32.png"))
                    .ok()
                    .map(|img| {
                        let rgba = img.to_rgba8();
                        let (width, height) = rgba.dimensions();
                        tauri::image::Image::new_owned(rgba.into_raw(), width, height)
                    })
                    .or_else(|| app.default_window_icon().cloned());

                let mut builder = TrayIconBuilder::with_id("main-tray")
                    .menu(&tray_menu)
                    .tooltip("Rezonance Audio Player");

                if let Some(icon) = tray_icon {
                    builder = builder.icon(icon);
                }

                let _tray = builder
                    .on_menu_event(move |app, event| {
                        match event.id().as_ref() {
                            "toggle" => {
                                if let Some(w) = app.get_webview_window("main") {
                                    let is_visible = w.is_visible().unwrap_or(false);
                                    let is_minimized = w.is_minimized().unwrap_or(false);
                                    if is_visible && !is_minimized {
                                        let _ = w.hide();
                                    } else {
                                        let _ = w.unminimize();
                                        let _ = w.show();
                                        let _ = w.set_focus();
                                    }
                                }
                            }
                            "play_pause" => {
                                let state = app.state::<state::AppState>();
                                let inner = match state.inner.lock() {
                                    Ok(g) => g,
                                    Err(p) => p.into_inner(),
                                };
                                if let Some(ref p) = inner.player {
                                    let _ = p.toggle_play();
                                }
                            }
                            "next" => {
                                let state = app.state::<state::AppState>();
                                let inner = match state.inner.lock() {
                                    Ok(g) => g,
                                    Err(p) => p.into_inner(),
                                };
                                if let Some(ref p) = inner.player {
                                    let _ = p.next();
                                }
                            }
                            "prev" => {
                                let state = app.state::<state::AppState>();
                                let inner = match state.inner.lock() {
                                    Ok(g) => g,
                                    Err(p) => p.into_inner(),
                                };
                                if let Some(ref p) = inner.player {
                                    let _ = p.previous();
                                }
                            }
                            "quit" => {
                                app.exit(0);
                            }
                            _ => {}
                        }
                    })
                    .on_tray_icon_event(|tray, event| {
                        match event {
                            tauri::tray::TrayIconEvent::Click {
                                button: tauri::tray::MouseButton::Left,
                                button_state: tauri::tray::MouseButtonState::Up,
                                ..
                            }
                            | tauri::tray::TrayIconEvent::DoubleClick { .. } => {
                                let app = tray.app_handle();
                                if let Some(w) = app.get_webview_window("main") {
                                    let _ = w.unminimize();
                                    let _ = w.show();
                                    let _ = w.set_focus();
                                }
                            }
                            _ => {}
                        }
                    })
                    .build(app)?;
                info!("System tray icon created");
            }

            // ── Close to tray / Minimize to tray / macOS Cmd+W ──
            let _use_tray = settings.general.close_to_tray || settings.general.minimize_to_tray;
            if let Some(main_window) = app.get_webview_window("main") {
                let window_clone = main_window.clone();
                main_window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        #[cfg(target_os = "macos")]
                        {
                            api.prevent_close();
                            let _ = window_clone.hide();
                        }
                        #[cfg(not(target_os = "macos"))]
                        {
                            if _use_tray {
                                api.prevent_close();
                                let _ = window_clone.hide();
                            }
                        }
                    }
                });
            }

            if settings.general.check_updates {
                let app_handle = app.handle().clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(Duration::from_secs(5)).await;
                    match app_handle.updater() {
                        Ok(updater) => match updater.check().await {
                            Ok(update) => {
                                if update.is_some() {
                                    info!("Update available");
                                }
                            }
                            Err(e) => {
                                tracing::debug!("Update check failed: {}", e);
                            }
                        },
                        Err(e) => {
                            tracing::debug!("Updater not available: {}", e);
                        }
                    }
                });
            }

            if settings.library.auto_scan && !settings.library.scan_paths.is_empty() {
                let app_handle = app.handle().clone();
                let interval_secs =
                    (settings.library.scan_interval_minutes.max(1) * 60) as u64;
                let scan_paths = settings.library.scan_paths.clone();
                info!(
                    "Starting auto-scan timer: every {}s for {} paths",
                    interval_secs,
                    scan_paths.len()
                );
                tauri::async_runtime::spawn(async move {
                    let mut timer = tokio::time::interval(Duration::from_secs(interval_secs));
                    timer.tick().await;
                    loop {
                        timer.tick().await;
                        let app_h = app_handle.clone();
                        tokio::task::spawn_blocking(move || {
                            let state = app_h.state::<state::AppState>();
                            let inner = match state.inner.lock() {
                                Ok(guard) => guard,
                                Err(poisoned) => poisoned.into_inner(),
                            };
                            if let Some(ref db) = inner.database {
                                for path in &inner.settings.library.scan_paths {
                                    let lib_id =
                                        db.get_or_create_library(path, path, "local").ok();
                                    if let Some(lid) = lib_id {
                                        let mut scanner =
                                            engine::library::LibraryScanner::new();
                                        match scanner.scan_directory(
                                            db.as_ref(),
                                            std::path::Path::new(path),
                                            lid,
                                        ) {
                                            Ok(stats) => {
                                                let _ = db.update_library_scan(
                                                    lid,
                                                    stats.tracks_added as i64,
                                                );
                                                info!(
                                                    "Auto-scan completed for {}: {} added",
                                                    path, stats.tracks_added
                                                );
                                            }
                                            Err(e) => tracing::warn!(
                                                "Auto-scan failed for {}: {}",
                                                path,
                                                e
                                            ),
                                        }
                                    }
                                }
                            }
                        }).await.ok();
                    }
                });
            }

            if settings.library.watch_for_changes
                && !settings.library.scan_paths.is_empty()
            {
                let app_handle = app.handle().clone();
                let scan_paths = settings.library.scan_paths.clone();
                info!("Starting file watcher for {} paths", scan_paths.len());
                tauri::async_runtime::spawn(async move {
                    let mut fw = match watcher::FileWatcher::new() {
                        Ok(fw) => fw,
                        Err(e) => {
                            tracing::error!("Failed to create file watcher: {}", e);
                            return;
                        }
                    };
                    for path_str in &scan_paths {
                        let path = std::path::PathBuf::from(path_str);
                        if path.exists() {
                            if let Err(e) = fw.watch(path, true) {
                                tracing::warn!("Failed to watch {}: {}", path_str, e);
                            }
                        }
                    }
                    loop {
                        tokio::time::sleep(Duration::from_secs(2)).await;
                        let events = fw.get_events();
                        if !events.is_empty() {
                            info!("File watcher detected {} events", events.len());
                            let app_h = app_handle.clone();
                            tokio::task::spawn_blocking(move || {
                                let state = app_h.state::<state::AppState>();
                                let inner = match state.inner.lock() {
                                    Ok(guard) => guard,
                                    Err(poisoned) => poisoned.into_inner(),
                                };
                                if let Some(ref db) = inner.database {
                                    for path_str in &inner.settings.library.scan_paths {
                                        let lib_id = db
                                            .get_or_create_library(
                                                path_str, path_str, "local",
                                            )
                                            .ok();
                                        if let Some(lid) = lib_id {
                                            let mut scanner =
                                                engine::library::LibraryScanner::new();
                                            match scanner.scan_directory(
                                                db.as_ref(),
                                                std::path::Path::new(path_str),
                                                lid,
                                            ) {
                                                Ok(stats) => {
                                                    let _ = db.update_library_scan(
                                                        lid,
                                                        stats.tracks_added as i64,
                                                    );
                                                }
                                                Err(e) => tracing::warn!(
                                                    "Watcher rescan failed for {}: {}",
                                                    path_str,
                                                    e
                                                ),
                                            }
                                        }
                                    }
                                }
                            }).await.ok();
                        }
                    }
                });
            }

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
            commands::update_tray_info,
        ])
        .build(tauri::generate_context!())
        .expect("error while building Rezonance")
        .run(|app_handle, event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { has_visible_windows, .. } = event {
                if !has_visible_windows {
                    use tauri::Manager;
                    if let Some(window) = app_handle.get_webview_window("main") {
                        let _ = window.unminimize();
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
            }
            #[cfg(not(target_os = "macos"))]
            {
                let _ = (app_handle, event);
            }
        });
}
