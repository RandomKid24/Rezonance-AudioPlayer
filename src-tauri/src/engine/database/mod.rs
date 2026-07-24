use std::path::Path;
use std::sync::Mutex;

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::error::AppResult;

const CURRENT_SCHEMA_VERSION: i32 = 1;

const MIGRATION_001: &str = include_str!("../../../migrations/001_initial.sql");

pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    pub fn new(db_path: &Path) -> AppResult<Self> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent)?;
        }

        let conn = Connection::open(db_path)?;

        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA foreign_keys = ON;
            PRAGMA busy_timeout = 5000;
            PRAGMA synchronous = NORMAL;
            ",
        )?;

        let db = Self {
            conn: Mutex::new(conn),
        };
        db.run_migrations()?;
        Ok(db)
    }

    fn run_migrations(&self) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();

        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS schema_version (
                version INTEGER NOT NULL PRIMARY KEY,
                applied_at TEXT NOT NULL DEFAULT (datetime('now'))
            );",
        )?;

        let current_version: i32 = conn
            .query_row(
                "SELECT COALESCE(MAX(version), 0) FROM schema_version",
                [],
                |row| row.get(0),
            )
            .unwrap_or(0);

        if current_version < 1 {
            conn.execute_batch(MIGRATION_001)?;
            conn.execute(
                "INSERT INTO schema_version (version) VALUES (?1)",
                params![CURRENT_SCHEMA_VERSION],
            )?;
        }

        Ok(())
    }

    pub fn insert_track(&self, track: &Track) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO tracks (
                file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                library_id, date_modified
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21)
            ON CONFLICT(file_path) DO UPDATE SET
                file_name = excluded.file_name,
                file_size = excluded.file_size,
                duration_ms = excluded.duration_ms,
                format = excluded.format,
                title = excluded.title,
                artist = excluded.artist,
                album = excluded.album,
                album_artist = excluded.album_artist,
                track_number = excluded.track_number,
                disc_number = excluded.disc_number,
                year = excluded.year,
                genre = excluded.genre,
                composer = excluded.composer,
                comment = excluded.comment,
                bitrate = excluded.bitrate,
                sample_rate = excluded.sample_rate,
                channels = excluded.channels,
                album_art_path = excluded.album_art_path,
                library_id = excluded.library_id,
                date_modified = excluded.date_modified",
            params![
                track.file_path,
                track.file_name,
                track.file_size,
                track.duration_ms,
                track.format,
                track.title,
                track.artist,
                track.album,
                track.album_artist,
                track.track_number,
                track.disc_number,
                track.year,
                track.genre,
                track.composer,
                track.comment,
                track.bitrate,
                track.sample_rate,
                track.channels,
                track.album_art_path,
                track.library_id,
                track.date_modified,
            ],
        )?;
        Ok(conn.last_insert_rowid())
    }

    pub fn get_track(&self, id: i64) -> AppResult<Option<Track>> {
        let conn = self.conn.lock().unwrap();
        let track = conn
            .query_row(
                "SELECT id, file_path, file_name, file_size, duration_ms, format,
                    title, artist, album, album_artist, track_number,
                    disc_number, year, genre, composer, comment,
                    bitrate, sample_rate, channels, album_art_path,
                    fingerprint, play_count, skip_count, last_played,
                    date_added, date_modified, favorite, rating, library_id
                 FROM tracks WHERE id = ?1",
                params![id],
                |row| {
                    Ok(Track {
                        id: Some(row.get(0)?),
                        file_path: row.get(1)?,
                        file_name: row.get(2)?,
                        file_size: row.get(3)?,
                        duration_ms: row.get(4)?,
                        format: row.get(5)?,
                        title: row.get(6)?,
                        artist: row.get(7)?,
                        album: row.get(8)?,
                        album_artist: row.get(9)?,
                        track_number: row.get(10)?,
                        disc_number: row.get(11)?,
                        year: row.get(12)?,
                        genre: row.get(13)?,
                        composer: row.get(14)?,
                        comment: row.get(15)?,
                        bitrate: row.get(16)?,
                        sample_rate: row.get(17)?,
                        channels: row.get(18)?,
                        album_art_path: row.get(19)?,
                        fingerprint: row.get(20)?,
                        play_count: row.get(21)?,
                        skip_count: row.get(22)?,
                        last_played: row.get(23)?,
                        date_added: row.get(24)?,
                        date_modified: row.get(25)?,
                        favorite: row.get(26)?,
                        rating: row.get(27)?,
                        library_id: row.get(28)?,
                    })
                },
            )
            .optional()?;
        Ok(track)
    }

    pub fn get_track_by_path(&self, path: &str) -> AppResult<Option<Track>> {
        let conn = self.conn.lock().unwrap();
        let track = conn
            .query_row(
                "SELECT id, file_path, file_name, file_size, duration_ms, format,
                    title, artist, album, album_artist, track_number,
                    disc_number, year, genre, composer, comment,
                    bitrate, sample_rate, channels, album_art_path,
                    fingerprint, play_count, skip_count, last_played,
                    date_added, date_modified, favorite, rating, library_id
                 FROM tracks WHERE file_path = ?1",
                params![path],
                |row| {
                    Ok(Track {
                        id: Some(row.get(0)?),
                        file_path: row.get(1)?,
                        file_name: row.get(2)?,
                        file_size: row.get(3)?,
                        duration_ms: row.get(4)?,
                        format: row.get(5)?,
                        title: row.get(6)?,
                        artist: row.get(7)?,
                        album: row.get(8)?,
                        album_artist: row.get(9)?,
                        track_number: row.get(10)?,
                        disc_number: row.get(11)?,
                        year: row.get(12)?,
                        genre: row.get(13)?,
                        composer: row.get(14)?,
                        comment: row.get(15)?,
                        bitrate: row.get(16)?,
                        sample_rate: row.get(17)?,
                        channels: row.get(18)?,
                        album_art_path: row.get(19)?,
                        fingerprint: row.get(20)?,
                        play_count: row.get(21)?,
                        skip_count: row.get(22)?,
                        last_played: row.get(23)?,
                        date_added: row.get(24)?,
                        date_modified: row.get(25)?,
                        favorite: row.get(26)?,
                        rating: row.get(27)?,
                        library_id: row.get(28)?,
                    })
                },
            )
            .optional()?;
        Ok(track)
    }

    pub fn get_all_tracks(&self) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks ORDER BY artist, album, track_number",
        )?;
        let tracks = stmt
            .query_map([], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn delete_track(&self, id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        let affected = conn.execute("DELETE FROM tracks WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }

    pub fn update_play_count(&self, id: i64) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "UPDATE tracks SET play_count = play_count + 1, last_played = datetime('now') WHERE id = ?1",
            params![id],
        )?;
        Ok(())
    }

    pub fn update_skip_count(&self, id: i64) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "UPDATE tracks SET skip_count = skip_count + 1 WHERE id = ?1",
            params![id],
        )?;
        Ok(())
    }

    pub fn toggle_favorite(&self, id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "UPDATE tracks SET favorite = CASE WHEN favorite = 1 THEN 0 ELSE 1 END WHERE id = ?1",
            params![id],
        )?;
        let fav: bool = conn
            .query_row(
                "SELECT favorite FROM tracks WHERE id = ?1",
                params![id],
                |row| row.get::<_, i64>(0),
            )
            .map(|v| v == 1)?;
        Ok(fav)
    }

    pub fn update_rating(&self, id: i64, rating: Option<f64>) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "UPDATE tracks SET rating = ?1 WHERE id = ?2",
            params![rating, id],
        )?;
        Ok(())
    }

    pub fn search_tracks(&self, query: &str) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks
             WHERE title LIKE ?1 OR artist LIKE ?1 OR album LIKE ?1
                OR genre LIKE ?1 OR file_name LIKE ?1
             ORDER BY play_count DESC, artist, album, track_number",
        )?;
        let pattern = format!("%{}%", query);
        let tracks = stmt
            .query_map(params![pattern], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_track_count(&self) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        let count = conn.query_row("SELECT COUNT(*) FROM tracks", [], |row| row.get(0))?;
        Ok(count)
    }

    pub fn get_total_duration(&self) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        let dur = conn.query_row(
            "SELECT COALESCE(SUM(duration_ms), 0) FROM tracks",
            [],
            |row| row.get(0),
        )?;
        Ok(dur)
    }

    pub fn get_favorite_tracks(&self) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks WHERE favorite = 1 ORDER BY artist, album",
        )?;
        let tracks = stmt
            .query_map([], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_recently_played(&self, limit: i64) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT t.id, t.file_path, t.file_name, t.file_size, t.duration_ms, t.format,
                t.title, t.artist, t.album, t.album_artist, t.track_number,
                t.disc_number, t.year, t.genre, t.composer, t.comment,
                t.bitrate, t.sample_rate, t.channels, t.album_art_path,
                t.fingerprint, t.play_count, t.skip_count, t.last_played,
                t.date_added, t.date_modified, t.favorite, t.rating, t.library_id
             FROM tracks t
             INNER JOIN history h ON t.id = h.track_id
             ORDER BY h.played_at DESC
             LIMIT ?1",
        )?;
        let tracks = stmt
            .query_map(params![limit], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_most_played(&self, limit: i64) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks WHERE play_count > 0
             ORDER BY play_count DESC LIMIT ?1",
        )?;
        let tracks = stmt
            .query_map(params![limit], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_distinct_artists(&self) -> AppResult<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT DISTINCT artist FROM tracks WHERE artist IS NOT NULL AND artist != '' ORDER BY artist",
        )?;
        let artists = stmt
            .query_map([], |row| row.get(0))?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(artists)
    }

    pub fn get_distinct_albums(&self) -> AppResult<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT DISTINCT album FROM tracks WHERE album IS NOT NULL AND album != '' ORDER BY album",
        )?;
        let albums = stmt
            .query_map([], |row| row.get(0))?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(albums)
    }

    pub fn get_distinct_genres(&self) -> AppResult<Vec<String>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT DISTINCT genre FROM tracks WHERE genre IS NOT NULL AND genre != '' ORDER BY genre",
        )?;
        let genres = stmt
            .query_map([], |row| row.get(0))?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(genres)
    }

    pub fn get_tracks_by_artist(&self, artist: &str) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks WHERE artist = ?1 ORDER BY album, track_number",
        )?;
        let tracks = stmt
            .query_map(params![artist], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_tracks_by_album(&self, album: &str) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, file_path, file_name, file_size, duration_ms, format,
                title, artist, album, album_artist, track_number,
                disc_number, year, genre, composer, comment,
                bitrate, sample_rate, channels, album_art_path,
                fingerprint, play_count, skip_count, last_played,
                date_added, date_modified, favorite, rating, library_id
             FROM tracks WHERE album = ?1 ORDER BY disc_number, track_number",
        )?;
        let tracks = stmt
            .query_map(params![album], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn insert_history(&self, track_id: i64, duration_ms: Option<i64>) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO history (track_id, duration_ms) VALUES (?1, ?2)",
            params![track_id, duration_ms],
        )?;
        Ok(())
    }

    pub fn clear_history(&self) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute("DELETE FROM history", [])?;
        Ok(())
    }

    pub fn create_playlist(&self, name: &str, description: Option<&str>) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO playlists (name, description) VALUES (?1, ?2)",
            params![name, description],
        )?;
        Ok(conn.last_insert_rowid())
    }

    pub fn get_all_playlists(&self) -> AppResult<Vec<Playlist>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT p.id, p.name, p.description, p.cover_art_path, p.smart,
                    p.sort_order, p.date_created, p.date_modified,
                    (SELECT COUNT(*) FROM playlist_tracks WHERE playlist_id = p.id) as track_count
             FROM playlists p ORDER BY p.name",
        )?;
        let playlists = stmt
            .query_map([], |row| {
                Ok(Playlist {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    description: row.get(2)?,
                    cover_art_path: row.get(3)?,
                    smart: row.get::<_, i64>(4)? == 1,
                    sort_order: row.get(5)?,
                    date_created: row.get(6)?,
                    date_modified: row.get(7)?,
                    track_count: row.get(8)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(playlists)
    }

    pub fn delete_playlist(&self, id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        let affected = conn.execute("DELETE FROM playlists WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }

    pub fn add_track_to_playlist(
        &self,
        playlist_id: i64,
        track_id: i64,
        position: Option<i64>,
    ) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        let pos = position.unwrap_or_else(|| {
            conn.query_row(
                "SELECT COALESCE(MAX(position) + 1, 0) FROM playlist_tracks WHERE playlist_id = ?1",
                params![playlist_id],
                |row| row.get(0),
            )
            .unwrap_or(0)
        });
        conn.execute(
            "INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?1, ?2, ?3)",
            params![playlist_id, track_id, pos],
        )?;
        Ok(())
    }

    pub fn remove_track_from_playlist(&self, playlist_id: i64, track_id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        let affected = conn.execute(
            "DELETE FROM playlist_tracks WHERE playlist_id = ?1 AND track_id = ?2",
            params![playlist_id, track_id],
        )?;
        Ok(affected > 0)
    }

    pub fn get_playlist_tracks(&self, playlist_id: i64) -> AppResult<Vec<Track>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT t.id, t.file_path, t.file_name, t.file_size, t.duration_ms, t.format,
                t.title, t.artist, t.album, t.album_artist, t.track_number,
                t.disc_number, t.year, t.genre, t.composer, t.comment,
                t.bitrate, t.sample_rate, t.channels, t.album_art_path,
                t.fingerprint, t.play_count, t.skip_count, t.last_played,
                t.date_added, t.date_modified, t.favorite, t.rating, t.library_id
             FROM tracks t
             INNER JOIN playlist_tracks pt ON t.id = pt.track_id
             WHERE pt.playlist_id = ?1
             ORDER BY pt.position",
        )?;
        let tracks = stmt
            .query_map(params![playlist_id], |row| {
                Ok(Track {
                    id: Some(row.get(0)?),
                    file_path: row.get(1)?,
                    file_name: row.get(2)?,
                    file_size: row.get(3)?,
                    duration_ms: row.get(4)?,
                    format: row.get(5)?,
                    title: row.get(6)?,
                    artist: row.get(7)?,
                    album: row.get(8)?,
                    album_artist: row.get(9)?,
                    track_number: row.get(10)?,
                    disc_number: row.get(11)?,
                    year: row.get(12)?,
                    genre: row.get(13)?,
                    composer: row.get(14)?,
                    comment: row.get(15)?,
                    bitrate: row.get(16)?,
                    sample_rate: row.get(17)?,
                    channels: row.get(18)?,
                    album_art_path: row.get(19)?,
                    fingerprint: row.get(20)?,
                    play_count: row.get(21)?,
                    skip_count: row.get(22)?,
                    last_played: row.get(23)?,
                    date_added: row.get(24)?,
                    date_modified: row.get(25)?,
                    favorite: row.get(26)?,
                    rating: row.get(27)?,
                    library_id: row.get(28)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tracks)
    }

    pub fn get_or_create_library(&self, name: &str, path: &str, lib_type: &str) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        let existing = conn
            .query_row(
                "SELECT id FROM libraries WHERE path = ?1",
                params![path],
                |row| row.get::<_, i64>(0),
            )
            .optional()?;
        if let Some(id) = existing {
            return Ok(id);
        }
        conn.execute(
            "INSERT INTO libraries (name, path, type) VALUES (?1, ?2, ?3)",
            params![name, path, lib_type],
        )?;
        Ok(conn.last_insert_rowid())
    }

    pub fn update_library_scan(&self, library_id: i64, track_count: i64) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "UPDATE libraries SET last_scan = datetime('now'), track_count = ?2 WHERE id = ?1",
            params![library_id, track_count],
        )?;
        Ok(())
    }

    pub fn get_libraries(&self) -> AppResult<Vec<Library>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, name, path, type, enabled, last_scan, track_count, date_created
             FROM libraries ORDER BY name",
        )?;
        let libs = stmt
            .query_map([], |row| {
                Ok(Library {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    path: row.get(2)?,
                    lib_type: row.get(3)?,
                    enabled: row.get::<_, i64>(4)? == 1,
                    last_scan: row.get(5)?,
                    track_count: row.get(6)?,
                    date_created: row.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(libs)
    }

    pub fn delete_library(&self, id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        let affected = conn.execute("DELETE FROM libraries WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }

    pub fn insert_tag(&self, name: &str, color: Option<&str>) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT OR IGNORE INTO tags (name, color) VALUES (?1, ?2)",
            params![name, color],
        )?;
        let id = conn.last_insert_rowid();
        Ok(id)
    }

    pub fn get_all_tags(&self) -> AppResult<Vec<Tag>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, name, color FROM tags ORDER BY name")?;
        let tags = stmt
            .query_map([], |row| {
                Ok(Tag {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    color: row.get(2)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(tags)
    }

    pub fn add_tag_to_track(&self, track_id: i64, tag_id: i64) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT OR IGNORE INTO track_tags (track_id, tag_id) VALUES (?1, ?2)",
            params![track_id, tag_id],
        )?;
        Ok(())
    }

    pub fn insert_lyrics(
        &self,
        track_id: i64,
        content: &str,
        synced: bool,
        source: Option<&str>,
    ) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT OR REPLACE INTO lyrics (track_id, synced, source, content) VALUES (?1, ?2, ?3, ?4)",
            params![track_id, synced as i64, source, content],
        )?;
        Ok(())
    }

    pub fn get_lyrics(&self, track_id: i64) -> AppResult<Option<Lyrics>> {
        let conn = self.conn.lock().unwrap();
        let lyrics = conn
            .query_row(
                "SELECT id, track_id, synced, source, content FROM lyrics WHERE track_id = ?1",
                params![track_id],
                |row| {
                    Ok(Lyrics {
                        id: row.get(0)?,
                        track_id: row.get(1)?,
                        synced: row.get::<_, i64>(2)? == 1,
                        source: row.get(3)?,
                        content: row.get(4)?,
                    })
                },
            )
            .optional()?;
        Ok(lyrics)
    }

    pub fn insert_bookmark(
        &self,
        track_id: i64,
        position_ms: i64,
        label: Option<&str>,
    ) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO bookmarks (track_id, position_ms, label) VALUES (?1, ?2, ?3)",
            params![track_id, position_ms, label],
        )?;
        Ok(conn.last_insert_rowid())
    }

    pub fn get_bookmarks(&self, track_id: i64) -> AppResult<Vec<Bookmark>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, track_id, position_ms, label, date_created
             FROM bookmarks WHERE track_id = ?1 ORDER BY position_ms",
        )?;
        let bookmarks = stmt
            .query_map(params![track_id], |row| {
                Ok(Bookmark {
                    id: row.get(0)?,
                    track_id: row.get(1)?,
                    position_ms: row.get(2)?,
                    label: row.get(3)?,
                    date_created: row.get(4)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(bookmarks)
    }

    pub fn delete_bookmark(&self, id: i64) -> AppResult<bool> {
        let conn = self.conn.lock().unwrap();
        let affected = conn.execute("DELETE FROM bookmarks WHERE id = ?1", params![id])?;
        Ok(affected > 0)
    }

    pub fn upsert_equalizer_preset(&self, name: &str, bands: &str, preamp: f64) -> AppResult<i64> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO equalizer_presets (name, bands, preamp) VALUES (?1, ?2, ?3)
             ON CONFLICT(name) DO UPDATE SET bands = ?2, preamp = ?3",
            params![name, bands, preamp],
        )?;
        Ok(conn.last_insert_rowid())
    }

    pub fn get_equalizer_presets(&self) -> AppResult<Vec<EqualizerPreset>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt =
            conn.prepare("SELECT id, name, bands, preamp, is_default FROM equalizer_presets")?;
        let presets = stmt
            .query_map([], |row| {
                Ok(EqualizerPreset {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    bands: row.get(2)?,
                    preamp: row.get(3)?,
                    is_default: row.get::<_, i64>(4)? == 1,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(presets)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Track {
    pub id: Option<i64>,
    pub file_path: String,
    pub file_name: String,
    pub file_size: i64,
    pub duration_ms: i64,
    pub format: Option<String>,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub album_artist: Option<String>,
    pub track_number: Option<i64>,
    pub disc_number: Option<i64>,
    pub year: Option<i64>,
    pub genre: Option<String>,
    pub composer: Option<String>,
    pub comment: Option<String>,
    pub bitrate: Option<i64>,
    pub sample_rate: Option<i64>,
    pub channels: Option<i64>,
    pub album_art_path: Option<String>,
    pub fingerprint: Option<String>,
    pub play_count: i64,
    pub skip_count: i64,
    pub last_played: Option<String>,
    pub date_added: String,
    pub date_modified: String,
    pub favorite: bool,
    pub rating: Option<f64>,
    pub library_id: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Playlist {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub cover_art_path: Option<String>,
    pub smart: bool,
    pub sort_order: Option<String>,
    pub date_created: String,
    pub date_modified: String,
    pub track_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Library {
    pub id: i64,
    pub name: String,
    pub path: String,
    pub lib_type: String,
    pub enabled: bool,
    pub last_scan: Option<String>,
    pub track_count: i64,
    pub date_created: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Tag {
    pub id: i64,
    pub name: String,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Lyrics {
    pub id: i64,
    pub track_id: i64,
    pub synced: bool,
    pub source: Option<String>,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bookmark {
    pub id: i64,
    pub track_id: i64,
    pub position_ms: i64,
    pub label: Option<String>,
    pub date_created: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EqualizerPreset {
    pub id: i64,
    pub name: String,
    pub bands: String,
    pub preamp: f64,
    pub is_default: bool,
}
