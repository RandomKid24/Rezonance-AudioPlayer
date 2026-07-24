use std::path::PathBuf;
use std::sync::mpsc;
use std::time::Duration;

use notify::{EventKind, RecommendedWatcher, RecursiveMode, Watcher};

use crate::error::AppResult;

pub struct FileWatcher {
    _watcher: RecommendedWatcher,
    rx: mpsc::Receiver<notify::Result<notify::Event>>,
    watched_paths: Vec<PathBuf>,
}

impl Default for FileWatcher {
    fn default() -> Self {
        Self::new().expect("Failed to create file watcher")
    }
}

impl FileWatcher {
    pub fn new() -> crate::error::AppResult<Self> {
        let (tx, rx) = mpsc::channel();
        let watcher = RecommendedWatcher::new(
            tx,
            notify::Config::default()
                .with_compare_contents(true)
                .with_poll_interval(Duration::from_secs(2)),
        )
        .map_err(|e| crate::error::AppError::Io(std::io::Error::other(format!("Failed to create file watcher: {}", e))))?;

        Ok(Self {
            _watcher: watcher,
            rx,
            watched_paths: Vec::new(),
        })
    }

    pub fn watch(&mut self, path: PathBuf, recursive: bool) -> AppResult<()> {
        let mode = if recursive {
            RecursiveMode::Recursive
        } else {
            RecursiveMode::NonRecursive
        };
        self._watcher.watch(&path, mode).map_err(|e| {
            crate::error::AppError::Io(std::io::Error::other(format!(
                "Failed to watch path: {}",
                e
            )))
        })?;
        self.watched_paths.push(path);
        Ok(())
    }

    pub fn unwatch(&mut self, path: &PathBuf) -> AppResult<()> {
        self._watcher.unwatch(path).map_err(|e| {
            crate::error::AppError::Io(std::io::Error::other(format!(
                "Failed to unwatch path: {}",
                e
            )))
        })?;
        self.watched_paths.retain(|p| p != path);
        Ok(())
    }

    pub fn get_events(&self) -> Vec<FileEvent> {
        let mut events = Vec::new();
        while let Ok(event) = self.rx.try_recv() {
            if let Ok(event) = event {
                let file_events = match event.kind {
                    EventKind::Create(_) => event
                        .paths
                        .iter()
                        .map(|p| FileEvent::Created(p.clone()))
                        .collect(),
                    EventKind::Remove(_) => event
                        .paths
                        .iter()
                        .map(|p| FileEvent::Removed(p.clone()))
                        .collect(),
                    EventKind::Modify(_) => event
                        .paths
                        .iter()
                        .map(|p| FileEvent::Modified(p.clone()))
                        .collect(),
                    _ => Vec::new(),
                };
                events.extend(file_events);
            }
        }
        events
    }

    pub fn watched_paths(&self) -> &[PathBuf] {
        &self.watched_paths
    }
}

#[derive(Debug, Clone)]
pub enum FileEvent {
    Created(PathBuf),
    Removed(PathBuf),
    Modified(PathBuf),
}

pub fn is_media_file(path: &std::path::Path) -> bool {
    const MEDIA_EXTENSIONS: &[&str] = &[
        "mp3", "flac", "wav", "aac", "ogg", "opus", "wma", "m4a", "aiff", "alac", "ape", "dsd",
        "mp4", "mkv", "avi", "mov", "webm", "mka", "mpc", "mp2", "mid", "midi",
    ];
    path.extension()
        .and_then(|e| e.to_str())
        .map(|ext| MEDIA_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

pub fn is_image_file(path: &std::path::Path) -> bool {
    const IMAGE_EXTENSIONS: &[&str] = &["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg", "tiff"];
    path.extension()
        .and_then(|e| e.to_str())
        .map(|ext| IMAGE_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}
