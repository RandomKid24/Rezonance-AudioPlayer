import { create } from "zustand";
import type { Track } from "@/types";
import type { Playlist } from "@/types";
import * as api from "@/lib/api";

interface PlaylistState {
  playlists: Playlist[];
  currentPlaylist: Playlist | null;
  playlistTracks: Track[];
  loading: boolean;
  error: string | null;

  loadPlaylists: () => Promise<void>;
  loadPlaylistTracks: (playlistId: number) => Promise<void>;
  createPlaylist: (name: string, description?: string) => Promise<number | null>;
  deletePlaylist: (playlistId: number) => Promise<void>;
  addTrackToPlaylist: (
    playlistId: number,
    trackId: number,
    position?: number,
  ) => Promise<void>;
  removeTrackFromPlaylist: (
    playlistId: number,
    trackId: number,
  ) => Promise<void>;
  setCurrentPlaylist: (playlist: Playlist | null) => void;
}

export const usePlaylistStore = create<PlaylistState>((set, get) => ({
  playlists: [],
  currentPlaylist: null,
  playlistTracks: [],
  loading: false,
  error: null,

  loadPlaylists: async () => {
    set({ loading: true, error: null });
    try {
      const playlists = await api.playlistGetAll();
      set({ playlists, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadPlaylistTracks: async (playlistId) => {
    set({ loading: true, error: null });
    try {
      const playlistTracks = await api.playlistGetTracks(playlistId);
      const playlist = get().playlists.find((p) => p.id === playlistId) ?? null;
      set({ playlistTracks, currentPlaylist: playlist, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createPlaylist: async (name, description) => {
    set({ loading: true, error: null });
    try {
      const id = await api.playlistCreate(name, description);
      await get().loadPlaylists();
      set({ loading: false });
      return id;
    } catch (err) {
      set({ error: String(err), loading: false });
      return null;
    }
  },

  deletePlaylist: async (playlistId) => {
    set({ loading: true, error: null });
    try {
      await api.playlistDelete(playlistId);
      set((state) => ({
        playlists: state.playlists.filter((p) => p.id !== playlistId),
        currentPlaylist:
          state.currentPlaylist?.id === playlistId
            ? null
            : state.currentPlaylist,
        loading: false,
      }));
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  addTrackToPlaylist: async (playlistId, trackId, position) => {
    try {
      await api.playlistAddTrack(playlistId, trackId, position);
      const currentPlaylistId = get().currentPlaylist?.id;
      if (currentPlaylistId === playlistId) {
        await get().loadPlaylistTracks(playlistId);
      }
      await get().loadPlaylists();
    } catch (err) {
      set({ error: String(err) });
    }
  },

  removeTrackFromPlaylist: async (playlistId, trackId) => {
    try {
      await api.playlistRemoveTrack(playlistId, trackId);
      if (get().currentPlaylist?.id === playlistId) {
        set((state) => ({
          playlistTracks: state.playlistTracks.filter(
            (t) => t.id !== trackId,
          ),
        }));
      }
      await get().loadPlaylists();
    } catch (err) {
      set({ error: String(err) });
    }
  },

  setCurrentPlaylist: (playlist) => set({ currentPlaylist: playlist }),
}));
