use std::path::Path;
use std::sync::mpsc;
use std::time::{Duration, SystemTime};

use lofty::file::{AudioFile, TaggedFileExt};
use lofty::tag::ItemKey;
use walkdir::WalkDir;

use crate::engine::database::{Database, Track};
use crate::error::AppResult;

const SUPPORTED_EXTENSIONS: &[&str] = &[
    "mp3", "flac", "wav", "aac", "ogg", "opus", "wma", "m4a", "aiff", "alac", "ape", "mp4", "mkv",
    "avi", "mov", "webm", "mka", "mpc", "mp2",
];

#[derive(Debug, Clone)]
pub enum ScanEvent {
    Progress {
        files_scanned: usize,
        current_path: String,
    },
    FileAdded {
        path: String,
        track_id: Option<i64>,
    },
    FileSkipped {
        path: String,
        reason: String,
    },
    Error {
        path: String,
        error: String,
    },
    Completed {
        files_scanned: usize,
        tracks_added: usize,
        errors: usize,
        duration: Duration,
    },
}

#[derive(Debug, Default)]
pub struct ScanStats {
    pub total_files: usize,
    pub tracks_added: usize,
    pub errors: usize,
}

pub struct LibraryScanner {
    event_tx: Option<mpsc::Sender<ScanEvent>>,
}

impl Default for LibraryScanner {
    fn default() -> Self {
        Self::new()
    }
}

impl LibraryScanner {
    pub fn new() -> Self {
        Self { event_tx: None }
    }

    pub fn scan_directory(
        &mut self,
        db: &Database,
        dir: &Path,
        library_id: i64,
    ) -> AppResult<ScanStats> {
        let (tx, _rx) = mpsc::channel();
        self.event_tx = Some(tx.clone());
        let start = SystemTime::now();
        let mut stats = ScanStats::default();

        if !dir.exists() {
            return Err(crate::error::AppError::Io(std::io::Error::new(
                std::io::ErrorKind::NotFound,
                format!("Directory not found: {}", dir.display()),
            )));
        }

        let entries: Vec<_> = WalkDir::new(dir)
            .follow_links(true)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.file_type().is_file()
                    && e.path()
                        .extension()
                        .and_then(|ext| ext.to_str())
                        .map(|ext| SUPPORTED_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
                        .unwrap_or(false)
            })
            .collect();

        stats.total_files = entries.len();

        for (idx, entry) in entries.iter().enumerate() {
            let path = entry.path();
            let path_str = path.to_string_lossy().to_string();

            let _ = tx.send(ScanEvent::Progress {
                files_scanned: idx + 1,
                current_path: path_str.clone(),
            });

            match extract_metadata(path) {
                Ok(metadata) => {
                    let file_size = entry.metadata().map(|m| m.len() as i64).unwrap_or(0);
                    let file_name = path
                        .file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();

                    let track = Track {
                        id: None,
                        file_path: path_str.clone(),
                        file_name,
                        file_size,
                        duration_ms: metadata.duration_ms,
                        format: metadata.format,
                        title: metadata.title,
                        artist: metadata.artist,
                        album: metadata.album,
                        album_artist: metadata.album_artist,
                        track_number: metadata.track_number,
                        disc_number: metadata.disc_number,
                        year: metadata.year,
                        genre: metadata.genre,
                        composer: metadata.composer,
                        comment: metadata.comment,
                        bitrate: metadata.bitrate,
                        sample_rate: metadata.sample_rate,
                        channels: metadata.channels,
                        album_art_path: None,
                        fingerprint: None,
                        play_count: 0,
                        skip_count: 0,
                        last_played: None,
                        date_added: chrono::Utc::now().to_rfc3339(),
                        date_modified: chrono::Utc::now().to_rfc3339(),
                        favorite: false,
                        rating: None,
                        library_id: Some(library_id),
                    };

                    match db.insert_track(&track) {
                        Ok(id) => {
                            stats.tracks_added += 1;
                            let _ = tx.send(ScanEvent::FileAdded {
                                path: path_str,
                                track_id: Some(id),
                            });
                        }
                        Err(e) => {
                            stats.errors += 1;
                            let _ = tx.send(ScanEvent::Error {
                                path: path_str,
                                error: e.to_string(),
                            });
                        }
                    }
                }
                Err(e) => {
                    stats.errors += 1;
                    let _ = tx.send(ScanEvent::FileSkipped {
                        path: path_str.clone(),
                        reason: e.to_string(),
                    });
                }
            }
        }

        let elapsed = start.elapsed().unwrap_or_default();
        let _ = tx.send(ScanEvent::Completed {
            files_scanned: stats.total_files,
            tracks_added: stats.tracks_added,
            errors: stats.errors,
            duration: elapsed,
        });

        Ok(stats)
    }

    pub fn incremental_scan(
        &self,
        db: &Database,
        dir: &Path,
        library_id: i64,
    ) -> AppResult<ScanStats> {
        let existing_tracks = db.get_all_tracks()?;
        let existing_paths: std::collections::HashSet<String> =
            existing_tracks.into_iter().map(|t| t.file_path).collect();

        let mut stats = ScanStats::default();

        for entry in WalkDir::new(dir)
            .follow_links(true)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_type().is_file())
        {
            let path = entry.path();
            let path_str = path.to_string_lossy().to_string();

            if !SUPPORTED_EXTENSIONS
                .iter()
                .any(|ext| path_str.to_lowercase().ends_with(&format!(".{}", ext)))
            {
                continue;
            }

            stats.total_files += 1;

            if existing_paths.contains(&path_str) {
                continue;
            }

            match extract_metadata(path) {
                Ok(metadata) => {
                    let file_size = entry.metadata().map(|m| m.len() as i64).unwrap_or(0);
                    let file_name = path
                        .file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();

                    let track = Track {
                        id: None,
                        file_path: path_str,
                        file_name,
                        file_size,
                        duration_ms: metadata.duration_ms,
                        format: metadata.format,
                        title: metadata.title,
                        artist: metadata.artist,
                        album: metadata.album,
                        album_artist: metadata.album_artist,
                        track_number: metadata.track_number,
                        disc_number: metadata.disc_number,
                        year: metadata.year,
                        genre: metadata.genre,
                        composer: metadata.composer,
                        comment: metadata.comment,
                        bitrate: metadata.bitrate,
                        sample_rate: metadata.sample_rate,
                        channels: metadata.channels,
                        album_art_path: None,
                        fingerprint: None,
                        play_count: 0,
                        skip_count: 0,
                        last_played: None,
                        date_added: chrono::Utc::now().to_rfc3339(),
                        date_modified: chrono::Utc::now().to_rfc3339(),
                        favorite: false,
                        rating: None,
                        library_id: Some(library_id),
                    };

                    match db.insert_track(&track) {
                        Ok(_) => stats.tracks_added += 1,
                        Err(_) => stats.errors += 1,
                    }
                }
                Err(_) => stats.errors += 1,
            }
        }

        Ok(stats)
    }
}

struct AudioMetadata {
    title: Option<String>,
    artist: Option<String>,
    album: Option<String>,
    album_artist: Option<String>,
    track_number: Option<i64>,
    disc_number: Option<i64>,
    year: Option<i64>,
    genre: Option<String>,
    composer: Option<String>,
    comment: Option<String>,
    format: Option<String>,
    duration_ms: i64,
    bitrate: Option<i64>,
    sample_rate: Option<i64>,
    channels: Option<i64>,
}

fn extract_metadata(path: &Path) -> Result<AudioMetadata, Box<dyn std::error::Error>> {
    let tagged_file = lofty::read_from_path(path)?;

    let properties = tagged_file.properties();

    let format = Some(format!("{:?}", tagged_file.file_type()));

    let duration_ms = properties.duration().as_millis() as i64;
    let sample_rate = properties.sample_rate().map(|sr| sr as i64);
    let channels = properties.channels().map(|c| c as i64);
    let bitrate = properties.overall_bitrate().map(|b| b as i64);

    let primary_tag = tagged_file
        .primary_tag()
        .or_else(|| tagged_file.first_tag());

    let (
        title,
        artist,
        album,
        album_artist,
        track_number,
        disc_number,
        year,
        genre,
        composer,
        comment,
    ) = if let Some(tag) = primary_tag {
        (
            tag.get_string(&ItemKey::TrackTitle).map(|s| s.to_string()),
            tag.get_string(&ItemKey::TrackArtist).map(|s| s.to_string()),
            tag.get_string(&ItemKey::AlbumTitle).map(|s| s.to_string()),
            tag.get_string(&ItemKey::AlbumArtist).map(|s| s.to_string()),
            tag.get_string(&ItemKey::TrackNumber)
                .and_then(|s| s.parse::<i64>().ok()),
            tag.get_string(&ItemKey::DiscNumber)
                .and_then(|s| s.parse::<i64>().ok()),
            tag.get_string(&ItemKey::RecordingDate)
                .and_then(|s| s.parse::<i64>().ok()),
            tag.get_string(&ItemKey::Genre).map(|s| s.to_string()),
            tag.get_string(&ItemKey::Composer).map(|s| s.to_string()),
            tag.get_string(&ItemKey::Comment).map(|s| s.to_string()),
        )
    } else {
        (None, None, None, None, None, None, None, None, None, None)
    };

    Ok(AudioMetadata {
        title,
        artist,
        album,
        album_artist,
        track_number,
        disc_number,
        year,
        genre,
        composer,
        comment,
        format,
        duration_ms,
        bitrate,
        sample_rate,
        channels,
    })
}
