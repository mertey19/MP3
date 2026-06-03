import { create } from 'zustand';
import type { Track } from '../types/Track';

/**
 * Session-only store for user-uploaded local tracks. Intentionally NOT
 * persisted: local files are exposed through temporary object URLs that
 * become invalid after a reload, so they live only for the current session.
 */
interface LocalState {
  localTracks: Track[];
  addLocalTracks: (tracks: Track[]) => void;
  removeLocalTrack: (id: string) => void;
  clearLocalTracks: () => void;
}

function signature(track: Track): string {
  return `${track.artist}|${track.title}|${Math.round(track.duration)}`.toLowerCase();
}

function revokeTrackObjectUrls(track: Track): void {
  if (track.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(track.previewUrl);
  if (track.artworkUrl.startsWith('blob:')) URL.revokeObjectURL(track.artworkUrl);
}

export const useLocalStore = create<LocalState>((set) => ({
  localTracks: [],

  addLocalTracks: (tracks) =>
    set((state) => {
      const existing = new Set(state.localTracks.map(signature));
      const unique: Track[] = [];
      for (const track of tracks) {
        const key = signature(track);
        if (existing.has(key)) {
          revokeTrackObjectUrls(track);
          continue;
        }
        existing.add(key);
        unique.push(track);
      }
      return { localTracks: [...state.localTracks, ...unique] };
    }),

  removeLocalTrack: (id) =>
    set((state) => {
      const target = state.localTracks.find((t) => t.id === id);
      if (target) revokeTrackObjectUrls(target);
      return { localTracks: state.localTracks.filter((t) => t.id !== id) };
    }),

  clearLocalTracks: () =>
    set((state) => {
      state.localTracks.forEach(revokeTrackObjectUrls);
      return { localTracks: [] };
    }),
}));
