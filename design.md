# Resonance — Technical & Architectural Design Specification

> Complete technical architecture, data flow, design system, component hierarchy, database schema, and audio engine specifications for Resonance — the Next-Gen Offline Desktop Music Player built with Tauri v2, Rust (libmpv2), React 19, and Tailwind CSS v4.

---

## Table of Contents

- [1. Design Philosophy & Core Principles](#1-design-philosophy--core-principles)
- [2. Design System & Visual Specification](#2-design-system--visual-specification)
- [3. System Architecture](#3-system-architecture)
- [4. Process Model & Threading](#4-process-model--threading)
- [5. Data Flow Sequences](#5-data-flow-sequences)
  - [5.1 Playback Flow](#51-playback-flow)
  - [5.2 Position Sync Flow](#52-position-sync-flow)
  - [5.3 Library Directory Scanning Flow](#53-library-directory-scanning-flow)
  - [5.4 Settings Lifecycle Flow](#54-settings-lifecycle-flow)
- [6. Component Hierarchy & Atomic Design](#6-component-hierarchy--atomic-design)
- [7. Custom UI Primitives](#7-custom-ui-primitives)
- [8. State Management (Zustand Stores)](#8-state-management-zustand-stores)
- [9. Route Structure & Navigation](#9-route-structure--navigation)
- [10. Audio Engine Architecture (Rust & libmpv2)](#10-audio-engine-architecture-rust--libmpv2)
- [11. Database Schema & Persistence](#11-database-schema--persistence)
- [12. Third-Party Integrations Architecture](#12-third-party-integrations-architecture)
- [13. Security Model & IPC Boundaries](#13-security-model--ipc-boundaries)

---

## 1. Design Philosophy & Core Principles

Resonance is engineered around four fundamental architectural pillars:

1. **Separation of Concerns** — The React frontend handles UI state, user events, and rendering; the Rust backend manages audio decoding, SQLite persistence, OS hardware integration, and filesystem scanning.
2. **Offline-First & Fast** — Core music playback, metadata indexing, search, and playlist management require zero network connection. Third-party APIs (Last.fm, Discord Presence, Genius) enhance the user experience asynchronously.
3. **Pure Dark Indigo Aesthetic** — Modern UI built with Tailwind CSS v4 featuring translucent surface borders (`border-indigo-500/20`), dark elevated cards (`#14141d`), vibrant indigo brand accents (`#6366f1`), and zero harsh white borders.
4. **Fluid Motion & Easing Curves** — All state transitions (sidebar expansion, popover dropdowns, modal overlays, track list hover states) use custom cubic-bezier easing curves.

---

## 2. Design System & Visual Specification

### Color Palette Tokens

| Token / Layer | Hex Code | Tailwind Utility Class | Description & Usage |
| :--- | :--- | :--- | :--- |
| **Base Canvas** | `#0c0c0e` | `bg-[#0c0c0e]` | Main content viewport dark background |
| **Sidebar Surface** | `#111116` / `#14141c` | `bg-[#111116]` | Left navigation sidebar background |
| **Elevated Cards** | `#14141d` / `#181824` | `bg-[#14141d]` | Settings cards, modals, and track list surfaces |
| **Hover Surface** | `#1a1a24` | `hover:bg-white/[0.05]` | Row selection & button hover states |
| **Primary Accent** | `#6366f1` / `#4f46e5` | `bg-indigo-600` | Primary action CTAs, scrubber progress, active badges |
| **Accent Glow / Text**| `#818cf8` / `#a5b4fc` | `text-indigo-400` | Active nav icons, section headers, playing indicators |
| **Dark Borders** | N/A | `border-indigo-500/20` | Translucent 1px surface boundaries (zero stark white lines) |
| **Primary Text** | `#ffffff` | `text-white` | Track titles, card headers, active labels |
| **Secondary Text** | `#94a3b8` | `text-zinc-400` | Artist names, album names, setting descriptions |
| **Muted Meta** | `#64748b` | `text-zinc-500` | Table headers (`TITLE`, `ALBUM`, `TIME`), timestamps |

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              USER'S MACHINE                                     │
│                                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────────┐ │
│  │                         FRONTEND PROCESS (Vite + React)                     │ │
│  │                                                                             │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │ │
│  │  │ React 19 │  │ Zustand  │  │ TanStack │  │ i18next  │  │ Lucide Icons │ │ │
│  │  │  App     │  │ Stores   │  │ Router   │  │ (i18n)   │  │ (SVG UI)     │ │ │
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
│  │                                                   │  │   + OS Audio     │  ││ │
│  │                                                   │  └──────────────────┘  ││ │
│  │                                                   └────────────────────────┘│ │
│  └─────────────────────────────────────────────────────────────────────────────┘ │
│                                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────────────┐ │
│  │                         SHARED STORAGE & DATA                               │ │
│  │                                                                             │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │ │
│  │  │  resonance.db    │  │  settings.json   │  │  art_cache/              │  │ │
│  │  │  (SQLite WAL)    │  │  (User prefs)    │  │  (Cover thumbnails)      │  │ │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────────────┘  │ │
│  └─────────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Process Model & Threading

Resonance runs as a native desktop process managed by Tauri v2:

```
┌──────────────────────────────────────────────────────┐
│                    OS PROCESS                         │
│                                                      │
│  ┌──────────────────────┐  ┌───────────────────────┐ │
│  │    MAIN THREAD       │  │  TOKIO ASYNC RUNTIME  │ │
│  │    (Rust)            │  │  (Rust)               │ │
│  │                      │  │                       │ │
│  │  • Tauri app setup   │  │  • HTTP integration   │ │
│  │  • State init        │  │  • SQLite queries     │ │
│  │  • Command dispatch  │  │  • Directory scanner  │ │
│  │  • Plugin loading    │  │  • Event channels     │ │
│  └──────────────────────┘  └───────────────────────┘ │
│                                                      │
│  ┌──────────────────────┐  ┌───────────────────────┐ │
│  │   WEBVIEW THREAD     │  │  MPV EVENT THREADS    │ │
│  │   (WebKit / Blink)   │  │  (OS Native Threads)  │ │
│  │                      │  │                       │ │
│  │  • React 19 UI       │  │  • mpv_wait_event()   │ │
│  │  • DOM rendering     │  │  • Position poller    │ │
│  │  • CSS transitions   │  │    (200ms interval)   │ │
│  └──────────────────────┘  └───────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

---

## 5. Data Flow Sequences

### 5.1 Playback Flow

```
User double-clicks a track in TrackRow
         │
         ▼
┌─────────────────────────┐
│  React TrackRow         │  Optimistic Update
│  calls store.play(track)│───────────────────────┐
└───────────┬─────────────┘                       │
            │                                     ▼
            ▼                       ┌─────────────────────────┐
┌─────────────────────────┐         │ Zustand player-store    │
│ api.playerPlayTracks()  │         │  • isPlaying = true     │
│ invoke("player_play_   │         │  • currentTrack = track  │
│   tracks", {ids, idx})  │         │  • position = 0         │
└───────────┬─────────────┘         └─────────────────────────┘
            │
            │ Tauri IPC Boundary
            ▼
┌─────────────────────────┐
│ commands::player_play   │
│ Fetch track from SQLite │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ PlayerEngine (Rust)     │
│ Queue management & state│
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ MpvHandle (FFI)         │
│ mpv_command("loadfile") │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ libmpv2 OS Audio Engine │
│ PCM audio out to sound  │
└─────────────────────────┘
```

---

### 5.2 Position Sync Flow

```
┌─────────────────────┐         ┌─────────────────────┐
│  position-poller    │         │  mpv-event-loop     │
│  (OS thread)        │         │  (OS thread)        │
│                     │         │                     │
│  every 200ms:       │         │  on events:         │
│  • get time-pos     │         │  • EndFile          │
│  • get duration     │         │  • PropertyChanged  │
│  • broadcast event ─┼─────────┼─►• StartFile        │
│                     │         │                     │
└──────────┬──────────┘         └──────────┬──────────┘
           │                               │
           └──────────────┬────────────────┘
                          │
                          ▼
               ┌─────────────────────┐
               │ Tauri Event Emission│
               │ emit("player-state")│
               └──────────┬──────────┘
                          │ IPC Event
                          ▼
               ┌─────────────────────┐
               │ Zustand player-store│
               │ Updates position UI │
               └─────────────────────┘
```

---

### 5.3 Library Directory Scanning Flow

```
User selects music folder via ScanFolderModal
         │
         ▼
┌─────────────────────────┐
│ invoke("library_scan")  │
└───────────┬─────────────┘
            │ IPC Call
            ▼
┌─────────────────────────────────────────────────────────────┐
│ LibraryScanner::scan_directory() (Rust)                      │
│                                                             │
│ 1. WalkDir recursive file traversal                         │
│ 2. Filter audio extensions (.mp3, .flac, .m4a, .ogg, .wav) │
│ 3. Lofty metadata parsing:                                  │
│    • Title, Artist, Album, Genre, Year, Duration, Bitrate   │
│    • Extract cover art -> save to art_cache directory       │
│ 4. Batch SQL INSERT INTO tracks ON CONFLICT UPDATE          │
└───────────┬─────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────┐
│ Return ScanStats        │
│ { tracks_added, errors }│
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ Reload Zustand stores   │
│ loadTracks(), albums()  │
└─────────────────────────┘
```

---

## 6. Component Hierarchy & Atomic Design

```
src/
├── components/
│   ├── ui/                       # Atomic Primitives
│   │   ├── Button.tsx            # Indigo gradient & secondary dark buttons
│   │   ├── Input.tsx             # Styled dark text & number inputs
│   │   ├── Select.tsx            # Custom floating popover select menu
│   │   ├── Toggle.tsx            # Indigo animated switch toggle
│   │   └── Modal.tsx             # Backdrop-blurred overlay container
│   │
│   ├── molecule/                 # Composite Molecules
│   │   ├── TrackRow.tsx          # Multi-column track row item
│   │   ├── ContextMenu.tsx       # Right-click action context menu
│   │   ├── ScanFolderModal.tsx   # Music directory scanner modal
│   │   ├── TrackInfoModal.tsx   # Detailed metadata & tag inspector
│   │   ├── CreatePlaylistModal.tsx # New playlist creation modal
│   │   └── ConfirmDeleteModal.tsx # Action confirmation dialog
│   │
│   ├── organism/                 # Page Layout Organisms
│   │   ├── Sidebar.tsx           # Resizable navigation & playlist tree
│   │   ├── NowPlayingBar.tsx     # Transport controls, scrubber, volume
│   │   └── ContentArea.tsx       # Track list, Album grid, & Artist views
│   │
│   └── template/                 # Application Root Frame
│       └── MainLayout.tsx        # Responsive layout frame with animated sidebar
```

---

## 7. Custom UI Primitives

### Select (`src/components/ui/Select.tsx`)
Replaces browser `<select>` dropdowns with a custom floating popover menu:
- **Trigger Button:** `bg-[#14141c] border border-white/10 hover:border-indigo-500/40 text-xs font-semibold text-white px-3.5 py-2 rounded-xl` with an animated `ChevronDown` arrow (rotates 180° when open).
- **Floating Popover:** `absolute z-50 bg-[#181824]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl p-1.5 animate-in fade-in zoom-in-95`.
- **Selected Option:** `bg-indigo-600/20 text-indigo-300 border border-indigo-500/30` with right-aligned `Check` icon.
- **Listeners:** Handles click-outside events and `Escape` hotkey listener to auto-close.

### Toggle (`src/components/ui/Toggle.tsx`)
Custom animated switch component:
- **Track Container:** `bg-indigo-600 border-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.35)]` when checked; `bg-[#22222d] border-white/10` when off.
- **Thumb Circle:** `bg-indigo-100` when checked; `bg-zinc-300` when off.

---

## 8. State Management (Zustand Stores)

Domain state is partitioned into **5 Zustand stores** in `src/stores/`:

1. **`player-store.ts`**: Manages audio playback state (`isPlaying`, `currentTrack`, `position`, `duration`, `volume`, `muted`, `shuffle`, `repeat`, `queue`).
2. **`library-store.ts`**: Manages audio library tracks, albums, artists, genres, search queries, filtering, and sorting (`sortField`, `sortDirection`, `viewMode`).
3. **`playlist-store.ts`**: Manages custom user playlists, track associations, and playlist operations.
4. **`ui-store.ts`**: Manages UI interactive state (`sidebarOpen`, `sidebarWidth`, `activeModal`, `contextMenu`).
5. **`settings-store.ts`**: Manages user configuration preferences (`general`, `playback`, `audio`, `library`, `ui`, `network`, `privacy`, `shortcuts`).

---

## 9. Route Structure & Navigation

Managed via **TanStack Router** file-based routes in `src/routes/`:

```
src/routes/
├── __root.tsx              # Root route layout wrapper (MainLayout)
├── index.tsx               # Home Dashboard ("Good afternoon", recently/most played)
├── library.tsx             # Library layout header & pill navigation tabs
├── library.index.tsx       # Automatic redirect route (/library -> /library/tracks)
├── library.$view.tsx       # Dynamic library view (/library/tracks, /library/albums, etc.)
├── playlists.tsx           # Playlists root layout
├── playlists.index.tsx     # All playlists view
├── playlists.$id.tsx       # Single playlist track list view
└── settings.tsx            # Application settings & configuration panel
```

---

## 10. Audio Engine Architecture (Rust & libmpv2)

- **Backend Audio Core:** High-performance audio playback via `libmpv2` FFI bindings embedded in the Tauri Rust backend process (`src-tauri/src/engine/player/mpv.rs`).
- **Metadata Parser:** Audio file tags (ID3v2, FLAC metadata, embedded album art) are scanned using `lofty` (`src-tauri/src/engine/library/mod.rs`).
- **Position Polling:** Playback position is polled every 200ms in Rust OS threads and sent via Tauri IPC to `player-store.ts` for smooth scrubber animation.

---

## 11. Database Schema & Persistence

SQLite database schema (`resonance.db`) managed via migrations (`src-tauri/migrations/001_initial.sql`):

```sql
CREATE TABLE IF NOT EXISTS libraries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  last_scanned_at DATETIME
);

CREATE TABLE IF NOT EXISTS tracks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_path TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  artist TEXT,
  album TEXT,
  album_artist TEXT,
  genre TEXT,
  year INTEGER,
  track_number INTEGER,
  duration_ms INTEGER NOT NULL,
  bitrate INTEGER,
  sample_rate INTEGER,
  channels INTEGER,
  file_size INTEGER,
  album_art_path TEXT,
  favorite BOOLEAN DEFAULT FALSE,
  play_count INTEGER DEFAULT 0,
  last_played_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS playlists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id INTEGER NOT NULL,
  track_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, track_id),
  FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
  FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
);
```

---

## 12. Third-Party Integrations Architecture

Resonance includes a modular integration engine (`src-tauri/src/integrations/`) for third-party services:

- **Discord Rich Presence:** Displays current playing track, artist, and playback progress on Discord status (`src-tauri/src/integrations/discord/`).
- **Last.fm Scrobbler:** Automatically scrobbles played tracks to Last.fm after 50% or 2 minutes of playback (`src-tauri/src/integrations/lastfm/`).
- **Genius Lyrics:** Fetches synchronized & plain lyrics for playing tracks (`src-tauri/src/integrations/genius/`).
- **MusicBrainz:** Enriches missing album metadata, cover art, and release dates (`src-tauri/src/integrations/musicbrainz/`).

---

## 13. Security Model & IPC Boundaries

1. **Strict Content Security Policy (CSP):** Restricted webview capabilities ensuring local assets are loaded exclusively through Tauri's custom asset protocol (`asset://`).
2. **Explicit Command Whitelist:** Only predefined IPC handlers exposed in `src-tauri/src/commands/mod.rs` can be invoked by the React frontend.
3. **No Direct Filesystem Access in Frontend:** Frontend never reads or writes raw filesystem paths directly; all I/O is sanitized in Rust.
