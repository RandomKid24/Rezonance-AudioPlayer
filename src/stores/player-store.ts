import { create } from "zustand";
import type { Track } from "@/types";
import * as api from "@/lib/api";

interface PlayerState {
  isPlaying: boolean;
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  position: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  crossfade: boolean;
  crossfadeDuration: number;
  gapless: boolean;
  error: string | null;

  play: (track?: Track, tracks?: Track[]) => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (positionMs: number) => void;
  skipForward: (ms?: number) => void;
  skipBackward: (ms?: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  clearQueue: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  loadState: () => Promise<void>;
}

let positionTimer: ReturnType<typeof setInterval> | null = null;

function clearPositionTimer() {
  if (positionTimer !== null) {
    clearInterval(positionTimer);
    positionTimer = null;
  }
}

function startPositionTimer(get: () => PlayerState, set: (partial: Partial<PlayerState>) => void) {
  clearPositionTimer();
  positionTimer = setInterval(() => {
    const state = get();
    if (state.isPlaying && state.currentTrack) {
      const nextPos = state.position + 250;
      if (nextPos >= state.duration && state.duration > 0) {
        state.next();
      } else {
        set({ position: nextPos });
      }
    }
  }, 250);
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  isPlaying: false,
  currentTrack: null,
  queue: [],
  queueIndex: -1,
  position: 0,
  duration: 0,
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeat: "off",
  crossfade: false,
  crossfadeDuration: 5,
  gapless: true,
  error: null,

  play: (track, tracks) => {
    if (track) {
      const existingQueue = get().queue;
      let newQueue = existingQueue;
      let newIndex = 0;

      if (tracks && tracks.length > 0) {
        newQueue = tracks;
        newIndex = tracks.findIndex((t) => t.id === track.id);
        if (newIndex === -1) newIndex = 0;
      } else {
        const existingIndex = existingQueue.findIndex((t) => t.id === track.id);
        if (existingIndex !== -1) {
          newIndex = existingIndex;
        } else {
          newQueue = [...existingQueue, track];
          newIndex = newQueue.length - 1;
        }
      }

      set({
        currentTrack: track,
        queue: newQueue,
        queueIndex: newIndex,
        isPlaying: true,
        position: 0,
        duration: track.duration_ms,
      });
      api.updateTrayInfo(track.title, track.artist).catch(() => {});

      // Call backend to actually play the audio
      const trackIds = newQueue.map((t) => t.id).filter((id): id is number => id != null);
      if (trackIds.length > 0) {
        api
          .playerPlayTracks(trackIds, newIndex)
          .then(() => {
            set({ error: null });
          })
          .catch((e) => {
            console.error("Failed to play tracks:", e);
            set({ error: String(e) });
          });
      } else if (track.id != null) {
        api
          .playerPlay(track.id)
          .then(() => {
            set({ error: null });
          })
          .catch((e) => {
            console.error("Failed to play track:", e);
            set({ error: String(e) });
          });
      }

      startPositionTimer(get, set);
    } else {
      set({ isPlaying: true });
      api.playerResume().catch(() => {});
    }
  },

  pause: () => {
    clearPositionTimer();
    set({ isPlaying: false });
    api.playerPause().catch(() => {});
  },

  togglePlay: () => {
    const state = get();
    if (state.isPlaying) {
      state.pause();
    } else if (state.currentTrack) {
      set({ isPlaying: true });
      startPositionTimer(get, set);
      api.playerResume().catch(() => {});
    }
  },

  next: () => {
    const { queue, queueIndex, shuffle, repeat } = get();
    if (queue.length === 0) return;

    let nextIndex: number;
    if (shuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else if (queueIndex < queue.length - 1) {
      nextIndex = queueIndex + 1;
    } else if (repeat === "all") {
      nextIndex = 0;
    } else {
      clearPositionTimer();
      set({ isPlaying: false, position: 0 });
      api.playerStop().catch(() => {});
      return;
    }

    const nextTrack = queue[nextIndex];
    set({
      currentTrack: nextTrack,
      queueIndex: nextIndex,
      position: 0,
      duration: nextTrack.duration_ms,
      isPlaying: true,
    });
    api.updateTrayInfo(nextTrack.title, nextTrack.artist).catch(() => {});

    // Play the track at the correct queue position via backend
    const trackIds = queue.map((t) => t.id).filter((id): id is number => id != null);
    if (trackIds.length > 0) {
      api
        .playerPlayTracks(trackIds, nextIndex)
        .then(() => {
          set({ error: null });
        })
        .catch((e) => {
          console.error("Failed to play next:", e);
          set({ error: String(e) });
        });
    }

    startPositionTimer(get, set);
  },

  previous: () => {
    const { queue, queueIndex, position } = get();
    if (queue.length === 0) return;

    if (position > 3000) {
      set({ position: 0 });
      api.playerSeek(0).catch(() => {});
      return;
    }

    const prevIndex = queueIndex > 0 ? queueIndex - 1 : queue.length - 1;
    const prevTrack = queue[prevIndex];
    set({
      currentTrack: prevTrack,
      queueIndex: prevIndex,
      position: 0,
      duration: prevTrack.duration_ms,
      isPlaying: true,
    });
    api.updateTrayInfo(prevTrack.title, prevTrack.artist).catch(() => {});

    const trackIds = queue.map((t) => t.id).filter((id): id is number => id != null);
    if (trackIds.length > 0) {
      api
        .playerPlayTracks(trackIds, prevIndex)
        .then(() => {
          set({ error: null });
        })
        .catch((e) => {
          console.error("Failed to play previous:", e);
          set({ error: String(e) });
        });
    }

    startPositionTimer(get, set);
  },

  seek: (positionMs) => {
    set({ position: Math.max(0, positionMs) });
    api.playerSeek(Math.max(0, positionMs)).catch(() => {});
  },

  skipForward: (ms = 10000) => {
    const { position, duration } = get();
    const newPos = Math.min(position + ms, duration);
    set({ position: newPos });
    api.playerSeekRelative(ms).catch(() => {});
  },

  skipBackward: (ms = 10000) => {
    const { position } = get();
    const newPos = Math.max(position - ms, 0);
    set({ position: newPos });
    api.playerSeekRelative(-ms).catch(() => {});
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    const isMuted = clamped === 0;
    set({ volume: clamped, muted: isMuted });
    api.playerSetVolume(clamped).catch(() => {});
  },

  toggleMute: () => {
    const { muted, volume } = get();
    const nextMuted = !muted;
    let nextVolume = volume;
    if (!nextMuted && volume === 0) {
      nextVolume = 0.5;
    }
    set({ muted: nextMuted, volume: nextVolume });
    if (nextVolume !== volume) {
      api.playerSetVolume(nextVolume).catch(() => {});
    } else {
      api.playerToggleMute().catch(() => {});
    }
  },

  toggleShuffle: () => {
    set((state) => ({ shuffle: !state.shuffle }));
    api.playerToggleShuffle().catch(() => {});
  },

  toggleRepeat: () => {
    set((state) => {
      const modes: Array<"off" | "one" | "all"> = ["off", "one", "all"];
      const currentIdx = modes.indexOf(state.repeat);
      return { repeat: modes[(currentIdx + 1) % modes.length] };
    });
    api.playerCycleRepeat().catch(() => {});
  },

  clearQueue: () => {
    clearPositionTimer();
    set({
      queue: [],
      queueIndex: -1,
      currentTrack: null,
      isPlaying: false,
      position: 0,
      duration: 0,
    });
    api.playerClearQueue().catch(() => {});
  },

  addToQueue: (track) => {
    set((state) => ({
      queue: [...state.queue, track],
    }));
    if (track.id != null) {
      api.playerAddToQueue(track.id).catch(() => {});
    }
  },

  removeFromQueue: (index) => {
    set((state) => {
      const newQueue = state.queue.filter((_, i) => i !== index);
      let newIndex = state.queueIndex;
      let newTrack = state.currentTrack;
      let newDuration = state.duration;

      if (index < state.queueIndex) {
        newIndex = state.queueIndex - 1;
      } else if (index === state.queueIndex) {
        if (newQueue.length === 0) {
          newIndex = -1;
          newTrack = null;
          newDuration = 0;
        } else if (newIndex >= newQueue.length) {
          newIndex = newQueue.length - 1;
          newTrack = newQueue[newIndex];
          newDuration = newTrack.duration_ms;
        } else {
          newTrack = newQueue[newIndex];
          newDuration = newTrack.duration_ms;
        }
      }

      return {
        queue: newQueue,
        queueIndex: newIndex,
        currentTrack: newTrack,
        duration: newDuration,
      };
    });
    api.playerRemoveFromQueue(index).catch(() => {});
  },

  loadState: async () => {
    try {
      const state = await api.playerGetState();
      set({
        volume: state.volume,
        muted: state.muted,
        isPlaying: state.state === "Playing",
        position: state.position_ms,
        duration: state.duration_ms,
        shuffle: state.shuffle,
        repeat: state.repeat.toLowerCase() as "off" | "one" | "all",
      });

      if (state.current_track) {
        set({ currentTrack: state.current_track });
      }

      if (state.state === "Playing") {
        startPositionTimer(get, set);
      }
    } catch {
      // Backend not available, use defaults
    }
  },
}));
