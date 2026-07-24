export interface Track {
  id: number | null;
  file_path: string;
  file_name: string;
  file_size: number;
  duration_ms: number;
  format: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  album_artist: string | null;
  track_number: number | null;
  disc_number: number | null;
  year: number | null;
  genre: string | null;
  composer: string | null;
  comment: string | null;
  bitrate: number | null;
  sample_rate: number | null;
  channels: number | null;
  album_art_path: string | null;
  fingerprint: string | null;
  play_count: number;
  skip_count: number;
  last_played: string | null;
  date_added: string;
  date_modified: string;
  favorite: boolean;
  rating: number | null;
  library_id: number | null;
}

export interface Playlist {
  id: number;
  name: string;
  description: string | null;
  cover_art_path: string | null;
  smart: boolean;
  sort_order: string | null;
  date_created: string;
  date_modified: string;
  track_count: number;
}

export interface Library {
  id: number;
  name: string;
  path: string;
  lib_type: string;
  enabled: boolean;
  last_scan: string | null;
  track_count: number;
  date_created: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string | null;
}

export interface Lyrics {
  id: number;
  track_id: number;
  synced: boolean;
  source: string | null;
  content: string;
}

export interface Bookmark {
  id: number;
  track_id: number;
  position_ms: number;
  label: string | null;
  date_created: string;
}

export interface EqualizerPreset {
  id: number;
  name: string;
  bands: string;
  preamp: number;
  is_default: boolean;
}

export interface PlayerStateResponse {
  state: string;
  volume: number;
  muted: boolean;
  position_ms: number;
  duration_ms: number;
  current_track: Track | null;
  queue_length: number;
  queue_index: number;
  shuffle: boolean;
  repeat: string;
}

export interface GeneralSettings {
  language: string;
  start_on_login: boolean;
  minimize_to_tray: boolean;
  close_to_tray: boolean;
  check_updates: boolean;
  portable_mode: boolean;
}

export interface PlaybackSettings {
  volume: number;
  mute: boolean;
  crossfade_enabled: boolean;
  crossfade_duration: number;
  gapless_playback: boolean;
  replay_gain_enabled: boolean;
  replay_gain_mode: string;
  replay_gain_preamp: number;
  output_device: string | null;
  audio_device: string | null;
  start_playback_on_startup: boolean;
  last_playback_position: string | null;
}

export interface LibrarySettings {
  scan_paths: string[];
  auto_scan: boolean;
  scan_interval_minutes: number;
  file_extensions: string[];
  exclude_patterns: string[];
  cover_art_filenames: string[];
  watch_for_changes: boolean;
}

export interface AudioSettings {
  output_format: string;
  sample_rate: number;
  bit_depth: number;
  channels: string;
  enable_eq: boolean;
  eq_preset: string | null;
  eq_bands: number[];
  eq_preamp: number;
  enable_reverb: boolean;
  reverb_room_size: number;
  reverb_damping: number;
  enable_compressor: boolean;
  volume_normalize: boolean;
  normalization_target: number;
  loudness_target: number;
}

export interface NetworkSettings {
  proxy_enabled: boolean;
  proxy_url: string | null;
  proxy_username: string | null;
  proxy_password_id: string | null;
  smb_username: string | null;
  smb_password_id: string | null;
  smb_domain: string | null;
  ftp_username: string | null;
  ftp_password_id: string | null;
  webdav_username: string | null;
  webdav_password_id: string | null;
  plex_url: string | null;
  plex_token_id: string | null;
  jellyfin_url: string | null;
  jellyfin_token_id: string | null;
  emby_url: string | null;
  emby_token_id: string | null;
  navidrome_url: string | null;
  navidrome_username: string | null;
  navidrome_password_id: string | null;
  dlna_enabled: boolean;
  stream_buffer_size: number;
}

export interface UISettings {
  theme: string;
  accent_color: string;
  font_size: number;
  ui_density: string;
  show_album_art: boolean;
  show_status_bar: boolean;
  show_sidebar: boolean;
  sidebar_width: number;
  library_view: string;
  sort_by: string;
  sort_direction: string;
  now_playing_bar_style: string;
  blur_album_art: boolean;
  animations_enabled: boolean;
  window_opacity: number;
}

export interface PrivacySettings {
  lastfm_scrobble: boolean;
  lastfm_session_id: string | null;
  listenbrainz_token: string | null;
  discord_presence: boolean;
  google_analytics: boolean;
  crash_reporting: boolean;
  usage_statistics: boolean;
}

export interface ShortcutSettings {
  global_play_pause: string | null;
  global_next: string | null;
  global_previous: string | null;
  global_volume_up: string | null;
  global_volume_down: string | null;
  global_mute: string | null;
  global_stop: string | null;
  app_play_pause: string | null;
  app_next: string | null;
  app_previous: string | null;
  app_volume_up: string | null;
  app_volume_down: string | null;
  app_mute: string | null;
  app_search: string | null;
  app_fullscreen: string | null;
  app_mini_player: string | null;
  app_settings: string | null;
  app_new_playlist: string | null;
  app_toggle_sidebar: string | null;
  app_shuffle: string | null;
  app_repeat: string | null;
  app_skip_forward: string | null;
  app_skip_backward: string | null;
  app_favorite: string | null;
}

export interface Settings {
  general: GeneralSettings;
  playback: PlaybackSettings;
  library: LibrarySettings;
  audio: AudioSettings;
  network: NetworkSettings;
  ui: UISettings;
  privacy: PrivacySettings;
  shortcuts: ShortcutSettings;
}

export type RepeatMode = "off" | "one" | "all";

export type LibraryView = "tracks" | "albums" | "artists" | "genres" | "favorites" | "recently-played" | "most-played";

export type NowPlayingBarStyle = "full" | "compact" | "hidden";

export interface ContextMenuItem {
  label?: string;
  action?: () => void;
  icon?: string;
  divider?: boolean;
  disabled?: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}
