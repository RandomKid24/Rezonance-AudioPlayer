use std::io::{BufRead, BufReader, Write};
use std::path::Path;

use crate::engine::database::{Database, Track};
use crate::error::AppResult;

pub struct PlaylistEngine;

impl PlaylistEngine {
    pub fn new() -> Self {
        Self
    }

    pub fn create_playlist(
        &self,
        db: &Database,
        name: &str,
        description: Option<&str>,
    ) -> AppResult<i64> {
        db.create_playlist(name, description)
    }

    pub fn add_track_to_playlist(
        &self,
        db: &Database,
        playlist_id: i64,
        track_id: i64,
        position: Option<i64>,
    ) -> AppResult<()> {
        db.add_track_to_playlist(playlist_id, track_id, position)
    }

    pub fn remove_track_from_playlist(
        &self,
        db: &Database,
        playlist_id: i64,
        track_id: i64,
    ) -> AppResult<bool> {
        db.remove_track_from_playlist(playlist_id, track_id)
    }

    pub fn get_playlist_tracks(&self, db: &Database, playlist_id: i64) -> AppResult<Vec<Track>> {
        db.get_playlist_tracks(playlist_id)
    }

    pub fn import_m3u(&self, db: &Database, path: &Path, playlist_name: &str) -> AppResult<i64> {
        let file = std::fs::File::open(path)?;
        let reader = BufReader::new(file);
        let playlist_id = db.create_playlist(playlist_name, None)?;
        let mut position = 0i64;

        for line in reader.lines() {
            let line = line?;
            let line = line.trim().to_string();
            if line.is_empty() || line.starts_with('#') {
                continue;
            }

            let track_path = if path.parent().is_some() {
                let base = path.parent().unwrap();
                let candidate = base.join(&line);
                if candidate.exists() {
                    candidate.to_string_lossy().to_string()
                } else {
                    line.clone()
                }
            } else {
                line.clone()
            };

            if let Ok(Some(track)) = db.get_track_by_path(&track_path) {
                if let Some(track_id) = track.id {
                    db.add_track_to_playlist(playlist_id, track_id, Some(position))?;
                    position += 1;
                }
            }
        }

        Ok(playlist_id)
    }

    pub fn export_m3u(&self, db: &Database, playlist_id: i64, path: &Path) -> AppResult<()> {
        let tracks = db.get_playlist_tracks(playlist_id)?;
        let mut file = std::fs::File::create(path)?;

        writeln!(file, "#EXTM3U")?;

        for track in &tracks {
            let duration = if track.duration_ms > 0 {
                track.duration_ms / 1000
            } else {
                -1
            };
            let artist = track.artist.as_deref().unwrap_or("Unknown Artist");
            let title = track.title.as_deref().unwrap_or(&track.file_name);
            writeln!(file, "#EXTINF:{},{},{}", duration, artist, title)?;
            writeln!(file, "{}", track.file_path)?;
        }

        Ok(())
    }

    pub fn export_pls(&self, db: &Database, playlist_id: i64, path: &Path) -> AppResult<()> {
        let tracks = db.get_playlist_tracks(playlist_id)?;
        let mut file = std::fs::File::create(path)?;

        writeln!(file, "[playlist]")?;
        writeln!(file, "NumberOfEntries={}", tracks.len())?;

        for (idx, track) in tracks.iter().enumerate() {
            writeln!(file, "File{}={}", idx + 1, track.file_path)?;
            let title = track.title.as_deref().unwrap_or(&track.file_name);
            let artist = track.artist.as_deref().unwrap_or("Unknown Artist");
            writeln!(file, "Title{}={}, {}", idx + 1, artist, title)?;
            let length = if track.duration_ms > 0 {
                track.duration_ms / 1000
            } else {
                -1
            };
            writeln!(file, "Length{}={}", idx + 1, length)?;
        }

        writeln!(file, "Version=2")?;
        Ok(())
    }

    pub fn export_xspf(&self, db: &Database, playlist_id: i64, path: &Path) -> AppResult<()> {
        let tracks = db.get_playlist_tracks(playlist_id)?;
        let mut file = std::fs::File::create(path)?;

        writeln!(file, "<?xml version=\"1.0\" encoding=\"UTF-8\"?>")?;
        writeln!(
            file,
            "<playlist xmlns=\"http://xspf.org/ns/0/\" xmlns:vlc=\"http://www.videolan.org/vlc/playlist/ns/0/\">"
        )?;
        writeln!(file, "\t<title>Resonance Playlist</title>")?;
        writeln!(file, "\t<trackList>")?;

        for (idx, track) in tracks.iter().enumerate() {
            writeln!(file, "\t\t<track>")?;
            let location = if cfg!(target_os = "windows") {
                format!(
                    "file:///{}",
                    track.file_path.replace('\\', "/")
                )
            } else {
                format!("file://{}", track.file_path)
            };
            writeln!(file, "\t\t\t<location>{}</location>", location)?;
            let title = track.title.as_deref().unwrap_or(&track.file_name);
            writeln!(file, "\t\t\t<title>{}</title>", title)?;
            if let Some(ref artist) = track.artist {
                writeln!(file, "\t\t\t<creator>{}</creator>", artist)?;
            }
            if let Some(ref album) = track.album {
                writeln!(file, "\t\t\t<album>{}</album>", album)?;
            }
            let duration = track.duration_ms / 1000;
            writeln!(file, "\t\t\t<duration>{}</duration>", duration)?;
            writeln!(file, "\t\t\t<vlc:id>{}</vlc:id>", idx)?;
            writeln!(file, "\t\t</track>")?;
        }

        writeln!(file, "\t</trackList>")?;
        writeln!(
            file,
            "\t<extension application=\"http://www.videolan.org/vlc/playlist/0\">"
        )?;
        for idx in 0..tracks.len() {
            writeln!(file, "\t\t<vlc:item tid=\"{}\" />", idx)?;
        }
        writeln!(file, "\t</extension>")?;
        writeln!(file, "</playlist>")?;

        Ok(())
    }
}

impl Default for PlaylistEngine {
    fn default() -> Self {
        Self::new()
    }
}
