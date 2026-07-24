<div align="center">

<img src="src-tauri/icons/icon.png" alt="Rezonance Logo" width="120" />

# Rezonance

### *Feel every frequency*

<br/>

[![License](https://img.shields.io/badge/license-GPL--2.0-blue?style=flat-square)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.2.0-green?style=flat-square)](CHANGELOG.md)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-FFC131?style=flat-square&logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Rust](https://img.shields.io/badge/Rust-2021-000000?style=flat-square&logo=rust&logoColor=white)](https://rust-lang.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)

[![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey?style=flat-square)]()
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=flat-square)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](#contributing)

<br/>

A modern, production-ready desktop media player built with **Tauri 2**, **React 19**, and **Rust**.

Native performance. Beautiful UI. Powerful integrations.

</div>

---

## Why Rezonance?

Most desktop music players are either beautiful but slow (Electron-based) or fast but ugly (legacy GTK/Qt). Rezonance combines the best of both worlds:

- **Sub-10ms startup time** — Rust backend with direct FFI to libmpv2, no Electron overhead
- **Beautiful dark glass UI** — React 19 with Tailwind CSS, smooth animations, and a cohesive design system
- **19+ integrations** — Last.fm scrobbling, Discord Rich Presence, Plex/Jellyfin streaming, and more
- **17 audio formats** — MP3, FLAC, WAV, AAC, OGG, OPUS, WMA, M4A, AIFF, ALAC, DSD, and more
- **Offline-first** — Full library management, search, and playback work without internet
- **Cross-platform** — macOS, Linux, and Windows from a single codebase

---

## Highlights

<table>
<tr>
<td width="50%">

### Audio Engine
- Gapless playback with crossfade
- 10-band equalizer with presets
- ReplayGain normalization
- LUFS-based volume normalization
- Queue management with shuffle/repeat

</td>
<td width="50%">

### Library Management
- SQLite with WAL mode + FTS5 search
- Recursive scanning with 17 format support
- Filesystem watcher for live updates
- 5-star rating system
- Play history and bookmarks

</td>
</tr>
<tr>
<td>

### UI/UX
- Dark glass aesthetic design
- Animated sidebar with smooth transitions
- Configurable keyboard shortcuts
- System tray integration
- Now-playing bar (3 styles)

</td>
<td>

### Integrations
- Last.fm, ListenBrainz, Discord
- Spotify, MusicBrainz, Genius
- Plex, Jellyfin, Emby, Navidrome
- Dropbox, OneDrive, Google Drive
- SMB, FTP, WebDAV, Telegram

</td>
</tr>
</table>

---

## Tech Stack

<table>
<tr>
<td width="40%">

**Frontend**
| | |
|---|---|
| React 19 | UI with concurrent features |
| TypeScript 5.7 | Type-safe development |
| TanStack Router | File-based routing |
| Zustand 5 | Lightweight state management |
| Tailwind CSS 4 | Utility-first styling |
| Framer Motion | Smooth animations |
| i18next | EN / HI / JA |
| Lucide React | Icon system |

</td>
<td width="40%">

**Backend (Rust)**
| | |
|---|---|
| Tauri 2 | Desktop framework + IPC |
| libmpv2 | Audio playback engine |
| rusqlite | SQLite with WAL mode |
| lofty | Metadata extraction |
| symphonia | Audio analysis |
| tokio | Async runtime |
| notify | Filesystem watcher |
| reqwest | HTTP client |

</td>
</tr>
</table>

---

## Architecture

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

## Quick Start

### Prerequisites

- **Node.js** 18+
- **Rust** (latest stable via [rustup](https://rustup.rs/))
- **Tauri CLI** 2.x (`cargo install tauri-cli`)
- **libmpv** (for audio playback)

### Install libmpv

| Platform | Command |
|:---------|:--------|
| macOS | `brew install mpv` |
| Ubuntu/Debian | `sudo apt install libmpv-dev` |
| Fedora | `sudo dnf install mpv-devel` |
| Windows | bundled via MSYS2 (auto-detected) |

### Run

```bash
# Clone
git clone https://github.com/your-username/resonance.git
cd resonance

# Install dependencies
npm install

# Start development
npm run tauri dev

# Build for production
npm run tauri build
```

### Environment Variables (Optional)

```bash
cp .env.example .env
```

```env
LASTFM_API_KEY=your_key_here
LASTFM_API_SECRET=your_secret_here
LISTENBRAINZ_TOKEN=your_token_here
OPENSUBTITLES_API_KEY=your_key_here
```

---

## Development

### Commands

| Command | Description |
|:--------|:------------|
| `npm run dev` | Start Vite dev server only |
| `npm run build` | Build frontend only |
| `npm run tauri dev` | Run full Tauri app in dev mode |
| `npm run tauri build` | Build production desktop app |
| `npm run lint` | Lint with ESLint |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check formatting |
| `npm run typecheck` | TypeScript type checking |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Run end-to-end tests |

### Pre-commit Quality Check

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test
```

---

## Project Structure

```
resonance/
├── src-tauri/                       # Rust backend
│   ├── src/
│   │   ├── main.rs                  # Entry point
│   │   ├── lib.rs                   # Tauri builder & plugin setup
│   │   ├── commands/mod.rs          # ~40 IPC command handlers
│   │   ├── engine/
│   │   │   ├── player/              # Audio engine (libmpv2 FFI)
│   │   │   │   ├── mpv.rs           #   Raw C bindings + event parsing
│   │   │   │   └── mod.rs           #   PlayerEngine + queue + state
│   │   │   ├── database/mod.rs      # SQLite with WAL + FTS5
│   │   │   ├── library/             # Directory scanning + metadata
│   │   │   ├── search/              # Fuzzy search engine
│   │   │   ├── playlist/            # Playlist CRUD
│   │   │   ├── settings/mod.rs      # JSON settings (8 categories)
│   │   │   ├── cache/               # Cache management
│   │   │   ├── network/             # Network utilities
│   │   │   ├── logging.rs           # Tracing setup (daily rotation)
│   │   │   └── ...
│   │   ├── integrations/            # 19 third-party clients
│   │   │   ├── lastfm/ discord/ spotify/ musicbrainz/ genius/
│   │   │   ├── plex/ jellyfin/ emby/ navidrome/
│   │   │   ├── dropbox/ onedrive/ google/
│   │   │   ├── webdav/ smb/ ftp/
│   │   │   ├── telegram/ subdl/ opensubtitles/
│   │   │   └── listenbrainz/
│   │   ├── state.rs                 # Shared AppState (Mutex)
│   │   ├── error.rs                 # Error types
│   │   ├── updater/                 # Auto-update
│   │   └── watcher/                 # Filesystem watcher
│   ├── migrations/001_initial.sql   # Database schema
│   ├── build.rs                     # libmpv linking (cross-platform)
│   ├── tauri.conf.json              # Tauri config
│   └── Cargo.toml
│
├── src/                             # React frontend
│   ├── routes/                      # TanStack Router pages
│   │   ├── __root.tsx               # Root layout + modals
│   │   ├── index.tsx                # Home
│   │   ├── library.tsx              # Library views
│   │   ├── playlists.tsx            # Playlists
│   │   └── settings.tsx             # Settings (8 sections)
│   ├── components/
│   │   ├── atom/                    # Button, Badge, Dialog, etc.
│   │   ├── molecule/                # TrackRow, Modals, ContextMenu
│   │   ├── organism/                # Sidebar, NowPlayingBar, etc.
│   │   └── template/                # MainLayout
│   ├── stores/                      # Zustand state management
│   ├── lib/api.ts                   # Tauri IPC wrappers
│   ├── types/index.ts               # TypeScript interfaces
│   └── locales/                     # en.json, hi.json, ja.json
│
├── CHANGELOG.md                     # Version history
├── ISSUES.md                        # Technical issue log
├── design.md                        # Design specification
├── LICENSE                          # GPL-2.0
└── README.md
```

---

## Keyboard Shortcuts

### Global (System-wide)

| Action | Default |
|:-------|:--------|
| Play / Pause | `Media Play/Pause` |
| Next Track | `Media Next Track` |
| Previous Track | `Media Previous Track` |

### Application

| Action | macOS | Windows / Linux |
|:-------|:------|:----------------|
| Play / Pause | `Space` | `Space` |
| Next Track | `Cmd + Right` | `Ctrl + Right` |
| Previous Track | `Cmd + Left` | `Ctrl + Left` |
| Volume Up | `Cmd + Up` | `Ctrl + Up` |
| Volume Down | `Cmd + Down` | `Ctrl + Down` |
| Mute | `Cmd + M` | `Ctrl + M` |
| Search | `Cmd + F` | `Ctrl + F` |
| Settings | `Cmd + ,` | `Ctrl + ,` |
| New Playlist | `Cmd + N` | `Ctrl + N` |
| Toggle Sidebar | `Cmd + S` | `Ctrl + S` |
| Shuffle | `Cmd + H` | `Ctrl + H` |
| Repeat | `Cmd + R` | `Ctrl + R` |
| Skip Forward 10s | `Cmd + Shift + Right` | `Ctrl + Shift + Right` |
| Skip Backward 10s | `Cmd + Shift + Left` | `Ctrl + Shift + Left` |
| Favorite | `Cmd + D` | `Ctrl + D` |

> All shortcuts are fully customizable in Settings.

---

## Database

Resonance uses **SQLite** with **WAL mode** for concurrent reads and fast writes:

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│     tracks       │     │    libraries     │     │    playlists     │
├──────────────────┤     ├──────────────────┤     ├──────────────────┤
│ id          (PK) │     │ id          (PK) │     │ id          (PK) │
│ file_path   (UQ) │     │ name        (NN) │     │ name        (NN) │
│ title           │     │ path        (UQ) │     │ description      │
│ artist          │     │ type        (NN) │     │ smart         (NN)│
│ album           │     │ track_count  (NN)│     │ date_created  (NN)│
│ genre           │     │ last_scan       │     └──────────────────┘
│ duration_ms     │     └──────────────────┘
│ bitrate         │              │
│ play_count   (NN)│     ┌──────┴──────┐
│ favorite     (NN)│     │             │
│ rating          │     ▼             ▼
│ library_id  (FK)│  scan_state  playlist_tracks
└──────────────────┘
         │
         ├────────── tags ────────── track_tags
         ├────────── history ─────── scrobbles
         ├────────── lyrics ──────── bookmarks
         └────────── equalizer_presets
```

---

## Internationalization

| Language | Code | Status |
|:---------|:-----|:-------|
| English | `en` | Complete |
| Hindi | `hi` | Complete |
| Japanese | `ja` | Complete |

Contributions for additional languages are welcome! Translation files are in `src/locales/`.

---

## Troubleshooting

If you encounter issues, see [ISSUES.md](ISSUES.md) for a detailed log of known issues and their fixes, including:

- Audio playback not working (mpv configuration)
- libmpv linking failures on macOS/Linux/Windows
- Volume slider lag or IPC flooding
- Blank screen on navigation errors

For runtime logs, check:
- **macOS:** `~/Library/Application Support/com.rezonance.app/logs/`
- **Linux:** `~/.local/share/com.rezonance.app/logs/`
- **Windows:** `%APPDATA%/com.rezonance.app/logs/`

---

## Contributing

We welcome contributions! Here's how:

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, etc.)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Before Submitting

```bash
npm run typecheck    # No type errors
npm run lint         # No lint errors
npm run format:check # Proper formatting
npm run test         # All tests pass
```

---

## License

Licensed under the **GNU General Public License v2.0**.

See [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with care using Rust, React, and Tauri.**

*Rezonance — Feel every frequency.*

<br/>

[![Star History Chart](https://api.star-history.com/svg?repos=your-username/resonance&type=Date)](https://star-history.com/#your-username/resonance&Date)

</div>
