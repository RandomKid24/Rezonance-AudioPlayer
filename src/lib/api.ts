import { invoke } from "@tauri-apps/api/core";
import type { Track, Playlist, Settings, PlayerStateResponse } from "@/types";

export async function libraryScan(path: string): Promise<number> {
  return invoke<number>("library_scan", { path });
}

export async function libraryGetAllTracks(): Promise<Track[]> {
  return invoke<Track[]>("library_get_all_tracks");
}

export async function librarySearch(query: string): Promise<Track[]> {
  return invoke<Track[]>("library_search", { query });
}

export async function libraryGetTrack(id: number): Promise<Track | null> {
  return invoke<Track | null>("library_get_track", { id });
}

export async function libraryToggleFavorite(id: number): Promise<boolean> {
  return invoke<boolean>("library_toggle_favorite", { id });
}

export async function libraryUpdateRating(id: number, rating: number | null): Promise<void> {
  return invoke<void>("library_update_rating", { id, rating });
}

export async function libraryGetFavorites(): Promise<Track[]> {
  return invoke<Track[]>("library_get_favorites");
}

export async function libraryGetRecentlyPlayed(limit?: number): Promise<Track[]> {
  return invoke<Track[]>("library_get_recently_played", { limit: limit ?? 50 });
}

export async function libraryGetMostPlayed(limit?: number): Promise<Track[]> {
  return invoke<Track[]>("library_get_most_played", { limit: limit ?? 50 });
}

export async function libraryGetArtists(): Promise<string[]> {
  return invoke<string[]>("library_get_artists");
}

export async function libraryGetAlbums(): Promise<string[]> {
  return invoke<string[]>("library_get_albums");
}

export async function libraryGetGenres(): Promise<string[]> {
  return invoke<string[]>("library_get_genres");
}

export async function libraryGetCount(): Promise<number> {
  return invoke<number>("library_get_count");
}

export async function playlistCreate(name: string, description?: string): Promise<number> {
  return invoke<number>("playlist_create", {
    name,
    description: description ?? null,
  });
}

export async function playlistGetAll(): Promise<Playlist[]> {
  return invoke<Playlist[]>("playlist_get_all");
}

export async function playlistDelete(id: number): Promise<boolean> {
  return invoke<boolean>("playlist_delete", { id });
}

export async function playlistAddTrack(
  playlistId: number,
  trackId: number,
  position?: number,
): Promise<void> {
  return invoke<void>("playlist_add_track", {
    playlistId,
    trackId,
    position: position ?? null,
  });
}

export async function playlistRemoveTrack(playlistId: number, trackId: number): Promise<boolean> {
  return invoke<boolean>("playlist_remove_track", {
    playlistId,
    trackId,
  });
}

export async function playlistGetTracks(playlistId: number): Promise<Track[]> {
  return invoke<Track[]>("playlist_get_tracks", {
    playlistId,
  });
}

export async function playerGetState(): Promise<PlayerStateResponse> {
  return invoke<PlayerStateResponse>("player_get_state");
}

export async function playerPlay(trackId: number): Promise<void> {
  return invoke<void>("player_play", { trackId });
}

export async function playerPlayTracks(trackIds: number[], startIndex?: number): Promise<void> {
  return invoke<void>("player_play_tracks", {
    trackIds: trackIds,
    startIndex: startIndex ?? null,
  });
}

export async function playerPause(): Promise<void> {
  return invoke<void>("player_pause");
}

export async function playerResume(): Promise<void> {
  return invoke<void>("player_resume");
}

export async function playerToggle(): Promise<void> {
  return invoke<void>("player_toggle");
}

export async function playerStop(): Promise<void> {
  return invoke<void>("player_stop");
}

export async function playerNext(): Promise<Track | null> {
  return invoke<Track | null>("player_next");
}

export async function playerPrevious(): Promise<Track | null> {
  return invoke<Track | null>("player_previous");
}

export async function playerSeek(positionMs: number): Promise<void> {
  return invoke<void>("player_seek", { positionMs });
}

export async function playerSeekRelative(offsetMs: number): Promise<void> {
  return invoke<void>("player_seek_relative", { offsetMs });
}

export async function playerSetVolume(volume: number): Promise<void> {
  return invoke<void>("player_set_volume", { volume });
}

export async function playerToggleMute(): Promise<boolean> {
  return invoke<boolean>("player_toggle_mute");
}

export async function playerToggleShuffle(): Promise<boolean> {
  return invoke<boolean>("player_toggle_shuffle");
}

export async function playerCycleRepeat(): Promise<string> {
  return invoke<string>("player_cycle_repeat");
}

export async function playerAddToQueue(trackId: number): Promise<void> {
  return invoke<void>("player_add_to_queue", { trackId });
}

export async function playerRemoveFromQueue(index: number): Promise<void> {
  return invoke<void>("player_remove_from_queue", { index });
}

export async function playerClearQueue(): Promise<void> {
  return invoke<void>("player_clear_queue");
}

export async function playerGetQueue(): Promise<Track[]> {
  return invoke<Track[]>("player_get_queue");
}

export async function playerGetMpvDiagnostic(): Promise<Record<string, unknown>> {
  return invoke<Record<string, unknown>>("player_get_mpv_diagnostic");
}

export async function echo(value: string): Promise<string> {
  return invoke<string>("echo", { value });
}

export async function settingsGet(): Promise<Settings> {
  return invoke<Settings>("settings_get");
}

export async function settingsUpdate(settings: Settings): Promise<void> {
  return invoke<void>("settings_update", { settings });
}

export async function settingsReset(): Promise<Settings> {
  return invoke<Settings>("settings_reset");
}

export async function updateTrayInfo(title?: string | null, artist?: string | null): Promise<void> {
  try {
    await invoke<void>("update_tray_info", { title, artist });
  } catch (err) {
    console.warn("Failed to update tray info:", err);
  }
}
