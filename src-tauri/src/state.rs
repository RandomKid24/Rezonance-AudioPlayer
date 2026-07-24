use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use tauri::State;

use crate::engine::database::Database;
use crate::engine::player::PlayerEngine;
use crate::engine::settings::Settings;

pub struct AppState {
    pub inner: Mutex<AppStateInner>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            inner: Mutex::new(AppStateInner::default()),
        }
    }
}

#[derive(Default)]
pub struct AppStateInner {
    pub database: Option<Arc<Database>>,
    pub settings: Settings,
    pub settings_path: Option<PathBuf>,
    pub player: Option<PlayerEngine>,
}

#[tauri::command]
pub fn greet(_state: State<'_, AppState>, name: &str) -> String {
    format!("Hello, {}! Welcome to Resonance.", name)
}
