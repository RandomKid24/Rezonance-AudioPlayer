import { create } from "zustand";
import type { Track } from "@/types";
import * as api from "@/lib/api";

export type SortField =
  "title" | "artist" | "album" | "duration" | "genre" | "year" | "date_added" | "play_count";
export type SortDirection = "asc" | "desc";

interface LibraryState {
  tracks: Track[];
  albums: string[];
  artists: string[];
  genres: string[];
  favorites: Track[];
  recentlyPlayed: Track[];
  mostPlayed: Track[];
  trackCount: number;
  loading: boolean;
  error: string | null;
  searchQuery: string;
  searchResults: Track[];
  sortField: SortField;
  sortDirection: SortDirection;
  selectedTrackIds: Set<number>;
  viewMode: "list" | "grid";

  loadTracks: () => Promise<void>;
  loadAlbums: () => Promise<void>;
  loadArtists: () => Promise<void>;
  loadGenres: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  loadRecentlyPlayed: () => Promise<void>;
  loadMostPlayed: () => Promise<void>;
  loadTrackCount: () => Promise<void>;
  search: (query: string) => Promise<void>;
  toggleFavorite: (trackId: number) => Promise<void>;
  scanFolder: (path: string) => Promise<void>;
  setSortField: (field: SortField) => void;
  toggleSortDirection: () => void;
  toggleTrackSelection: (trackId: number, multi: boolean) => void;
  clearSelection: () => void;
  setViewMode: (mode: "list" | "grid") => void;
  getSortedTracks: (tracks: Track[]) => Track[];
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  tracks: [],
  albums: [],
  artists: [],
  genres: [],
  favorites: [],
  recentlyPlayed: [],
  mostPlayed: [],
  trackCount: 0,
  loading: false,
  error: null,
  searchQuery: "",
  searchResults: [],
  sortField: "title",
  sortDirection: "asc",
  selectedTrackIds: new Set(),
  viewMode: "list",

  loadTracks: async () => {
    set({ loading: true, error: null });
    try {
      const tracks = await api.libraryGetAllTracks();
      set({ tracks, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadAlbums: async () => {
    set({ loading: true, error: null });
    try {
      const albums = await api.libraryGetAlbums();
      set({ albums, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadArtists: async () => {
    set({ loading: true, error: null });
    try {
      const artists = await api.libraryGetArtists();
      set({ artists, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadGenres: async () => {
    set({ loading: true, error: null });
    try {
      const genres = await api.libraryGetGenres();
      set({ genres, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadFavorites: async () => {
    set({ loading: true, error: null });
    try {
      const favorites = await api.libraryGetFavorites();
      set({ favorites, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadRecentlyPlayed: async () => {
    set({ loading: true, error: null });
    try {
      const recentlyPlayed = await api.libraryGetRecentlyPlayed(50);
      set({ recentlyPlayed, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadMostPlayed: async () => {
    set({ loading: true, error: null });
    try {
      const mostPlayed = await api.libraryGetMostPlayed(50);
      set({ mostPlayed, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  loadTrackCount: async () => {
    try {
      const trackCount = await api.libraryGetCount();
      set({ trackCount });
    } catch {
      // ignore
    }
  },

  search: async (query) => {
    set({ searchQuery: query });
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }
    set({ loading: true, error: null });
    try {
      const searchResults = await api.librarySearch(query);
      set({ searchResults, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  toggleFavorite: async (trackId) => {
    try {
      const newFav = await api.libraryToggleFavorite(trackId);
      const updateTrack = (t: Track) => (t.id === trackId ? { ...t, favorite: newFav } : t);

      set((state) => ({
        tracks: state.tracks.map(updateTrack),
        favorites: newFav
          ? [
              ...state.tracks.filter((t) => t.id === trackId),
              ...state.favorites.filter((t) => t.id !== trackId),
            ]
          : state.favorites.filter((t) => t.id !== trackId),
        recentlyPlayed: state.recentlyPlayed.map(updateTrack),
        mostPlayed: state.mostPlayed.map(updateTrack),
        searchResults: state.searchResults.map(updateTrack),
      }));
    } catch (err) {
      set({ error: String(err) });
    }
  },

  scanFolder: async (path) => {
    set({ loading: true, error: null });
    try {
      await api.libraryScan(path);
      await get().loadTracks();
      await get().loadTrackCount();
      set({ loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  setSortField: (field) => {
    const state = get();
    if (state.sortField === field) {
      set({ sortDirection: state.sortDirection === "asc" ? "desc" : "asc" });
    } else {
      set({ sortField: field, sortDirection: "asc" });
    }
  },

  toggleSortDirection: () => {
    set((s) => ({ sortDirection: s.sortDirection === "asc" ? "desc" : "asc" }));
  },

  toggleTrackSelection: (trackId, multi) => {
    set((state) => {
      const newSet = new Set(multi ? state.selectedTrackIds : []);
      if (newSet.has(trackId)) {
        newSet.delete(trackId);
      } else {
        newSet.add(trackId);
      }
      return { selectedTrackIds: newSet };
    });
  },

  clearSelection: () => set({ selectedTrackIds: new Set() }),

  setViewMode: (mode) => set({ viewMode: mode }),

  getSortedTracks: (tracks) => {
    const { sortField, sortDirection } = get();
    const sorted = [...tracks].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "title":
          cmp = (a.title || a.file_name).localeCompare(b.title || b.file_name);
          break;
        case "artist":
          cmp = (a.artist ?? "").localeCompare(b.artist ?? "");
          break;
        case "album":
          cmp = (a.album ?? "").localeCompare(b.album ?? "");
          break;
        case "duration":
          cmp = a.duration_ms - b.duration_ms;
          break;
        case "genre":
          cmp = (a.genre ?? "").localeCompare(b.genre ?? "");
          break;
        case "year":
          cmp = (a.year ?? 0) - (b.year ?? 0);
          break;
        case "date_added":
          cmp = a.date_added.localeCompare(b.date_added);
          break;
        case "play_count":
          cmp = a.play_count - b.play_count;
          break;
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  },
}));
