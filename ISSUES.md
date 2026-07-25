# Issues & Fixes

A technical record of every significant bug, regression, and architectural issue encountered during Rezonance development, along with their root causes and resolutions.

---

## Table of Contents

- [Critical: Audio Playback Completely Broken](#1-critical-audio-playback-completely-broken)
- [mpv User Config Contamination](#2-mpv-user-config-contamination)
- [Audio Output Not Selected on macOS](#3-audio-output-not-selected-on-macos)
- [Volume Applied Before Audio Output Ready](#4-volume-applied-before-audio-output-ready)
- [Volume Set via Wrong mpv API](#5-volume-set-via-wrong-mpv-api)
- [Settings Not Applied at Startup](#6-settings-not-applied-at-startup)
- [mpv Diagnostic Shows Misleading Volume State](#7-mpv-diagnostic-shows-misleading-volume-state)
- [Cross-Platform libmpv Linking](#8-cross-platform-libmpv-linking)
- [Mutex Poisoning in Tauri Commands](#9-mutex-poisoning-in-tauri-commands)
- [IPC Flooding from Volume Slider](#10-ipc-flooding-from-volume-slider)
- [Blank Screen on Route Navigation Errors](#11-blank-screen-on-route-navigation-errors)
- [mpv Null-Pointer Dereference in Event Parsing](#12-mpv-null-pointer-dereference-in-event-parsing)
- [macOS "App is Damaged / Cannot be Opened" Error](#13-macos-app-is-damaged--cannot-be-opened-error)

---

## 1. Critical: Audio Playback Completely Broken

**Severity:** Critical  
**Symptom:** App initializes, UI renders, tracks load — but no sound plays. mpv diagnostic shows `ao=None`, `mute=true`, `vol=0`, `core_idle=true`.

**Root Cause:**  
In mpv >= 0.35, `volume` and `volume-max` are **properties**, not **options**. The original code used `mpv_set_option_string` to set them before `mpv_initialize`. This returns error -9 (`MPV_ERROR_PROPERTY_UNAVAILABLE`), which was silently ignored. Because the options failed, mpv initialized in a broken state where it never opened an audio output device.

**Diagnostic Evidence:**
```
mpv diagnostic: ao=None, mute=true, vol=0, core_idle=true, eof_reached=false
```
The `ao=None` confirmed mpv never opened any audio output. `core_idle=true` meant mpv was not actually decoding audio.

**Fix:**  
In `src-tauri/src/engine/player/mpv.rs`:
1. Moved `volume-max` from `set_option` (pre-init) to `set_prop_string` (post-init).
2. Added `set_prop_string` helper that calls `mpv_set_property_string` instead of `mpv_set_option_string`.
3. Added explicit `ao=coreaudio` on macOS before init, `ao=auto` elsewhere.
4. In `mod.rs` `play_track`: added a 500ms wait loop (10 polls at 50ms) for the audio output to open before setting volume.
5. Changed `set_volume` from `mpv_command(["set_property", "volume", ...])` to `mpv_set_property_string("volume", ...)`.

**Files Changed:**
- `src-tauri/src/engine/player/mpv.rs` — `MpvHandle::new()`, `set_prop_string()`
- `src-tauri/src/engine/player/mod.rs` — `play_track()`, `set_volume()`, `apply_settings()`

**Lesson Learned:**  
mpv's C API has a strict distinction between options (set before `mpv_initialize`) and properties (set after). The error codes are not always propagated when using convenience wrappers. Always check return values from mpv configuration calls.

---

## 2. mpv User Config Contamination

**Severity:** High  
**Symptom:** mpv picks up settings from `~/.config/mpv/mpv.conf` that override the app's audio output selection, volume limits, or video settings.

**Root Cause:**  
mpv loads the user's config file by default. If the user has mpv installed separately (common on Linux and macOS), their `mpv.conf` may set `ao=pulse` or other options that conflict with the app's needs.

**Fix:**  
Added `config=no` as the first option in `MpvHandle::new()`:
```rust
Self::set_option(ctx, "config", "no");
```

**Files Changed:**
- `src-tauri/src/engine/player/mpv.rs` — `MpvHandle::new()`

---

## 3. Audio Output Not Selected on macOS

**Severity:** High  
**Symptom:** On macOS, mpv defaults to `ao=auto` which may select a non-functional or unexpected audio output (e.g., `ao=null` on some configurations).

**Root Cause:**  
No explicit audio output was configured. mpv's `ao=auto` probe order varies by platform and mpv version. On macOS, it should be `coreaudio`, but the auto-probe sometimes fails.

**Fix:**  
Added platform-specific audio output selection:
```rust
#[cfg(target_os = "macos")]
Self::set_option(ctx, "ao", "coreaudio");
#[cfg(not(target_os = "macos"))]
Self::set_option(ctx, "ao", "auto");
```

**Files Changed:**
- `src-tauri/src/engine/player/mpv.rs` — `MpvHandle::new()`

---

## 4. Volume Applied Before Audio Output Ready

**Severity:** High  
**Symptom:** `play_track` sets volume immediately after `loadfile`, but the audio output hasn't opened yet. Volume set to 0 or a non-responsive value.

**Root Cause:**  
mpv's `loadfile` is asynchronous — the file starts loading, but the audio output (`ao`) isn't opened until mpv actually begins decoding. Setting volume before the AO exists has no effect or returns an error.

**Fix:**  
Added a wait loop in `play_track` that polls mpv diagnostic every 50ms, up to 10 times (500ms total), waiting for `ao != None` before setting volume and mute:
```rust
for _ in 0..10 {
    if let Ok(diag) = handle.get_diagnostic() {
        if diag.ao.is_some() && !diag.core_idle {
            break;
        }
    }
    std::thread::sleep(Duration::from_millis(50));
}
```

**Files Changed:**
- `src-tauri/src/engine/player/mod.rs` — `play_track()`

---

## 5. Volume Set via Wrong mpv API

**Severity:** Medium  
**Symptom:** `set_volume` uses `mpv_command(["set_property", "volume", ...])` which is the command API. This works but is slower and doesn't integrate well with mpv's property observation system.

**Root Cause:**  
The original implementation treated volume as a command rather than a property. While `mpv_command` with `set_property` works, `mpv_set_property_string` is the correct and more efficient API.

**Fix:**  
Changed `set_volume` to use `mpv_set_property_string("volume", &vol_str)` directly.

**Files Changed:**
- `src-tauri/src/engine/player/mod.rs` — `set_volume()`

---

## 6. Settings Not Applied at Startup

**Severity:** Medium  
**Symptom:** User sets volume to 70% and enables mute in settings. On app restart, volume resets to 80% (default) and mute is off.

**Root Cause:**  
`apply_settings` in `mod.rs` was not called at startup, or it didn't apply volume/mute. The settings were loaded from JSON but never pushed to mpv.

**Fix:**  
Added volume and mute application in `apply_settings`:
```rust
pub fn apply_settings(&self, settings: &Settings) {
    self.set_volume(settings.playback.volume as f64 / 100.0);
    self.set_mute(settings.playback.mute);
    // ... crossfade, gapless, etc.
}
```
And ensured `apply_settings` is called in `lib.rs` after player engine creation.

**Files Changed:**
- `src-tauri/src/engine/player/mod.rs` — `apply_settings()`
- `src-tauri/src/lib.rs` — Setup closure

---

## 7. mpv Diagnostic Shows Misleading Volume State

**Severity:** Low  
**Symptom:** Diagnostic output shows `volume: 0` when the real issue is that the audio output never opened. This misleads debugging.

**Root Cause:**  
The diagnostic only checked `mpv_get_property("volume")` without also checking `ao`. When `ao=None`, the volume value is meaningless.

**Fix:**  
Added `ao` field to `MpvDiagnostic`. Diagnostic output now distinguishes between "volume unavailable (ao=None)" and "volume is 0 (ao=coreaudio)".

**Files Changed:**
- `src-tauri/src/engine/player/mpv.rs` — `MpvDiagnostic` struct, `get_diagnostic()`

---

## 8. Cross-Platform libmpv Linking

**Severity:** High  
**Symptom:** `cargo build` fails on macOS/Windows/Linux with "cannot find -lmpv" or similar linker errors.

**Root Cause:**  
libmpv is installed differently on each platform:
- **macOS:** Homebrew installs to a non-standard prefix (`$(brew --prefix mpv)`)
- **Windows:** vcpkg or manual installation with architecture-specific paths
- **Linux:** Standard system library paths but version number varies (`.so` vs `.so.2`)

**Fix:**  
`build.rs` implements a three-tier fallback:
1. Try `pkg_config::probe_library("mpv")`
2. If that fails, try platform-specific hardcoded paths:
   - macOS: `$(brew --prefix mpv)/lib`
   - Windows: `MPV_DIR` env var, `C:\mpv\lib`, vcpkg paths (x64-windows, arm64-windows)
   - Linux: `/usr/lib/x86_64-linux-gnu`, `/usr/lib/aarch64-linux-gnu`, `/usr/lib64`, `/usr/lib`
3. Always emit `cargo:rustc-link-lib=mpv`

**Files Changed:**
- `src-tauri/build.rs`

---

## 9. Mutex Poisoning in Tauri Commands

**Severity:** Medium  
**Symptom:** If any command panics while holding the `AppState` mutex, all subsequent commands fail with "mutex poisoned" errors.

**Root Cause:**  
Rust's `Mutex` poisons when a thread panics while holding the lock. Tauri commands run on a thread pool, so a panic in one command cascades to all future commands.

**Fix:**  
All Tauri commands use `unwrap_or_else(|e| e.into_inner())` to recover from poisoned mutexes:
```rust
let state = state.inner.lock().unwrap_or_else(|e| e.into_inner());
```

**Files Changed:**
- `src-tauri/src/commands/mod.rs` — All command functions

---

## 10. IPC Flooding from Volume Slider

**Severity:** Medium  
**Symptom:** Dragging the volume slider sends 100+ IPC invoke calls per second, causing UI lag and backend lock contention.

**Root Cause:**  
Every `onChange` event on the volume slider triggered a `player_set_volume` IPC call without any debouncing.

**Fix:**  
Added debouncing on the frontend (volume slider changes are batched, sending at most one IPC call per 50ms).

**Files Changed:**
- `src/components/organism/NowPlayingBar.tsx` — Volume slider handler

---

## 11. Blank Screen on Route Navigation Errors

**Severity:** Medium  
**Symptom:** Navigating to an invalid route or during lazy-load failures shows a completely blank white screen.

**Root Cause:**  
TanStack Router throws on unmatched routes if no fallback is configured. The error boundary was not catching routing errors.

**Fix:**  
Added route fallbacks and error boundaries in the router configuration. Invalid routes redirect to home.

**Files Changed:**
- `src/routes/__root.tsx`

---

## 12. mpv Null-Pointer Dereference in Event Parsing

**Severity:** High  
**Symptom:** App crashes (segfault) when mpv sends an event with a null data pointer.

**Root Cause:**  
mpv events like `MPV_EVENT_LOG_MESSAGE` can have null `data` pointers in edge cases (e.g., during shutdown). The FFI code was dereferencing without null checks.

**Fix:**  
Added null-pointer guards before dereferencing event data in `wait_event`:
```rust
if event_data.is_null() {
    continue;
}
```

**Files Changed:**
- `src-tauri/src/engine/player/mpv.rs` — `wait_event()`

---

## 13. macOS "App is Damaged / Cannot be Opened" Error

**Severity:** High  
**Symptom:** On macOS (especially Apple Silicon M1/M2/M3/M4 or macOS Ventura/Sonoma/Sequoia), launching the downloaded `.app` or `.dmg` fails with:
- `"Rezonance" is damaged and can't be opened. You should move it to the Trash.`
- `"Rezonance" cannot be opened because the developer cannot be verified.`

**Root Cause:**  
macOS Gatekeeper attaches an extended quarantine attribute (`com.apple.quarantine`) to files downloaded from web browsers. When an app built outside the Mac App Store is distributed without an Apple Developer ID code-signing certificate and notarization, Gatekeeper flags the app as damaged or untrusted.

**Fix for Users:**  
Remove the quarantine attribute using Terminal:
```bash
sudo xattr -rd com.apple.quarantine /Applications/Rezonance.app
```
Or perform ad-hoc code-signing:
```bash
codesign --force --deep --sign - /Applications/Rezonance.app
```

**Fix for Developers (CI/CD):**  
Provide Apple Developer ID credentials in the build environment so Tauri automatically signs and notarizes the binary during release builds.

---

## Summary

| # | Issue | Severity | Category |
|---|-------|----------|----------|
| 1 | Audio playback completely broken | Critical | mpv API misuse |
| 2 | User mpv.conf contamination | High | mpv configuration |
| 3 | Audio output not selected on macOS | High | Platform-specific |
| 4 | Volume applied before AO ready | High | Race condition |
| 5 | Volume set via wrong API | Medium | mpv API misuse |
| 6 | Settings not applied at startup | Medium | Initialization |
| 7 | Misleading diagnostic output | Low | Debugging |
| 8 | Cross-platform libmpv linking | High | Build system |
| 9 | Mutex poisoning | Medium | Thread safety |
| 10 | IPC flooding from volume slider | Medium | Performance |
| 11 | Blank screen on route errors | Medium | Frontend |
| 12 | Null-pointer dereference in FFI | High | Memory safety |
| 13 | macOS App Damaged / Gatekeeper error | High | macOS Security |

### Key Takeaways

1. **mpv's option vs property distinction is critical** — Options are set before `mpv_initialize`, properties after. Mixing them up causes silent failures.
2. **Always check return values from C FFI** — Error -9 (`MPV_ERROR_PROPERTY_UNAVAILABLE`) was swallowed, causing a cascading failure.
3. **Platform-specific audio backends need explicit configuration** — Don't rely on auto-detection.
4. **Audio initialization is asynchronous** — Always wait for the audio output to be ready before sending commands.
5. **Mutex poisoning cascades** — Use `into_inner()` recovery in concurrent applications.
