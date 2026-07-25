# Changelog

All notable changes to Rezonance are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.3.0] - 2026-07-25

### Added

- **Keyboard Shortcut Engine & Key Badges**:
  - Re-engineered hotkeys matching algorithm (`Cmd+Left/Right` for 10s skip, `Space`, `Cmd+Shift+Left/Right`, `Cmd+M`, `Cmd+F`, `Cmd+,`).
  - Added reusable `KeyBadge` component with dual visual key icons (`⌘`, `⌥`, `⇧`, `⌃`, `␣`, `→`, `←`) and readable text labels.
  - Added input field isolation so hotkeys do not fire while typing in text inputs or textareas.
- **Fast Custom Tooltips & Dynamic Volume Scrubber**:
  - Upgraded tooltips across the application to 100ms response time with integrated shortcut key badges.
  - Implemented real-time 60fps thumb-tracking volume scrubber tooltip badge anchored dynamically above the slider handle.
- **macOS Window Management & System Tray**:
  - Fixed macOS window reopening after `Cmd + W` via Dock icon (`RunEvent::Reopen`) and System Tray click.
  - Added always-on system tray icon featuring crisp unpadded `32x32.png` logo.
  - Added rich text system tray menu with media controls (*Show/Hide Rezonance*, *Play/Pause*, *Next Track*, *Previous Track*, *Quit Rezonance*).
  - Added dynamic tray hover tooltip updating to `"Now Playing: Song Title - Artist"`.
- **Dark Indigo Glassmorphic UI Overhaul**:
  - Overhauled `Select` dropdown popovers and `ContextMenu` to match `design.md` specifications (`bg-[#161622]/95`, `backdrop-blur-2xl`, `border-indigo-500/25`, glowing active states).

---

## [0.2.0] - 2026-07-24

### Fixed

- **Audio playback completely broken (mpv AO never initialized)** — Root cause: `volume` and `volume-max` were set as pre-init options via `mpv_set_option_string`, but in mpv >= 0.35 these are properties requiring `mpv_set_property_string` after `mpv_initialize`. Fixed by moving them to post-init property calls. Error -9 (`MPV_ERROR_PROPERTY_UNAVAILABLE`) was silently swallowed.
- **User mpv.conf overriding app settings** — Added `config=no` to prevent `~/.config/mpv/mpv.conf` from injecting user preferences that conflict with the app's audio output configuration.
- **Audio output not explicitly set on macOS** — Added `ao=coreaudio` on macOS and `ao=auto` on other platforms to ensure mpv selects the correct audio backend.
- **Volume applied before audio output ready** — `play_track` now waits up to 500ms (10 polls at 50ms intervals) for the audio output to open before setting volume/mute.
- **`set_volume` used mpv command instead of property** — Changed `mpv_command` to `mpv_set_property_string` for setting volume, which is the correct API for properties.
- **Settings not applied at startup** — `apply_settings` now applies saved volume and mute state on application launch.
- **Diagnostic "volume unavailable" misleading** — Fixed diagnostic to distinguish between "volume property unavailable" (AO not ready) and "volume is 0".

### Added

- **mpv internal log capture** — Added `MpvEvent::LogMessage` variant and `RawLogMessage` FFI struct. Event loop now processes mpv log messages (errors mapped to `error!`, warnings to `warn!`, info/debug to `trace!`).
- **`set_prop_string` helper** — New helper for setting mpv properties (as opposed to options) on a raw context, used for post-init property configuration.
- **Diagnostic improvements** — mpv diagnostic now distinguishes between volume-unavailable and volume-zero states, and exposes the `ao` (audio output) field.

### Changed

- mpv event loop now routes log messages to the Rust tracing subscriber for easier debugging.
- `play_track` has comprehensive diagnostic logging (`ao=None`, `mute`, `vol`, `core_idle` state capture).

---

## [0.1.0] - 2026-07-24

### Added

#### Audio Engine & Playback
- **Rust FFI bindings to libmpv2** — Direct C API bindings (`extern "C"`) for high-performance audio decoding and output.
- **Async position polling** — Dedicated OS thread polls mpv `time-pos` every 200ms, broadcasts `PositionChanged` events.
- **mpv event loop** — Dedicated OS thread handles `StartFile`, `EndFile`, `PropertyChanged`, and log events.
- **Gapless playback** — Seamless track transitions via mpv's native gapless mode.
- **Crossfade** — Configurable crossfade duration between tracks.
- **ReplayGain** — Track and album gain normalization.
- **10-band equalizer** — Configurable EQ with presets.
- **Volume normalization** — LUFS-based loudness normalization (target -14.0 LUFS).
- **Queue management** — Add, remove, reorder, and clear tracks in the playback queue.
- **Shuffle & Repeat** — Off, Repeat All, Repeat One modes.

#### Library Management
- **SQLite database with WAL mode** — Fast reads and concurrent access for track metadata.
- **FTS5 full-text search** — Typo-tolerant fuzzy search across title, artist, album, genre.
- **Multi-format metadata extraction** — Supports 17 audio formats: MP3, FLAC, WAV, AAC, OGG, OPUS, WMA, M4A, AIFF, ALAC, DSD, APE, MP4, MKV, AVI, MOV, WebM.
- **Recursive directory scanning** — Deep scan with configurable file extension filters.
- **Filesystem watcher** — Auto-detects new/removed files and triggers rescan.
- **Auto-scan** — Periodic library scan at configurable intervals.
- **Upsert on re-scan** — Re-scanning updates existing tracks without duplication.

#### Playlists
- **CRUD operations** — Create, read, delete playlists.
- **Track membership** — Add/remove tracks from playlists.
- **Ordered track lists** — Maintains insertion order with position tracking.

#### Settings & Configuration
- **JSON settings persistence** — 8 settings categories: General, Playback, Audio, Library, UI, Network, Privacy, Shortcuts.
- **serde(default) compatibility** — Missing fields gracefully fall back to defaults for forward compatibility.
- **Portable mode** — Detects `portable`/`.portable` file next to executable for portable installations.
- **Settings hot reload** — UI settings apply immediately; scan/watcher changes warn that restart is required.

#### UI/UX
- **Dark glass aesthetic** — Deep indigo dark theme with translucent surfaces and blur effects.
- **Animated sidebar** — Collapsible sidebar with smooth cubic-bezier transitions.
- **Now Playing Bar** — Full, compact, and hidden playback bar styles.
- **Track detail panel** — Metadata display with album art, tags, and lyrics.
- **6 modal dialogs** — Scan Folder, Track Info, Create Playlist, Confirm Delete, Changelog, Context Menu.
- **Native folder picker** — OS-native directory selection dialog for library scanning.
- **Context menus** — Right-click menus on tracks with Play, Play Next, Favorite, Track Info actions.
- **CSS equalizer animation** — Animated bars on currently playing track row.
- **Configurable keyboard shortcuts** — 25 shortcuts with cross-platform modifier support.
- **System tray integration** — Minimize to tray, close to tray, tray menu with Show/Quit.
- **Window state persistence** — Remembers window size and position across sessions.

#### Internationalization
- **English** (en) — Complete
- **Hindi** (hi) — Complete
- **Japanese** (ja) — Complete

#### Platform Support
- **macOS** — CoreAudio output, Homebrew libmpv linking, LaunchAgent autostart.
- **Linux** — Auto audio output, standard library path detection for libmpv.
- **Windows** — vcpkg/libmpv linking, `windows_subsystem = "windows"` for release builds.

---

## [0.0.9] - 2026-07-20

### Added

- Initial Rust FFI bindings to libmpv2.
- Native audio routing with platform-specific output selection.
- Async position polling with dedicated OS thread.
- SQLite database with WAL mode for concurrent access.
- FTS5 full-text search engine.
- Audio metadata extraction via lofty crate.
- Playlist persistence with ordered track lists.
- Basic Tauri IPC command bridge (~40 commands).

---

## [0.0.1] - 2026-07-15

### Added

- Tauri v2 + Vite + React foundation.
- TanStack Router for file-based routing.
- Zustand state management (player, library, playlist, UI, settings stores).
- i18next internationalization (English, Japanese, Hindi).
- Now-playing bar with playback controls.
- Global shortcut system for media keys.
- Basic project structure and build tooling.
