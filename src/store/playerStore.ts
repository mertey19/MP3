import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Track } from '../types/Track';
import { STORAGE_KEYS } from '../utils/storage';
import { usePlaylistStore } from './playlistStore';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeat: RepeatMode;
  shuffle: boolean;

  // ----- intent actions (called from UI) -----
  /** Play a single track, optionally within a provided queue context. */
  playNow: (track: Track, contextQueue?: Track[]) => void;
  /** Replace the queue and start playing from `startIndex`. */
  playQueue: (tracks: Track[], startIndex?: number) => void;
  togglePlay: () => void;
  next: (auto?: boolean) => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  cycleRepeat: () => void;
  toggleShuffle: () => void;
  addToQueue: (track: Track) => void;
  playNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  removeTracksById: (trackIds: string[]) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  jumpTo: (index: number) => void;
  clearQueue: () => void;

  // ----- internal sync (audio element -> store) -----
  _syncTime: (time: number) => void;
  _syncDuration: (duration: number) => void;
  _setPlaying: (playing: boolean) => void;
  _handleEnded: () => void;
}

/** Single shared audio engine for the whole app. */
const audio: HTMLAudioElement | null =
  typeof window !== 'undefined' ? new Audio() : null;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function randomIndexExcept(length: number, except: number): number {
  if (length <= 1) return 0;
  let next = except;
  while (next === except) {
    next = Math.floor(Math.random() * length);
  }
  return next;
}

function playableTracks(tracks: Track[]): Track[] {
  return tracks.filter((track) => Boolean(track.previewUrl));
}

/** Point the audio engine at a track and optionally start playback. */
function loadTrack(track: Track | undefined, play: boolean): void {
  if (!audio || !track) return;

  if (!track.previewUrl) {
    // Embed/external-only track — nothing to stream in-app.
    audio.removeAttribute('src');
    audio.load();
    return;
  }

  if (audio.src !== track.previewUrl) {
    audio.src = track.previewUrl;
  }
  if (play) {
    void audio.play().catch(() => {
      // Autoplay blocked or the request was interrupted by a rapid switch —
      // keep the UI honest by reflecting that playback did not start.
      usePlayerStore.getState()._setPlaying(false);
    });
  }
}

function recordRecent(track: Track): void {
  usePlaylistStore.getState().addRecent(track);
}

/** Drop session-only local tracks before persisting (their blob URLs expire). */
function persistableQueue(state: PlayerState): { queue: Track[]; currentIndex: number } {
  const queue = state.queue.filter((track) => track.type !== 'local');
  const current = state.queue[state.currentIndex];
  const currentIndex =
    current && current.type !== 'local'
      ? queue.findIndex((track) => track.id === current.id)
      : -1;
  return { queue, currentIndex };
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.8,
      isMuted: false,
      repeat: 'off',
      shuffle: false,

      playNow: (track, contextQueue) => {
        if (!track.previewUrl) return;
        const queue = playableTracks(contextQueue && contextQueue.length ? contextQueue : [track]);
        if (queue.length === 0) return;
        const index = Math.max(
          0,
          queue.findIndex((t) => t.id === track.id),
        );
        set({ queue, currentIndex: index, isPlaying: true, currentTime: 0 });
        loadTrack(queue[index], true);
        recordRecent(track);
      },

      playQueue: (tracks, startIndex = 0) => {
        const queue = playableTracks(tracks);
        if (queue.length === 0) return;
        const requested = tracks[startIndex];
        const requestedIndex = requested
          ? queue.findIndex((track) => track.id === requested.id)
          : -1;
        const index =
          requestedIndex >= 0
            ? requestedIndex
            : Math.min(Math.max(0, startIndex), queue.length - 1);
        set({ queue, currentIndex: index, isPlaying: true, currentTime: 0 });
        loadTrack(queue[index], true);
        recordRecent(queue[index]);
      },

      togglePlay: () => {
        const { isPlaying, queue, currentIndex } = get();
        if (queue.length === 0 || currentIndex < 0) return;

        if (isPlaying) {
          audio?.pause();
          set({ isPlaying: false });
        } else {
          const track = queue[currentIndex];
          if (audio && !audio.src) loadTrack(track, false);
          void audio?.play().catch(() => set({ isPlaying: false }));
          set({ isPlaying: true });
        }
      },

      next: (auto = false) => {
        const { queue, currentIndex, repeat, shuffle } = get();
        if (queue.length === 0) return;

        let nextIndex: number;
        if (repeat === 'one' && auto) {
          nextIndex = currentIndex;
        } else if (shuffle) {
          nextIndex = randomIndexExcept(queue.length, currentIndex);
        } else {
          nextIndex = currentIndex + 1;
          if (nextIndex >= queue.length) {
            if (repeat === 'all' || !auto) {
              nextIndex = 0;
            } else {
              // End of queue on auto-advance with repeat off — stop.
              audio?.pause();
              if (audio) audio.currentTime = 0;
              set({ isPlaying: false, currentTime: 0 });
              return;
            }
          }
        }

        set({ currentIndex: nextIndex, isPlaying: true, currentTime: 0 });
        loadTrack(queue[nextIndex], true);
        recordRecent(queue[nextIndex]);
      },

      prev: () => {
        const { queue, currentIndex, currentTime } = get();
        if (queue.length === 0) return;

        // Restart current track if we're more than 3s in.
        if (currentTime > 3) {
          if (audio) audio.currentTime = 0;
          set({ currentTime: 0 });
          return;
        }

        const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
        set({ currentIndex: prevIndex, isPlaying: true, currentTime: 0 });
        loadTrack(queue[prevIndex], true);
        recordRecent(queue[prevIndex]);
      },

      seek: (time) => {
        if (audio) audio.currentTime = time;
        set({ currentTime: time });
      },

      setVolume: (value) => {
        const volume = clamp01(value);
        if (audio) {
          audio.volume = volume;
          audio.muted = false;
        }
        set({ volume, isMuted: false });
      },

      toggleMute: () => {
        const muted = !get().isMuted;
        if (audio) audio.muted = muted;
        set({ isMuted: muted });
      },

      cycleRepeat: () => {
        const order: RepeatMode[] = ['off', 'all', 'one'];
        const current = order.indexOf(get().repeat);
        set({ repeat: order[(current + 1) % order.length] });
      },

      toggleShuffle: () => set({ shuffle: !get().shuffle }),

      addToQueue: (track) => {
        if (!track.previewUrl) return;
        const { queue, currentIndex } = get();
        const nextQueue = [...queue, track];
        // If nothing is loaded yet, point at the newly added track.
        set({
          queue: nextQueue,
          currentIndex: currentIndex < 0 ? nextQueue.length - 1 : currentIndex,
        });
      },

      playNext: (track) => {
        if (!track.previewUrl) return;
        const { queue, currentIndex } = get();
        const insertAt = currentIndex < 0 ? queue.length : currentIndex + 1;
        const nextQueue = [...queue];
        nextQueue.splice(insertAt, 0, track);
        set({
          queue: nextQueue,
          currentIndex: currentIndex < 0 ? 0 : currentIndex,
        });
      },

      removeFromQueue: (index) => {
        const { queue, currentIndex, isPlaying } = get();
        if (index < 0 || index >= queue.length) return;

        const nextQueue = queue.filter((_, i) => i !== index);

        if (nextQueue.length === 0) {
          audio?.pause();
          if (audio) audio.removeAttribute('src');
          set({ queue: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0 });
          return;
        }

        if (index < currentIndex) {
          set({ queue: nextQueue, currentIndex: currentIndex - 1 });
        } else if (index === currentIndex) {
          // Removed the playing track — load whatever shifts into its place.
          const newIndex = Math.min(currentIndex, nextQueue.length - 1);
          set({ queue: nextQueue, currentIndex: newIndex, currentTime: 0 });
          loadTrack(nextQueue[newIndex], isPlaying);
        } else {
          set({ queue: nextQueue });
        }
      },

      removeTracksById: (trackIds) => {
        const ids = new Set(trackIds);
        if (ids.size === 0) return;

        const { queue, currentIndex, isPlaying } = get();
        const current = queue[currentIndex];
        const nextQueue = queue.filter((track) => !ids.has(track.id));
        if (nextQueue.length === queue.length) return;

        if (nextQueue.length === 0) {
          audio?.pause();
          if (audio) audio.removeAttribute('src');
          set({ queue: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0 });
          return;
        }

        if (current && ids.has(current.id)) {
          const nextIndex = Math.min(currentIndex, nextQueue.length - 1);
          set({ queue: nextQueue, currentIndex: nextIndex, currentTime: 0 });
          loadTrack(nextQueue[nextIndex], isPlaying);
          return;
        }

        set({
          queue: nextQueue,
          currentIndex: current ? nextQueue.findIndex((track) => track.id === current.id) : -1,
        });
      },

      reorderQueue: (fromIndex, toIndex) => {
        const { queue, currentIndex } = get();
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= queue.length ||
          toIndex >= queue.length ||
          fromIndex === toIndex
        ) {
          return;
        }

        const nextQueue = [...queue];
        const [moved] = nextQueue.splice(fromIndex, 1);
        nextQueue.splice(toIndex, 0, moved);

        let nextCurrentIndex = currentIndex;
        if (currentIndex === fromIndex) {
          nextCurrentIndex = toIndex;
        } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
          nextCurrentIndex = currentIndex - 1;
        } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
          nextCurrentIndex = currentIndex + 1;
        }

        set({ queue: nextQueue, currentIndex: nextCurrentIndex });
      },

      jumpTo: (index) => {
        const { queue } = get();
        if (index < 0 || index >= queue.length) return;
        set({ currentIndex: index, isPlaying: true, currentTime: 0 });
        loadTrack(queue[index], true);
        recordRecent(queue[index]);
      },

      clearQueue: () => {
        audio?.pause();
        if (audio) audio.removeAttribute('src');
        set({ queue: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0 });
      },

      _syncTime: (time) => set({ currentTime: time }),
      _syncDuration: (duration) =>
        set({ duration: Number.isFinite(duration) ? duration : 0 }),
      _setPlaying: (playing) => set({ isPlaying: playing }),
      _handleEnded: () => get().next(true),
    }),
    {
      name: STORAGE_KEYS.player,
      partialize: (state) => {
        const { queue, currentIndex } = persistableQueue(state);
        return {
          queue,
          currentIndex,
          volume: state.volume,
          repeat: state.repeat,
          shuffle: state.shuffle,
        };
      },
      onRehydrateStorage: () => (state) => {
        // Apply restored volume to the audio engine; never auto-resume playback.
        if (state && audio) {
          audio.volume = state.volume;
        }
      },
    },
  ),
);

// Wire the shared audio engine to the store once, at module load.
if (audio) {
  audio.addEventListener('timeupdate', () =>
    usePlayerStore.getState()._syncTime(audio.currentTime),
  );
  audio.addEventListener('durationchange', () =>
    usePlayerStore.getState()._syncDuration(audio.duration),
  );
  audio.addEventListener('loadedmetadata', () =>
    usePlayerStore.getState()._syncDuration(audio.duration),
  );
  audio.addEventListener('play', () => usePlayerStore.getState()._setPlaying(true));
  audio.addEventListener('pause', () => usePlayerStore.getState()._setPlaying(false));
  audio.addEventListener('ended', () => usePlayerStore.getState()._handleEnded());
}
