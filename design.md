# Resonance — Design Document

> Technical architecture, data flow, and design decisions for Resonance desktop music player.

---

## Table of Contents

- [Design Philosophy](#design-philosophy)
- [System Architecture](#system-architecture)
- [Process Model](#process-model)
- [Data Flow](#data-flow)
- [Component Hierarchy](#component-hierarchy)
- [State Management](#state-management)
- [Audio Engine](#audio-engine)
- [Database Architecture](#database-architecture)
- [Integration Architecture](#integration-architecture)
- [Security Model](#security-model)
- [Performance Considerations](#performance-considerations)
- [Design Decisions](#design-decisions)

---

## Design Philosophy

Resonance is built on four core principles:

1. **Separation of Concerns** — Frontend never touches audio directly; backend never renders UI
2. **Offline First** — Full functionality without network; integrations enhance but never gate
3. **Performance** — Native audio via libmpv2, lazy loading, optimistic UI updates
4. **Extensibility** — Modular integration layer, plugin-ready architecture

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              USER'S MACHINE                                     │
│                                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────────┐ │
│  │                         FRONTEND PROCESS (Vite + React)                     │ │
│  │                                                                             │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │ │
│  │  │  React   │  │ Zustand  │  │ TanStack │  │ i18next  │  │   Framer     │ │ │
│  │  │  19 App  │  │ Stores   │  │ Router   │  │ (i18n)   │  │   Motion     │ │ │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────────┘  └──────────────┘ │ │
│  │       │              │              │                                        │ │
│  │       └──────────────┼──────────────┘                                        │ │
│  │                      │                                                      │ │
│  │              ┌───────▼────────┐                                              │ │
│  │              │  @tauri-apps/  │   JavaScript IPC Bridge                      │ │
│  │              │   api/core     │   invoke("cmd", {args})                      │ │
│  │              └───────┬────────┘                                              │ │
│  └──────────────────────┼──────────────────────────────────────────────────────┘ │
│                         │                                                      │
│  ┌──────────────────────┼──────────────────────────────────────────────────────┐ │
│  │                    Tauri IPC Boundary (JSON serialization)                   │ │
│  └──────────────────────┼──────────────────────────────────────────────────────┘ │
│                         │                                                      │
│  ┌──────────────────────┼──────────────────────────────────────────────────────┐ │
│  │                    BACKEND PROCESS (Rust / Tokio)                            │ │
│  │                                                                             │ │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────────────────┐│ │
│  │  │  Commands  │  │   State    │  │  Integrations│  │       Engine           ││ │
│  │  │  (IPC API) │──│  (Mutex)   │  │  (HTTP)    │  │                        ││ │
│  │  │            │  │            │  │            │  │  ┌──────┐  ┌────────┐  ││ │
│  │  │  45+ cmds  │  │  AppState  │  │  19 modules│  │  │Player│  │Database│  ││ │
│  │  └────────────┘  └────────────┘  └────────────┘  │  │Engine│  │SQLite  │  ││ │
│  │                                                   │  └──┬───┘  └───┬────┘  ││ │
│  │                                                   │     │          │       ││ │
│  │                                                   │  ┌──▼──────────▼────┐  ││ │
│  │                                                   │  │   libmpv2 FFI    │  ││ │
│  │                                                   │  │   + Audio Output │  ││ │
│  │                                                   │  └──────────────────┘  ││ │
│  │                                                   └────────────────────────┘│ │
│  └─────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────────┐ │
│  │                         SHARED RESOURCES                                     │ │
│  │                                                                             │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │ │
│  │  │  resonance.db    │  │  settings.json   │  │  logs/                   │  │ │
│  │  │  (SQLite WAL)    │  │  (User prefs)    │  │  (Tracing output)        │  │ │
│  │  │                  │  │                  │  │                          │  │ │
│  │  │  app_data_dir/   │  │  app_data_dir/   │  │  app_data_dir/logs/      │  │ │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────────────┘  │ │
│  └─────────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## Process Model

Resonance runs as two tightly coupled processes within a single OS process, managed by Tauri:

```
┌──────────────────────────────────────────────────────┐
│                    OS PROCESS                         │
│                                                      │
│  ┌──────────────────────┐  ┌───────────────────────┐ │
│  │    MAIN THREAD       │  │  TOKIO ASYNC RUNTIME  │ │
│  │    (Rust)            │  │  (Rust)               │ │
│  │                      │  │                       │ │
│  │  • Tauri setup        │  │  • HTTP clients       │ │
│  │  • State init        │  │  • Integration calls  │ │
│  │  • Command dispatch  │  │  • DB operations      │ │
│  │  • Plugin loading    │  │  • Scanner threads    │ │
│  │                      │  │  • Event handlers     │ │
│  └──────────────────────┘  └───────────────────────┘ │
│                                                      │
│  ┌──────────────────────┐  ┌───────────────────────┐ │
│  │   WEBVIEW THREAD     │  │  MPV EVENT THREADS    │ │
│  │   (WebKit/Blink/     │  │  (OS threads)         │ │
│  │    WebView2)         │  │                       │ │
│  │                      │  │  • Event loop          │ │
│  │  • React app         │  │  • Position poller     │ │
│  │  • UI rendering      │  │    (200ms interval)   │ │
│  │  • DOM manipulation  │  │                       │ │
│  │                      │  │                       │ │
│  └──────────────────────┘  └───────────────────────┘ │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### Thread Architecture

```
                         ┌─────────────────┐
                         │   Main Thread   │
                         │   (Rust/Tauri)  │
                         └────────┬────────┘
                                  │
              ┌───────────────────┼───────────────────┐
              │                   │                   │
    ┌─────────▼──────────┐ ┌─────▼──────────┐ ┌──────▼──────────┐
    │  mpv-event-loop    │ │ position-poller │ │  tokio-worker   │
    │  (OS thread)       │ │ (OS thread)     │ │  (async pool)   │
    │                    │ │                 │ │                 │
    │  • wait_event()    │ │  • sleep(200ms) │ │  • HTTP calls   │
    │  • EndFile         │ │  • get pos/dur  │ │  • DB queries   │
    │  • PropertyChanged │ │  • send event   │ │  • File I/O     │
    │  • StartFile       │ │                 │ │                 │
    └────────────────────┘ └─────────────────┘ └─────────────────┘
```

---

## Data Flow

### 1. Playback Flow

```
User clicks Play on a track
         │
         ▼
┌─────────────────────────┐
│  React Component         │
│  (TrackRow / ContentArea)│
│                          │
│  double-click handler    │
│  calls store.play(track) │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐     ┌─────────────────────────┐
│  Zustand player-store   │     │  Optimistic UI Update    │
│                         │     │                          │
│  • set currentTrack     │────►│  • isPlaying = true      │
│  • set queue            │     │  • currentTrack = track   │
│  • set queueIndex       │     │  • position = 0           │
│  • set isPlaying = true │     │                          │
│  • start position timer │     │  React re-renders        │
└───────────┬─────────────┘     └─────────────────────────┘
            │
            ▼
┌─────────────────────────┐
│  api.playerPlayTracks()  │
│                          │
│  invoke("player_play_    │
│    tracks", {            │
│      trackIds: [...],    │
│      startIndex: idx     │
│    })                    │
└───────────┬─────────────┘
            │
            │  Tauri IPC
            │  (JSON serialization)
            ▼
┌─────────────────────────┐
│  #[tauri::command]       │
│  player_play_tracks()    │
│                          │
│  1. Lock AppState        │
│  2. Get database ref     │
│  3. Fetch Track from DB  │
│  4. Call player.play_queue│
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  PlayerEngine            │
│  (engine/player/mod.rs)  │
│                          │
│  1. Store queue in       │
│     Mutex<Vec<Track>>    │
│  2. Set queue_index      │
│  3. Call play_track()    │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  MpvHandle (FFI)         │
│  (engine/player/mpv.rs)  │
│                          │
│  1. Set volume property  │
│  2. Set mute = "no"      │
│  3. load_file(path)      │
│     └► mpv_command_async │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  libmpv2 (OS audio)      │
│                          │
│  • Decode audio file     │
│  • Apply EQ/replay gain  │
│  • Output to speakers    │
│                          │
│  Emits events:           │
│  • EndFile               │
│  • PropertyChanged       │
└─────────────────────────┘
```

### 2. Position Sync Flow

```
┌─────────────────────┐         ┌─────────────────────┐
│  position-poller    │         │  mpv-event-loop     │
│  (OS thread)        │         │  (OS thread)        │
│                     │         │                     │
│  every 200ms:       │         │  on events:         │
│  ┌───────────────┐  │         │  ┌───────────────┐  │
│  │ sleep(200ms)  │  │         │  │ wait_event()  │  │
│  │ get time-pos  │  │         │  │               │  │
│  │ get duration  │  │         │  │ PropertyChanged│  │
│  │ store atomics │  │         │  │ EndFile       │  │
│  │ send event ───┼──┼─────────┼─►│ StartFile     │  │
│  └───────────────┘  │  mpsc   │  └───────┬───────┘  │
│                     │  channel │          │          │
└─────────────────────┘         └──────────┼──────────┘
                                           │
                                           ▼
                                  ┌─────────────────┐
                                  │  AppState       │
                                  │  (Mutex)        │
                                  │                 │
                                  │  position_ms ───┼──► Tauri IPC ──► Frontend
                                  │  duration_ms ───┼──► Tauri IPC ──► Frontend
                                  │  state ─────────┼──► Tauri IPC ──► Frontend
                                  └─────────────────┘
```

### 3. Library Scan Flow

```
┌───────────────┐
│ User clicks   │
│ "Scan Folder" │
└───────┬───────┘
        │
        ▼
┌─────────────────────────┐
│ ScanFolderModal          │
│                          │
│ 1. Open native dialog    │
│    (tauri-plugin-dialog) │
│ 2. Get selected path     │
│ 3. Call libraryScan(path)│
└───────┬─────────────────┘
        │
        ▼
┌─────────────────────────┐
│ api.libraryScan(path)    │
│ invoke("library_scan")   │
└───────┬─────────────────┘
        │
        ▼
┌─────────────────────────┐
│ commands::library_scan   │
│                          │
│ 1. Get or create library │
│    record in SQLite      │
│ 2. Create Scanner        │
│ 3. scan_directory()      │
└───────┬─────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────┐
│  LibraryScanner::scan_directory()                │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │  walkdir::WalkDir                        │    │
│  │                                          │    │
│  │  for entry in walker {                    │    │
│  │    if is_audio_file(entry.path()) {       │    │
│  │      ┌──────────────────────────────┐    │    │
│  │      │  lofty::read_from_path()     │    │    │
│  │      │                              │    │    │
│  │      │  Extract:                     │    │    │
│  │      │  • title, artist, album       │    │    │
│  │      │  • duration, bitrate          │    │    │
│  │      │  • genre, year, track#        │    │    │
│  │      │  • album art → save to cache  │    │    │
│  │      └──────────────┬───────────────┘    │    │
│  │                     │                    │    │
│  │                     ▼                    │    │
│  │      ┌──────────────────────────────┐    │    │
│  │      │  database.insert_track()     │    │    │
│  │      │  INSERT INTO tracks ...      │    │    │
│  │      │  ON CONFLICT UPDATE          │    │    │
│  │      └──────────────────────────────┘    │    │
│  │                                          │    │
│  │  }                                       │    │
│  └──────────────────────────────────────────┘    │
│                                                  │
│  Return ScanStats { tracks_added, errors }       │
└─────────────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│ library_store.loadTracks  │
│                          │
│ Refetch all tracks       │
│ Update trackCount        │
│ UI refreshes             │
└─────────────────────────┘
```

### 4. Settings Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    SETTINGS LIFECYCLE                          │
│                                                               │
│  ┌──────────┐         ┌──────────┐         ┌──────────────┐  │
│  │  Launch   │         │ Runtime  │         │   Persist    │  │
│  │          │         │          │         │              │  │
│  │ load_    │────►    │ Frontend │────►    │ settings_    │  │
│  │ settings │         │ modifies │         │ update()     │  │
│  │ ()       │         │ UI       │         │              │  │
│  └────┬─────┘         └──────────┘         └──────┬───────┘  │
│       │                                           │          │
│       ▼                                           ▼          │
│  ┌─────────────────┐                    ┌──────────────────┐ │
│  │  settings.json  │                    │  settings.json   │ │
│  │  (app_data_dir) │                    │  (write)         │ │
│  │                 │                    │                  │ │
│  │  {              │                    │  {               │ │
│  │   "general": {},│                    │   "general": {}, │ │
│  │   "playback": {}│                    │   "playback": {} │ │
│  │   "audio": {}   │                    │   "audio": {}    │ │
│  │   "ui": {}      │                    │   "ui": {}       │ │
│  │   ...           │                    │   ...            │ │
│  │  }              │                    │  }               │ │
│  └─────────────────┘                    └──────────────────┘ │
│                                                               │
│  Settings structure:                                          │
│                                                               │
│  GeneralSettings ─────┐                                       │
│  PlaybackSettings ────┤                                       │
│  LibrarySettings ─────┼──► Settings                           │
│  AudioSettings ───────┤    (flat struct)                      │
│  NetworkSettings ─────┤                                       │
│  UISettings ──────────┤                                       │
│  PrivacySettings ─────┤                                       │
│  ShortcutSettings ────┘                                       │
└──────────────────────────────────────────────────────────────┘
```

---

## Component Hierarchy

Resonance follows **Atomic Design** methodology:

```
┌──────────────────────────────────────────────────────────────────┐
│                     COMPONENT ARCHITECTURE                        │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  TEMPLATE                                                   │  │
│  │  ┌──────────────────────────────────────────────────────┐  │  │
│  │  │  MainLayout                                          │  │  │
│  │  │                                                      │  │  │
│  │  │  ┌─────────────────────────────────────────────┐     │  │  │
│  │  │  │  ORGANISM                                     │     │  │  │
│  │  │  │  ┌──────────────────────────────────────┐   │     │  │  │
│  │  │  │  │  Sidebar                              │   │     │  │  │
│  │  │  │  │  ├─ SearchBar                         │   │     │  │  │
│  │  │  │  │  ├─ NavigationList                    │   │     │  │  │
│  │  │  │  │  │   ├─ NavItem (Home)                │   │     │  │  │
│  │  │  │  │  │   ├─ NavItem (Library)             │   │     │  │  │
│  │  │  │  │  │   ├─ NavItem (Playlists)           │   │     │  │  │
│  │  │  │  │  │   └─ NavItem (Settings)            │   │     │  │  │
│  │  │  │  │  └─ PlaylistList                      │   │     │  │  │
│  │  │  │  │       └─ PlaylistItem                  │   │     │  │  │
│  │  │  │  └──────────────────────────────────────┘   │     │  │  │
│  │  │  │                                              │     │  │  │
│  │  │  │  ┌──────────────────────────────────────┐   │     │  │  │
│  │  │  │  │  ContentArea                          │   │     │  │  │
│  │  │  │  │  ├─ TrackList / AlbumGrid / etc.      │   │     │  │  │
│  │  │  │  │  │   └─ TrackRow (molecule)           │   │     │  │  │
│  │  │  │  │  └─ EmptyState                        │   │     │  │  │
│  │  │  │  └──────────────────────────────────────┘   │     │  │  │
│  │  │  │                                              │     │  │  │
│  │  │  │  ┌──────────────────────────────────────┐   │     │  │  │
│  │  │  │  │  NowPlayingBar                        │   │     │  │  │
│  │  │  │  │  ├─ TrackInfo (album art + metadata)  │   │     │  │  │
│  │  │  │  │  ├─ PlaybackControls (play/skip/etc)  │   │     │  │  │
│  │  │  │  │  ├─ ProgressBar (seek)                │   │     │  │  │
│  │  │  │  │  └─ VolumeControl                     │   │     │  │  │
│  │  │  │  └──────────────────────────────────────┘   │     │  │  │
│  │  │  │                                              │     │  │  │
│  │  │  │  ┌──────────────────────────────────────┐   │     │  │  │
│  │  │  │  │  TrackDetailPanel                     │   │     │  │  │
│  │  │  │  │  └─ Metadata, Tags, Lyrics, Stats    │   │     │  │  │
│  │  │  │  └──────────────────────────────────────┘   │     │  │  │
│  │  │  └──────────────────────────────────────────────┘     │  │  │
│  │  └──────────────────────────────────────────────────────┘  │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────────────┐  │  │
│  │  │  MOLECULES (Global overlays)                         │  │  │
│  │  │  ├─ ContextMenu                                      │  │  │
│  │  │  ├─ ScanFolderModal                                  │  │  │
│  │  │  ├─ TrackInfoModal                                   │  │  │
│  │  │  ├─ CreatePlaylistModal                              │  │  │
│  │  │  └─ ConfirmDeleteModal                               │  │  │
│  │  └──────────────────────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  ATOMS (Shared primitives)                                 │  │
│  │  ├─ Button       ├─ Badge        ├─ Dialog                 │  │
│  │  ├─ Progress     ├─ Separator    ├─ Skeleton                │  │
│  │  └─ Tooltip                                │                │  │
│  └────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Route Tree

```
__root.tsx (MainLayout wraps everything)
│
├── /                          → index.tsx        (Home)
├── /library/$view             → library.$view.tsx (Tracks/Albums/Artists/Genres)
├── /playlists                 → playlists.tsx     (All playlists)
├── /playlists/$id             → playlists.$id.tsx (Single playlist)
└── /settings                  → settings.tsx      (Settings page)
```

---

## State Management

Resonance uses **5 Zustand stores**, each responsible for a single domain:

```
┌──────────────────────────────────────────────────────────────────┐
│                     ZUSTAND STORE ARCHITECTURE                     │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  player-store                                                │  │
│  │                                                             │  │
│  │  State:                  Actions:                            │  │
│  │  ├─ isPlaying           ├─ play(track, tracks?)             │  │
│  │  ├─ currentTrack        ├─ pause()                          │  │
│  │  ├─ queue               ├─ togglePlay()                     │  │
│  │  ├─ queueIndex          ├─ next()                           │  │
│  │  ├─ position            ├─ previous()                       │  │
│  │  ├─ duration            ├─ seek(ms)                         │  │
│  │  ├─ volume              ├─ setVolume(vol)                   │  │
│  │  ├─ muted               ├─ toggleMute()                     │  │
│  │  ├─ shuffle             ├─ toggleShuffle()                  │  │
│  │  ├─ repeat              ├─ toggleRepeat()                   │  │
│  │  ├─ crossfade           ├─ addToQueue(track)                │  │
│  │  ├─ crossfadeDuration   ├─ removeFromQueue(index)           │  │
│  │  ├─ gapless             ├─ clearQueue()                     │  │
│  │  └─ error               └─ loadState()                      │  │
│  │                                                             │  │
│  │  Side effects:                                              │  │
│  │  • API calls to Rust backend                                │  │
│  │  • Position timer (250ms interval for UI smoothness)         │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  library-store                                               │  │
│  │                                                             │  │
│  │  State:                  Actions:                            │  │
│  │  ├─ tracks              ├─ loadTracks()                     │  │
│  │  ├─ trackCount          ├─ loadTrackCount()                 │  │
│  │  ├─ favorites           ├─ loadFavorites()                  │  │
│  │  ├─ recentlyPlayed      ├─ loadRecentlyPlayed()             │  │
│  │  ├─ mostPlayed          ├─ loadMostPlayed()                 │  │
│  │  ├─ artists             ├─ loadArtists()                    │  │
│  │  ├─ albums              ├─ loadAlbums()                     │  │
│  │  ├─ genres              ├─ loadGenres()                     │  │
│  │  ├─ searchResults       ├─ search(query)                    │  │
│  │  └─ isLoading           └─ toggleFavorite(id)               │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  playlist-store                                              │  │
│  │                                                             │  │
│  │  State:                  Actions:                            │  │
│  │  ├─ playlists           ├─ loadPlaylists()                  │  │
│  │  ├─ currentPlaylist     ├─ createPlaylist(name, desc?)      │  │
│  │  ├─ playlistTracks      ├─ deletePlaylist(id)               │  │
│  │  └─ isLoading           ├─ loadPlaylistTracks(id)           │  │
│  │                         ├─ addTrackToPlaylist(plId, trId)   │  │
│  │                         └─ removeTrackFromPlaylist(plId,trId)│  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  ui-store                                                    │  │
│  │                                                             │  │
│  │  State:                  Actions:                            │  │
│  │  ├─ sidebarOpen         ├─ toggleSidebar()                  │  │
│  │  ├─ sidebarWidth        ├─ setSidebarWidth(width)           │  │
│  │  ├─ activeModal         ├─ openModal(name)                  │  │
│  │  ├─ contextMenu         ├─ closeModal()                     │  │
│  │  └─ trackDetailOpen     ├─ showContextMenu(x, y, items)     │  │
│  │                         └─ hideContextMenu()                │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │  settings-store                                              │  │
│  │                                                             │  │
│  │  State:                  Actions:                            │  │
│  │  ├─ settings            ├─ loadSettings()                   │  │
│  │  └─ isLoading           ├─ updateSettings(partial)          │  │
│  │                         └─ resetSettings()                  │  │
│  └─────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Store Interaction Diagram

```
┌─────────────┐  play(track)  ┌──────────────┐  invoke()  ┌────────────┐
│  ContentArea │──────────────►│ player-store │───────────►│   Rust     │
│  (Component) │              │              │            │  Backend   │
└─────────────┘              └──────┬───────┘            └─────┬──────┘
                                    │                          │
                                    │  track updated           │  track data
                                    ▼                          ▼
                             ┌──────────────┐            ┌────────────┐
                             │  UI updates  │            │  SQLite    │
                             │  (React)     │            │  Database  │
                             └──────────────┘            └────────────┘
                                    ▲
                                    │  query()
┌─────────────┐  loadTracks()       │
│  library-   │─────────────────────┘
│  store      │
└──────┬──────┘
       │  searchResults
       ▼
┌─────────────┐
│  SearchBar   │
│  (Component) │
└──────────────┘
```

---

## Audio Engine

### libmpv2 Integration

```
┌──────────────────────────────────────────────────────────────┐
│                    AUDIO ENGINE ARCHITECTURE                   │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │  PlayerEngine (Rust struct)                              │  │
│  │                                                         │  │
│  │  ┌───────────────────────────────────────────────────┐  │  │
│  │  │  PlayerInner (Atomic + Mutex state)                │  │  │
│  │  │                                                   │  │  │
│  │  │  state: AtomicUsize     (0=stop, 1=play, 2=pause) │  │  │
│  │  │  volume: Mutex<f64>     (0.0 - 1.0)               │  │  │
│  │  │  muted: AtomicBool                                 │  │  │
│  │  │  position_ms: AtomicI32                            │  │  │
│  │  │  duration_ms: AtomicI32                            │  │  │
│  │  │  current_track: Mutex<Option<Track>>               │  │  │
│  │  │  queue: Mutex<Vec<Track>>                          │  │  │
│  │  │  queue_index: AtomicI32                            │  │  │
│  │  │  shuffle: AtomicBool                               │  │  │
│  │  │  repeat: AtomicUsize    (0=off, 1=one, 2=all)     │  │  │
│  │  └───────────────────────────────────────────────────┘  │  │
│  │                                                         │  │
│  │  ┌──────────────────────┐  ┌─────────────────────────┐  │  │
│  │  │  MpvHandle (FFI)     │  │  Event Channel           │  │  │
│  │  │                      │  │  (mpsc::unbounded)       │  │  │
│  │  │  • load_file()       │  │                          │  │  │
│  │  │  • set_property_*()  │  │  PlayerEvent {           │  │  │
│  │  │  • command()         │  │    kind: PlayerEventKind │  │  │
│  │  │  • get_property_*()  │  │    timestamp: u64        │  │  │
│  │  │  • wait_event()      │  │  }                       │  │  │
│  │  └──────────────────────┘  └─────────────────────────┘  │  │
│  │                                                         │  │
│  │  Spawned Threads:                                       │  │
│  │  ├─ mpv-event-loop    (handles mpv events)              │  │
│  │  └─ position-poller   (polls position every 200ms)      │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │  Event Types (PlayerEventKind)                          │  │
│  │                                                         │  │
│  │  TrackChanged { track_id }                              │  │
│  │  PlaybackStarted { track_id }                           │  │
│  │  PlaybackPaused { position_ms }                         │  │
│  │  PlaybackResumed { position_ms }                        │  │
│  │  PlaybackStopped                                        │  │
│  │  PlaybackFinished { track_id }   ← triggers next()     │  │
│  │  PositionChanged { pos, dur }      ← position sync      │  │
│  │  VolumeChanged { volume }                               │  │
│  │  MuteChanged { muted }                                  │  │
│  │  Error { message }                                      │  │
│  └─────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### Audio Pipeline

```
                    ┌──────────────────────────────────────────┐
                    │           AUDIO PIPELINE                   │
                    │                                           │
  Audio File ──────►│  ┌─────────┐  ┌──────────┐  ┌────────┐  │
                    │  │  Demux   │  │  Decode   │  │ Output │  │──► Speakers
                    │  │  (mpv)   │─►│  (mpv)    │─►│  (ao)  │  │
                    │  └─────────┘  └──────────┘  └────────┘  │
                    │                                           │
                    │  Optional processing:                     │
                    │  ├─ ReplayGain normalization              │
                    │  ├─ Equalizer (parametric)                │
                    │  ├─ Volume scaling                        │
                    │  └─ Mute                                  │
                    │                                           │
                    │  Supported formats (via libmpv2):         │
                    │  MP3, FLAC, OGG, AAC, WAV, AIFF,         │
                    │  ALAC, WMA, OPUS, M4A, and more           │
                    └──────────────────────────────────────────┘
```

---

## Database Architecture

### Connection Configuration

```rust
PRAGMA journal_mode = WAL;       // Write-Ahead Logging (concurrent reads)
PRAGMA foreign_keys = ON;        // Referential integrity
PRAGMA busy_timeout = 5000;      // 5s wait on locks
PRAGMA synchronous = NORMAL;     // Balanced durability/performance
```

### Query Patterns

```
┌──────────────────────────────────────────────────────────────────┐
│                    QUERY PATTERNS                                 │
│                                                                   │
│  READ PATH (optimized):                                           │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │  SELECT * FROM tracks ORDER BY date_added DESC;           │    │
│  │  SELECT * FROM tracks WHERE favorite = 1;                │    │
│  │  SELECT * FROM tracks WHERE title LIKE ?1;               │    │
│  │  SELECT artist FROM tracks GROUP BY artist;              │    │
│  │  SELECT album FROM tracks GROUP BY album;                │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                   │
│  WRITE PATH (batched):                                            │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │  INSERT INTO tracks (...) VALUES (...)                    │    │
│  │    ON CONFLICT(file_path) DO UPDATE SET ...               │    │
│  │                                                           │    │
│  │  (Used during scan to upsert all tracks)                  │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                   │
│  INDEXES (19 total):                                              │
│  ├─ idx_tracks_artist, idx_tracks_album, idx_tracks_genre        │
│  ├─ idx_tracks_year, idx_tracks_title, idx_tracks_favorite       │
│  ├─ idx_tracks_play_count, idx_tracks_date_added                 │
│  ├─ idx_tracks_library, idx_playlist_tracks_*                    │
│  ├─ idx_history_*, idx_scrobbles_pending                         │
│  ├─ idx_lyrics_track, idx_bookmarks_track                        │
│  └─ idx_podcast_episodes_subscription                            │
└──────────────────────────────────────────────────────────────────┘
```

### Entity Relationship Summary

```
tracks ──────┬──── libraries    (many tracks → one library)
             ├──── playlist_tracks ──── playlists  (many-to-many)
             ├──── track_tags ──── tags              (many-to-many)
             ├──── lyrics                              (one-to-one)
             ├──── bookmarks                           (one-to-many)
             ├──── history                             (one-to-many)
             └──── scrobbles                           (one-to-many)

podcast_subscriptions ───── podcast_episodes          (one-to-many)

smart_playlists ───── playlists                        (one-to-one)

scan_state ───── libraries                             (one-to-many)
```

---

## Integration Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                    INTEGRATION LAYER                              │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  IntegrationManager                                       │   │
│  │                                                           │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │   │
│  │  │  Scrobbling  │  │   Metadata  │  │  Cloud Storage  │  │   │
│  │  │             │  │             │  │                 │  │   │
│  │  │  Last.fm    │  │ MusicBrainz │  │  Dropbox        │  │   │
│  │  │  ListenBrnz │  │  Genius     │  │  OneDrive       │  │   │
│  │  │  Discord    │  │  Spotify    │  │  Google Drive   │  │   │
│  │  └──────┬──────┘  └──────┬──────┘  └────────┬────────┘  │   │
│  │         │                │                   │           │   │
│  │         ▼                ▼                   ▼           │   │
│  │  ┌──────────────────────────────────────────────────┐   │   │
│  │  │  HTTP Client Pool (reqwest)                       │   │   │
│  │  │                                                   │   │   │
│  │  │  • Connection pooling                             │   │   │
│  │  │  • Retry logic                                    │   │   │
│  │  │  • Rate limiting                                  │   │   │
│  │  │  • Timeout handling                               │   │   │
│  │  └──────────────────────────────────────────────────┘   │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Media Server Clients                                     │   │
│  │                                                           │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌────────────────┐ │   │
│  │  │  Plex   │ │ Jellyfin│ │  Emby   │ │  Navidrome     │ │   │
│  │  │         │ │         │ │         │ │                │ │   │
│  │  │ REST API│ │ REST API│ │ REST API│ │ Subsonic API   │ │   │
│  │  └─────────┘ └─────────┘ └─────────┘ └────────────────┘ │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  File Protocol Clients                                    │   │
│  │                                                           │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐                     │   │
│  │  │  SMB    │ │  FTP    │ │ WebDAV  │                     │   │
│  │  │         │ │         │ │         │                     │   │
│  │  │ Network │ │ Standard│ │ HTTP    │                     │   │
│  │  │ share   │ │ proto   │ │ based   │                     │   │
│  │  └─────────┘ └─────────┘ └─────────┘                     │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Subtitle Providers                                       │   │
│  │                                                           │   │
│  │  ┌───────────────┐  ┌──────────────┐                      │   │
│  │  │ OpenSubtitles  │  │    SubDL     │                      │   │
│  │  │               │  │              │                      │   │
│  │  │  REST API v2  │  │  REST API    │                      │   │
│  │  └───────────────┘  └──────────────┘                      │   │
│  └───────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

---

## Security Model

```
┌──────────────────────────────────────────────────────────────────┐
│                    SECURITY ARCHITECTURE                          │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Tauri IPC Security                                       │   │
│  │                                                           │   │
│  │  • Commands are the ONLY way frontend calls backend       │   │
│  │  • All #[tauri::command] functions have typed args        │   │
│  │  • No arbitrary code execution from frontend              │   │
│  │  • State access requires Mutex lock                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Data Security                                            │   │
│  │                                                           │   │
│  │  • Credentials stored in OS keychain (planned)            │   │
│  │  • Proxy passwords referenced by ID, not stored in JSON   │   │
│  │  • API keys in .env (gitignored)                          │   │
│  │  • No telemetry by default                                │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  File System Security                                     │   │
│  │                                                           │   │
│  │  • Scoped file access via tauri-plugin-fs                 │   │
│  │  • User-initiated folder selection only                   │   │
│  │  • No write access outside app data directory             │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

---

## Performance Considerations

### Optimization Strategies

```
┌──────────────────────────────────────────────────────────────────┐
│                    PERFORMANCE STRATEGIES                         │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  1. OPTIMISTIC UI                                         │   │
│  │                                                           │   │
│  │  Frontend updates state immediately, then syncs with     │   │
│  │  backend asynchronously. User never waits for IPC.        │   │
│  │                                                           │   │
│  │  play(track) → UI updates → invoke() → backend           │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  2. DUAL POSITION TRACKING                                │   │
│  │                                                           │   │
│  │  Frontend: 250ms timer for smooth progress bar            │   │
│  │  Backend: 200ms poller for accurate mpv position          │   │
│  │                                                           │   │
│  │  Result: Smooth UI + accurate sync                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  3. ATOMIC STATE                                          │   │
│  │                                                           │   │
│  │  Player state uses AtomicBool/AtomicI32/AtomicUsize       │   │
│  │  for lock-free reads from mpv event threads.              │   │
│  │                                                           │   │
│  │  Mutex only used for complex types (Vec, Option).         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  4. SQLite WAL MODE                                       │   │
│  │                                                           │   │
│  │  Write-Ahead Logging allows concurrent reads during       │   │
│  │  writes. Critical for library scanning while browsing.    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  5. LAZY LOADING                                          │   │
│  │                                                           │   │
│  │  Tracks are loaded on-demand. Only counts queried         │   │
│  │  initially; full data fetched per-view.                   │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  6. BUNDLE SIZE                                           │   │
│  │                                                           │   │
│  │  • Vite tree-shaking                                      │   │
│  │  • No heavy UI library (pure Tailwind + custom atoms)     │   │
│  │  • Tauri: no Chromium overhead (~3-5MB binary)            │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

### Benchmark Targets

| Metric | Target |
|:-------|:-------|
| Cold start to playing | < 2 seconds |
| Library scan (10K tracks) | < 15 seconds |
| Search response | < 50ms |
| UI frame rate | 60fps |
| Memory usage (idle) | < 80MB |
| Memory usage (10K library) | < 150MB |
| Binary size (macOS) | ~8-12MB |

---

## Design Decisions

### Why Tauri over Electron?

| Factor | Tauri 2 | Electron |
|:-------|:--------|:---------|
| Binary size | ~8-12MB | ~150MB+ |
| Memory (idle) | ~50-80MB | ~150-300MB |
| Native code | Rust (safe, fast) | Node.js (JS) |
| WebView | OS native | Chromium (bundled) |
| Security | Scoped permissions | Full Node access |
| IPC | Type-safe commands | IPC channels |

### Why libmpv2 over rodio/Symphonia for playback?

-   **Format support**: libmpv2 supports every format out of the box
-   **Gapless playback**: Built-in gapless support
-   **Streaming**: Handles network streams natively
-   **Battle-tested**: Used by VLC, mpv, and dozens of media players
-   **Cross-platform**: Same behavior on macOS, Linux, Windows

### Why Zustand over Redux/MobX?

-   **Minimal boilerplate**: No actions, reducers, or providers
-   **TypeScript-first**: Excellent type inference
-   **Performance**: Selective re-renders via selector functions
-   **Bundle size**: ~1KB gzipped
-   **Async support**: Easy integration with Tauri invoke()

### Why SQLite over PostgreSQL/JSON files?

-   **Zero config**: No server setup required
-   **Single file**: Entire database in one portable file
-   **ACID**: Transactional safety for concurrent operations
-   **Performance**: WAL mode handles concurrent reads/writes
-   **Portability**: Works in portable mode (no system dependencies)
-   **Migrations**: Versioned schema for safe upgrades

### Why TanStack Router over React Router?

-   **File-based routing**: Convention over configuration
-   **Type-safe params**: `$id` params are fully typed
-   **Search params**: Typed URL search parameters
-   **Devtools**: Built-in route visualization
-   **Performance**: Automatic code-splitting per route

### Component Architecture Decision: Atomic Design

Resonance uses **Atomic Design** because:

1.  **Consistency**: Every UI element has a clear role (atom, molecule, organism, template)
2.  **Reusability**: Atoms like `Button`, `Badge`, `Tooltip` are used everywhere
3.  **Testability**: Small, focused components are easy to test
4.  **Scalability**: New features follow the established pattern
5.  **Communication**: Team can reference the hierarchy in discussions
