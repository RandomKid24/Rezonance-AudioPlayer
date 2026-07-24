<div align="center">

# Resonance

### *Feel every frequency*

<br/>

![License](https://img.shields.io/badge/license-GPL--2.0-blue?style=for-the-badge)
![Version](https://img.shields.io/badge/version-0.1.0-green?style=for-the-badge)
![Tauri](https://img.shields.io/badge/Tauri-2.0-orange?style=for-the-badge&logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-2021-000000?style=for-the-badge&logo=rust&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)

A modern, production-ready desktop media player built with **Tauri 2**, **React 19**, and **Rust**.
Native performance. Beautiful UI. Powerful integrations.

<br/>

![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey?style=for-the-badge)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Integrations](#integrations)
- [Getting Started](#getting-started)
- [Development](#development)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Internationalization](#internationalization)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Resonance is a cross-platform desktop music player designed for power users and music lovers who want a fast, beautiful, and extensible experience. It combines the raw performance of Rust with the flexibility of React, connected through Tauri's secure IPC layer.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         RESONANCE                                   │
│                                                                     │
│   ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│   │   React UI   │◄──►│  Tauri IPC   │◄──►│   Rust Backend       │  │
│   │              │    │              │    │                      │  │
│   │  • Zustand   │    │  • invoke()  │    │  • libmpv2 engine    │  │
│   │  • Router    │    │  • events    │    │  • SQLite database   │  │
│   │  • i18next   │    │              │    │  • Metadata parser   │  │
│   │  • Framer    │    │              │    │  • 19 integrations   │  │
│   └──────────────┘    └──────────────┘    └──────────────────────┘  │
│                                                                     │
│   Built for: macOS · Linux · Windows                                │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Screenshots

> _Screenshots coming soon. Build and run to see the UI in action._

---

## Architecture

Resonance follows a clean **three-layer architecture** that separates concerns and maximizes performance:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                                │
│                                                                             │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌──────────┐ │
│  │  Sidebar   │  │ Content   │  │  Now      │  │  Track    │  │  Modals  │ │
│  │            │  │  Area     │  │  Playing  │  │  Detail   │  │          │ │
│  │  • Nav     │  │           │  │  Bar      │  │  Panel    │  │  • Scan  │ │
│  │  • Search  │  │  • Home   │  │           │  │           │  │  • Info  │ │
│  │  • Lists   │  │  • Library│  │  • Play   │  │  • Tags   │  │  • New   │ │
│  │           │  │  • Playlist│  │  • Seek   │  │  • Lyrics │  │    List  │ │
│  │           │  │  • Settings│  │  • Volume │  │  • Stats  │  │  • Del   │ │
│  └───────────┘  └───────────┘  └───────────┘  └───────────┘  └──────────┘ │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                    STATE MANAGEMENT (Zustand)                        │   │
│  │   player-store  │  library-store  │  playlist-store  │  ui-store   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────────────────┤
│                            Tauri IPC Bridge                                 │
│          invoke("command_name", { args })  ◄──►  #[tauri::command]         │
├─────────────────────────────────────────────────────────────────────────────┤
│                           CORE ENGINE LAYER                                 │
│                                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ Player   │ │ Database │ │ Library  │ │ Search   │ │    Settings      │ │
│  │ Engine   │ │ (SQLite) │ │ Scanner  │ │ Engine   │ │    Manager       │ │
│  │          │ │          │ │          │ │          │ │                  │ │
│  │ • mpv    │ │ • WAL    │ │ • walk   │ │ • fuzzy  │ │ • JSON file      │ │
│  │ • queue  │ │ • index  │ │ • notify │ │ • filter │ │ • hot reload     │ │
│  │ • events │ │ • query  │ │ • lofty  │ │ • sort   │ │ • categories     │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │
│                                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                     INTEGRATIONS LAYER                               │   │
│  │  Last.fm · Discord · Spotify · MusicBrainz · Genius · ListenBrainz  │   │
│  │  Plex · Jellyfin · Emby · Navidrome · WebDAV · SMB · FTP · DLNA    │   │
│  │  Dropbox · OneDrive · Google Drive · Telegram · SubDL · OpenSubs   │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Frontend

| Technology | Purpose |
|:-----------|:--------|
| **React 19** | UI framework with concurrent features |
| **TypeScript 5.7** | Type-safe development |
| **TanStack Router** | File-based routing with type safety |
| **Zustand 5** | Lightweight state management |
| **Tailwind CSS 4** | Utility-first styling |
| **Framer Motion** | Smooth animations and transitions |
| **i18next** | Internationalization (EN, HI, JA) |
| **Lucide React** | Beautiful, consistent icons |

### Backend (Rust)

| Crate | Purpose |
|:------|:--------|
| **Tauri 2** | Desktop app framework with IPC |
| **libmpv2** | High-quality audio playback engine |
| **rusqlite** | SQLite database with WAL mode |
| **lofty** | Audio metadata extraction |
| **symphonia** | Audio analysis and decoding |
| **tokio** | Async runtime |
| **notify** | Filesystem watcher for auto-scan |
| **reqwest** | HTTP client for integrations |
| **fuzzy-matcher** | Fuzzy search algorithm |

---

## Features

### Playback

-   **Gapless playback** — Seamless track transitions
-   **Crossfade** — Configurable crossfade between tracks
-   **ReplayGain** — Track/album gain normalization
-   **Equalizer** — Built-in EQ with presets
-   **Volume normalization** — LUFS-based loudness normalization
-   **Queue management** — Add, remove, reorder tracks in queue
-   **Shuffle & Repeat** — Off, Repeat All, Repeat One modes

### Library

-   **Smart scanning** — Recursive directory scanning with metadata extraction
-   **File watching** — Automatic library updates when files change
-   **Fuzzy search** — Instant, typo-tolerant search across your library
-   **Multiple views** — Tracks, Albums, Artists, Genres, Favorites
-   **Tags & ratings** — Custom tags and 5-star rating system
-   **Play history** — Recently played, most played tracking
-   **Bookmarks** — Save positions within long tracks or podcasts

### Playlists

-   **Manual playlists** — Create and manage custom playlists
-   **Smart playlists** — Rule-based auto-updating playlists
-   **Drag & reorder** — Reorder tracks within playlists

### Podcasts

-   **RSS subscriptions** — Subscribe to podcast feeds
-   **Auto-download** — Automatically download new episodes
-   **Episode tracking** — Resume from where you left off

### Lyrics

-   **Synced lyrics** — Timestamped lyrics display
-   **Multiple sources** — Fetch lyrics from various providers

### UI/UX

-   **Dark/Light themes** — System-aware theme switching
-   **Customizable** — Accent colors, font sizes, density options
-   **Blur effects** — Album art blur background
-   **Animations** — Smooth transitions with Framer Motion
-   **Global shortcuts** — System-wide media key support
-   **System tray** — Minimize to tray, close to tray
-   **Window state** — Remembers window size and position

### Internationalization

-   **English** (en)
-   **Hindi** (hi)
-   **Japanese** (ja)

---

## Integrations

Resonance connects with 19+ services and platforms:

```
┌─────────────────────────────────────────────────────────────────┐
│                      INTEGRATIONS MAP                           │
├─────────────────────────┬───────────────────────────────────────┤
│   SCROBBLING & STATS    │   MEDIA SERVERS & REMOTE              │
│                         │                                       │
│   ● Last.fm             │   ● Plex                              │
│   ● ListenBrainz        │   ● Jellyfin                          │
│   ● Discord (Rich)      │   ● Emby                              │
│                         │   ● Navidrome                         │
├─────────────────────────┼───────────────────────────────────────┤
│   METADATA & DISCOVERY  │   CLOUD STORAGE                       │
│                         │                                       │
│   ● MusicBrainz         │   ● Dropbox                           │
│   ● Spotify             │   ● OneDrive                          │
│   ● Genius              │   ● Google Drive                      │
│                         │                                       │
├─────────────────────────┼───────────────────────────────────────┤
│   FILE PROTOCOLS        │   SUBTITLES & LYRICS                  │
│                         │                                       │
│   ● SMB / Network Share │   ● OpenSubtitles                     │
│   ● FTP                 │   ● SubDL                             │
│   ● WebDAV              │                                       │
│                         │                                       │
├─────────────────────────┼───────────────────────────────────────┤
│   STREAMING             │   OTHER                               │
│                         │                                       │
│   ● Telegram            │   ● Auto-updater                      │
│                         │                                       │
└─────────────────────────┴───────────────────────────────────────┘
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **Rust** (latest stable, via [rustup](https://rustup.rs/))
- **Tauri CLI** 2.x
- **libmpv** (for audio playback)
  - macOS: `brew install mpv`
  - Ubuntu: `sudo apt install libmpv-dev`
  - Windows: bundled via MSYS2

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/resonance.git
cd resonance

# Install frontend dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

```env
# Last.fm (for scrobbling)
LASTFM_API_KEY=your_key_here
LASTFM_API_SECRET=your_secret_here

# ListenBrainz
LISTENBRAINZ_TOKEN=your_token_here

# OpenSubtitles (for auto subtitle download)
OPENSUBTITLES_API_KEY=your_key_here
```

---

## Development

### Available Scripts

| Command | Description |
|:--------|:------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build frontend |
| `npm run tauri dev` | Run Tauri in dev mode |
| `npm run tauri build` | Build desktop app |
| `npm run lint` | Lint source files |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check formatting |
| `npm run typecheck` | TypeScript type checking |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Run end-to-end tests |

### Code Quality

```bash
# Full quality check (run before committing)
npm run typecheck && npm run lint && npm run format:check && npm run test
```

---

## Project Structure

```
resonance/
├── src-tauri/                   # Rust backend
│   ├── src/
│   │   ├── main.rs              # Entry point
│   │   ├── lib.rs               # Tauri builder & plugin setup
│   │   ├── commands/            # Tauri IPC command handlers
│   │   │   └── mod.rs           # All command definitions
│   │   ├── engine/              # Core business logic
│   │   │   ├── player/          # Audio playback (libmpv2)
│   │   │   ├── database/        # SQLite operations
│   │   │   ├── library/         # File scanning & metadata
│   │   │   ├── search/          # Fuzzy search engine
│   │   │   ├── playlist/        # Playlist management
│   │   │   ├── settings/        # Settings persistence
│   │   │   ├── cache/           # Cache management
│   │   │   ├── network/         # Network utilities
│   │   │   ├── media/           # Media analysis
│   │   │   ├── plugin/          # Plugin system
│   │   │   ├── ui/              # UI helper functions
│   │   │   └── logging.rs       # Tracing setup
│   │   ├── integrations/        # Third-party service clients
│   │   │   ├── lastfm/
│   │   │   ├── listenbrainz/
│   │   │   ├── discord/
│   │   │   ├── spotify/
│   │   │   ├── musicbrainz/
│   │   │   ├── genius/
│   │   │   ├── plex/
│   │   │   ├── jellyfin/
│   │   │   ├── emby/
│   │   │   ├── navidrome/
│   │   │   ├── webdav/
│   │   │   ├── smb/
│   │   │   ├── ftp/
│   │   │   ├── dropbox/
│   │   │   ├── onedrive/
│   │   │   ├── google/
│   │   │   ├── telegram/
│   │   │   ├── subdl/
│   │   │   └── opensubtitles/
│   │   ├── state.rs             # Shared application state
│   │   ├── error.rs             # Error types
│   │   ├── updater/             # Auto-update logic
│   │   └── watcher/             # Filesystem watcher
│   ├── migrations/              # SQL migrations
│   │   └── 001_initial.sql
│   ├── tauri.conf.json          # Tauri configuration
│   └── Cargo.toml               # Rust dependencies
│
├── src/                         # React frontend
│   ├── App.tsx                  # Root component
│   ├── main.tsx                 # Entry point
│   ├── index.css                # Global styles
│   ├── routes/                  # TanStack Router pages
│   │   ├── __root.tsx           # Root layout
│   │   ├── index.tsx            # Home page
│   │   ├── library.tsx          # Library view
│   │   ├── library.$view.tsx    # Library sub-views
│   │   ├── playlists.tsx        # Playlists page
│   │   ├── playlists.$id.tsx    # Single playlist view
│   │   └── settings.tsx         # Settings page
│   ├── components/
│   │   ├── atom/                # Smallest UI primitives
│   │   │   ├── Button.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Dialog.tsx
│   │   │   ├── Progress.tsx
│   │   │   ├── Separator.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   └── Tooltip.tsx
│   │   ├── molecule/            # Composed UI elements
│   │   │   ├── ContextMenu.tsx
│   │   │   ├── TrackRow.tsx
│   │   │   ├── TrackInfoModal.tsx
│   │   │   ├── ScanFolderModal.tsx
│   │   │   ├── CreatePlaylistModal.tsx
│   │   │   └── ConfirmDeleteModal.tsx
│   │   ├── organism/            # Complex UI sections
│   │   │   ├── Sidebar.tsx
│   │   │   ├── ContentArea.tsx
│   │   │   ├── NowPlayingBar.tsx
│   │   │   └── TrackDetailPanel.tsx
│   │   └── template/            # Page-level layouts
│   │       └── MainLayout.tsx
│   ├── stores/                  # Zustand state stores
│   │   ├── player-store.ts
│   │   ├── library-store.ts
│   │   ├── playlist-store.ts
│   │   ├── ui-store.ts
│   │   └── settings-store.ts
│   ├── lib/                     # Utilities
│   │   ├── api.ts               # Tauri IPC wrappers
│   │   ├── utils.ts             # Helper functions
│   │   └── i18n.ts              # i18next configuration
│   ├── types/
│   │   └── index.ts             # TypeScript interfaces
│   └── locales/                 # Translation files
│       ├── en.json
│       ├── hi.json
│       └── ja.json
│
├── e2e/                         # End-to-end tests
├── tests/                       # Unit tests
├── scripts/                     # Build/utility scripts
├── assets/                      # Static assets
├── package.json
├── vite.config.ts
├── tsconfig.json
├── eslint.config.js
├── .prettierrc
├── .env.example
├── LICENSE                      # GPL-2.0
└── README.md
```

---

## Database Schema

Resonance uses **SQLite** with **WAL mode** for fast reads and concurrent access:

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│     tracks       │     │    libraries     │     │    playlists     │
├──────────────────┤     ├──────────────────┤     ├──────────────────┤
│ id          (PK) │     │ id          (PK) │     │ id          (PK) │
│ file_path   (UQ) │     │ name        (NN) │     │ name        (NN) │
│ file_name       │     │ path        (UQ) │     │ description      │
│ file_size       │     │ type        (NN) │     │ cover_art_path   │
│ duration_ms     │     │ enabled        │     │ smart         (NN)│
│ format          │     │ last_scan       │     │ sort_order       │
│ title           │     │ track_count  (NN)│     │ date_created  (NN)│
│ artist          │     │ date_created(NN) │     │ date_modified (NN)│
│ album           │     └──────────────────┘     └──────────────────┘
│ album_artist    │            │                         │
│ track_number    │            │ 1:N                     │ 1:N
│ disc_number     │            ▼                         ▼
│ year            │     ┌──────────────────┐     ┌──────────────────┐
│ genre           │     │   scan_state     │     │ playlist_tracks  │
│ composer        │     ├──────────────────┤     ├──────────────────┤
│ comment         │     │ id          (PK) │     │ id          (PK) │
│ bitrate         │     │ library_id  (FK) │     │ playlist_id (FK) │
│ sample_rate     │     │ last_path       │     │ track_id    (FK) │
│ channels        │     │ files_scanned(NN)│     │ position     (NN)│
│ album_art_path  │     │ errors       (NN)│     │ date_added    (NN)│
│ fingerprint     │     │ started_at   (NN)│     └──────────────────┘
│ play_count   (NN)│     │ completed_at     │
│ skip_count   (NN)│     │ status       (NN)│     ┌──────────────────┐
│ last_played     │     └──────────────────┘     │     lyrics       │
│ date_added   (NN)│                              ├──────────────────┤
│ date_modified(NN)│     ┌──────────────────┐     │ id          (PK) │
│ favorite     (NN)│     │     tags         │     │ track_id    (FK) │
│ rating          │     ├──────────────────┤     │ synced      (NN) │
│ library_id  (FK)│     │ id          (PK) │     │ source          │
└──────────────────┘     │ name        (UQ) │     │ content      (NN)│
         │               │ color            │     └──────────────────┘
         │               └──────────────────┘
         │  N:M                │               ┌──────────────────┐
         ▼                     ▼               │    bookmarks     │
┌──────────────────┐     ┌──────────────────┐ ├──────────────────┤
│   track_tags     │     │     history      │ │ id          (PK) │
├──────────────────┤     ├──────────────────┤ │ track_id    (FK) │
│ track_id    (FK) │     │ id          (PK) │ │ position_ms  (NN)│
│ tag_id      (FK) │     │ track_id    (FK) │ │ label           │
└──────────────────┘     │ played_at    (NN)│ │ date_created (NN)│
                         │ duration_ms      │ └──────────────────┘
                         └──────────────────┘
         │
         │               ┌──────────────────┐     ┌──────────────────┐
         │               │   scrobbles      │     │ equalizer_presets│
         │               ├──────────────────┤     ├──────────────────┤
         │               │ id          (PK) │     │ id          (PK) │
         │               │ track_id    (FK) │     │ name        (UQ) │
         │               │ service      (NN)│     │ bands       (NN) │
         │               │ scrobbled_at(NN) │     │ preamp       (NN)│
         │               │ pending       (NN)│     │ is_default   (NN)│
         │               └──────────────────┘     └──────────────────┘
         │
         │               ┌───────────────────────┐  ┌────────────────┐
         │               │ podcast_subscriptions  │  │  smart_playlists│
         │               ├───────────────────────┤  ├────────────────┤
         │               │ id              (PK)  │  │ playlist_id(FK)│
         │               │ title           (NN)  │  │ rules      (NN)│
         │               │ feed_url        (UQ)  │  │ match_mode (NN)│
         │               │ description          │  │ max_tracks     │
         │               │ author               │  │ sort_by        │
         │               │ cover_art_url        │  │ sort_direction │
         │               │ auto_download   (NN)  │  └────────────────┘
         │               │ max_episodes    (NN)  │
         │               │ last_updated         │
         │               │ date_added      (NN)  │
         │               └───────────────────────┘
         │
         │               ┌───────────────────────┐
         │               │   podcast_episodes    │
         │               ├───────────────────────┤
         │               │ id              (PK)  │
         │               │ subscription_id (FK)  │
         │               │ title           (NN)  │
         │               │ description          │
         │               │ audio_url       (NN)  │
         │               │ duration_ms          │
         │               │ published_at         │
         │               │ played          (NN)  │
         │               │ position_ms     (NN)  │
         │               │ downloaded      (NN)  │
         │               │ file_path            │
         │               └───────────────────────┘
```

---

## Keyboard Shortcuts

### Global Shortcuts (system-wide)

| Action | Default |
|:-------|:--------|
| Play / Pause | `Media Play/Pause` |
| Next Track | `Media Next Track` |
| Previous Track | `Media Previous Track` |
| Volume Up | — |
| Volume Down | — |
| Mute | — |
| Stop | — |

### Application Shortcuts

| Action | Default |
|:-------|:--------|
| Play / Pause | `Space` |
| Next Track | `Cmd/Ctrl + Right` |
| Previous Track | `Cmd/Ctrl + Left` |
| Volume Up | `Cmd/Ctrl + Up` |
| Volume Down | `Cmd/Ctrl + Down` |
| Mute | `Cmd/Ctrl + M` |
| Search | `Cmd/Ctrl + F` |
| Fullscreen | `Cmd/Ctrl + F11` |
| Settings | `Cmd/Ctrl + ,` |
| New Playlist | `Cmd/Ctrl + N` |
| Toggle Sidebar | `Cmd/Ctrl + S` |
| Shuffle | `Cmd/Ctrl + H` |
| Repeat | `Cmd/Ctrl + R` |
| Skip Forward 10s | `Cmd/Ctrl + Shift + Right` |
| Skip Backward 10s | `Cmd/Ctrl + Shift + Left` |
| Favorite | `Cmd/Ctrl + D` |

> All shortcuts are fully customizable in Settings.

---

## Internationalization

Resonance ships with **3 languages** out of the box:

| Language | Code | Status |
|:---------|:-----|:-------|
| English | `en` | Complete |
| Hindi | `hi` | Complete |
| Japanese | `ja` | Complete |

Contributions for additional languages are welcome! Translation files are located in `src/locales/`.

---

## Contributing

We welcome contributions! Here's how to get started:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'feat: add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — New feature
- `fix:` — Bug fix
- `docs:` — Documentation
- `style:` — Code style (no logic change)
- `refactor:` — Code refactoring
- `test:` — Tests
- `chore:` — Build/tooling changes

### Code Quality

Before submitting a PR, ensure:

```bash
npm run typecheck    # No type errors
npm run lint         # No lint errors
npm run format:check # Proper formatting
npm run test         # All tests pass
```

---

## License

Resonance is licensed under the **GNU General Public License v2.0**.

See [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with care using Rust, React, and Tauri.**

*Resonance — Feel every frequency.*

</div>
