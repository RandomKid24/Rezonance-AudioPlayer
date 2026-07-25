import { create } from "zustand";
import type { Settings } from "@/types";
import * as api from "@/lib/api";

const defaultSettings: Settings = {
  general: {
    language: "en",
    start_on_login: false,
    minimize_to_tray: true,
    close_to_tray: false,
    check_updates: true,
    portable_mode: false,
  },
  playback: {
    volume: 0.8,
    mute: false,
    crossfade_enabled: false,
    crossfade_duration: 5.0,
    gapless_playback: true,
    replay_gain_enabled: false,
    replay_gain_mode: "track",
    replay_gain_preamp: 0.0,
    output_device: null,
    audio_device: null,
    start_playback_on_startup: false,
    last_playback_position: null,
  },
  library: {
    scan_paths: [],
    auto_scan: true,
    scan_interval_minutes: 30,
    file_extensions: [
      "mp3",
      "flac",
      "wav",
      "aac",
      "ogg",
      "opus",
      "wma",
      "m4a",
      "aiff",
      "alac",
      "dsd",
      "ape",
      "mp4",
      "mkv",
      "avi",
      "mov",
      "webm",
    ],
    exclude_patterns: [".*", "Thumbs.db", ".DS_Store", "desktop.ini", "IconCache.db", ".directory"],
    cover_art_filenames: ["cover", "folder", "album", "front"],
    watch_for_changes: true,
  },
  audio: {
    output_format: "automatic",
    sample_rate: 48000,
    bit_depth: 16,
    channels: "stereo",
    enable_eq: false,
    eq_preset: null,
    eq_bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    eq_preamp: 0.0,
    enable_reverb: false,
    reverb_room_size: 0.5,
    reverb_damping: 0.5,
    enable_compressor: false,
    volume_normalize: false,
    normalization_target: -14.0,
    loudness_target: -14.0,
  },
  network: {
    proxy_enabled: false,
    proxy_url: null,
    proxy_username: null,
    proxy_password_id: null,
    smb_username: null,
    smb_password_id: null,
    smb_domain: null,
    ftp_username: null,
    ftp_password_id: null,
    webdav_username: null,
    webdav_password_id: null,
    plex_url: null,
    plex_token_id: null,
    jellyfin_url: null,
    jellyfin_token_id: null,
    emby_url: null,
    emby_token_id: null,
    navidrome_url: null,
    navidrome_username: null,
    navidrome_password_id: null,
    dlna_enabled: false,
    stream_buffer_size: 64,
  },
  ui: {
    theme: "dark",
    accent_color: "#6366f1",
    font_size: 14,
    ui_density: "normal",
    show_album_art: true,
    show_status_bar: true,
    show_sidebar: true,
    sidebar_width: 240,
    library_view: "detailed_list",
    sort_by: "title",
    sort_direction: "asc",
    now_playing_bar_style: "full",
    blur_album_art: true,
    animations_enabled: true,
    window_opacity: 1.0,
  },
  privacy: {
    lastfm_scrobble: false,
    lastfm_session_id: null,
    listenbrainz_token: null,
    google_analytics: false,
    crash_reporting: true,
    usage_statistics: false,
  },
  shortcuts: {
    global_play_pause: "CmdOrCtrl+Shift+Space",
    global_next: "CmdOrCtrl+Shift+Right",
    global_previous: "CmdOrCtrl+Shift+Left",
    global_volume_up: null,
    global_volume_down: null,
    global_mute: null,
    global_stop: null,
    app_play_pause: "Space",
    app_next: "CmdOrCtrl+Shift+Right",
    app_previous: "CmdOrCtrl+Shift+Left",
    app_skip_forward: "CmdOrCtrl+Right",
    app_skip_backward: "CmdOrCtrl+Left",
    app_volume_up: "CmdOrCtrl+Up",
    app_volume_down: "CmdOrCtrl+Down",
    app_mute: "CmdOrCtrl+M",
    app_search: "CmdOrCtrl+F",
    app_fullscreen: "F11",
    app_mini_player: "CmdOrCtrl+Shift+M",
    app_settings: "CmdOrCtrl+,",
    app_new_playlist: "CmdOrCtrl+N",
    app_toggle_sidebar: "CmdOrCtrl+B",
    app_shuffle: "S",
    app_repeat: "R",
    app_favorite: "CmdOrCtrl+L",
  },
};

interface SettingsState {
  settings: Settings;
  loading: boolean;
  error: string | null;
  loadSettings: () => Promise<void>;
  updateSettings: (settings: Settings) => Promise<void>;
  resetSettings: () => Promise<void>;
  setPartial: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: defaultSettings,
  loading: false,
  error: null,

  loadSettings: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await api.settingsGet();
      set({ settings, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  updateSettings: async (settings) => {
    set({ loading: true, error: null });
    try {
      await api.settingsUpdate(settings);
      set({ settings, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  resetSettings: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await api.settingsReset();
      set({ settings, loading: false });
    } catch (err) {
      set({ settings: defaultSettings, loading: false, error: String(err) });
    }
  },

  setPartial: (key, value) => {
    set((state) => ({
      settings: {
        ...state.settings,
        [key]: value,
      },
    }));
  },
}));
