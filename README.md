<div align="center">

  <img src="src-tauri/icons/icon.png" alt="Rezonance Logo" width="100" />

# Rezonance

_**Feel every frequency**_

A modern, high-performance desktop media player built with **Tauri 2**, **React 19**, and **Rust**.

  <br/>

[![License](https://img.shields.io/badge/license-GPL--2.0-blue?style=flat-square)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.2.0-green?style=flat-square)](CHANGELOG.md)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-FFC131?style=flat-square&logo=tauri&logoColor=white)](https://tauri.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![Rust](https://img.shields.io/badge/Rust-2021-000000?style=flat-square&logo=rust&logoColor=white)](https://rust-lang.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://typescriptlang.org)

</div>

---

## ✨ Features

- ⚡ **Sub-10ms Startup** — Direct C/FFI bindings to `libmpv2` powered by a native Rust backend.
- 🎨 **Dark Glass UI** — Crafted with React 19, Tailwind CSS 4, and Framer Motion micro-animations.
- 🎵 **High-Fidelity Audio** — 10-band EQ, LUFS volume normalization, gapless playback & crossfade.
- 🔌 **19+ Integrations** — Last.fm, ListenBrainz, Discord RPC, Plex, Jellyfin, Spotify, and Cloud Storage.
- 📁 **17+ Formats Supported** — MP3, FLAC, WAV, AAC, OGG, OPUS, ALAC, DSD, and more.
- 🔒 **Offline-First** — Local SQLite with WAL mode & FTS5 full-text library search.

---

## 🛠️ Tech Stack

| Layer            | Technologies                                                                              |
| :--------------- | :---------------------------------------------------------------------------------------- |
| **Frontend**     | React 19 · TypeScript 5.7 · TanStack Router · Zustand 5 · Tailwind CSS 4 · Framer Motion  |
| **Backend**      | Rust 2021 · Tauri 2 · libmpv2 · SQLite (`rusqlite`) · Lofty metadata · Tokio              |
| **Integrations** | Last.fm · ListenBrainz · Discord · Spotify · MusicBrainz · Plex · Jellyfin · WebDAV · SMB |

---

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js** 18+
- **Rust** (latest stable via [rustup](https://rustup.rs/))
- **libmpv** (`brew install mpv` on macOS | `sudo apt install libmpv-dev` on Ubuntu/Debian)

### 2. Launch Development Build

```bash
# Clone repository
git clone https://github.com/RandomKid24/Rezonance-AudioPlayer.git
cd Rezonance-AudioPlayer

# Install dependencies
npm install

# Launch desktop app
npm run tauri dev
```

---

## 📖 Deep Dive & Technical Reference

<details>
<summary><b>🏗️ Architecture Overview</b></summary>

<br/>

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                                │
│  Sidebar  │  Content Area  │  Now Playing Bar  │  Track Detail  │  Modals   │
│  ───────────┴────────────────┴───────────────────┴────────────────┴─────────  │
│                    State Management (Zustand 5)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                         Tauri IPC Bridge                                    │
│             invoke("command")  <───>  #[tauri::command]                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                          CORE ENGINE (Rust)                                 │
│  Player Engine  │  Database (SQLite)  │  Library Scanner  │  Search Engine  │
│  • libmpv2 FFI  │  • WAL + FTS5       │  • WalkDir        │  • Fuzzy Match  │
├─────────────────────────────────────────────────────────────────────────────┤
│                         INTEGRATIONS LAYER                                  │
│  Last.fm · Discord · Spotify · MusicBrainz · Genius · Plex · Cloud Storage  │
└─────────────────────────────────────────────────────────────────────────────┘
```

</details>

<details>
<summary><b>📁 Project Structure</b></summary>

<br/>

```
.
├── src/                             # React 19 Frontend
│   ├── routes/                      # TanStack Router pages (Home, Library, Settings)
│   ├── components/                  # UI Atomic components (Atoms, Molecules, Organisms)
│   ├── stores/                      # Zustand state stores
│   └── lib/api.ts                   # Tauri IPC bindings
├── src-tauri/                       # Rust Desktop Backend
│   ├── src/
│   │   ├── commands/                # Tauri IPC handlers
│   │   ├── engine/                  # Audio engine, SQLite database, library scanner
│   │   └── integrations/            # Third-party integrations (Last.fm, Discord, Plex, etc.)
│   └── Cargo.toml
├── CHANGELOG.md                     # Version history
├── ISSUES.md                        # Technical issue tracking
└── README.md
```

</details>

<details>
<summary><b>⌨️ Keyboard Shortcuts</b></summary>

<br/>

| Action                    | macOS                  | Windows / Linux         |
| :------------------------ | :--------------------- | :---------------------- |
| **Play / Pause**          | `Space`                | `Space`                 |
| **Next / Previous Track** | `Cmd + Right` / `Left` | `Ctrl + Right` / `Left` |
| **Volume Up / Down**      | `Cmd + Up` / `Down`    | `Ctrl + Up` / `Down`    |
| **Mute**                  | `Cmd + M`              | `Ctrl + M`              |
| **Search**                | `Cmd + F`              | `Ctrl + F`              |
| **Settings**              | `Cmd + ,`              | `Ctrl + ,`              |
| **Toggle Sidebar**        | `Cmd + S`              | `Ctrl + S`              |
| **Shuffle / Repeat**      | `Cmd + H` / `Cmd + R`  | `Ctrl + H` / `Ctrl + R` |

</details>

<details>
<summary><b>🛠️ CLI Development Commands</b></summary>

<br/>

| Command                             | Description                      |
| :---------------------------------- | :------------------------------- |
| `npm run dev`                       | Start Vite frontend dev server   |
| `npm run tauri dev`                 | Launch Tauri app with hot-reload |
| `npm run tauri build`               | Bundle production desktop app    |
| `npm run lint` / `npm run lint:fix` | Check or auto-fix ESLint issues  |
| `npm run typecheck`                 | Run TypeScript type checking     |
| `npm run test`                      | Run unit tests with Vitest       |
| `npm run test:e2e`                  | Run Playwright end-to-end tests  |

</details>

<details>
<summary><b>🍏 Troubleshooting & macOS Gatekeeper Fix</b></summary>

<br/>

If opening `Rezonance.app` on macOS triggers:

> _"Rezonance" is damaged and can't be opened. You should move it to the Trash._

This is caused by macOS **Gatekeeper** flagging unsigned binaries downloaded from the internet. Fix it by removing the quarantine flag in Terminal:

```bash
sudo xattr -rd com.apple.quarantine /Applications/Rezonance.app
```

Or perform ad-hoc local signing:

```bash
codesign --force --deep --sign - /Applications/Rezonance.app
```

See [ISSUES.md](ISSUES.md) for full technical details.

</details>

<details>
<summary><b>🗄️ Database & Storage</b></summary>

<br/>

Rezonance uses **SQLite** with **WAL mode** and **FTS5** for high-performance library search and offline indexing.

- **Log Locations**:
  - macOS: `~/Library/Application Support/com.rezonance.app/logs/`
  - Linux: `~/.local/share/com.rezonance.app/logs/`
  - Windows: `%APPDATA%/com.rezonance.app/logs/`

See [ISSUES.md](ISSUES.md) for detailed troubleshooting steps.

</details>

---

## 🤝 Contributing

Contributions are welcome! Please ensure all quality checks pass before submitting a PR:

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test
```

Follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📄 License

Distributed under the **GNU General Public License v2.0**. See [LICENSE](LICENSE) for details.

<div align="center">
  <sub>Built with Rust, React 19, and Tauri.</sub>
</div>
