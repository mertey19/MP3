import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Track } from '../types/Track';
import type { Playlist } from '../types/Playlist';
import { STORAGE_KEYS } from '../utils/storage';

const MAX_RECENT = 30;

interface PlaylistState {
  playlists: Playlist[];
  favorites: Track[];
  recent: Track[];

  createPlaylist: (name: string) => Playlist;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (id: string, track: Track) => boolean;
  removeTrackFromPlaylist: (id: string, trackId: string) => void;
  removeTracksById: (trackIds: string[]) => void;

  toggleFavorite: (track: Track) => void;
  isFavorite: (trackId: string) => boolean;

  addRecent: (track: Track) => void;
}

function now(): number {
  return Date.now();
}

/** Local tracks rely on session-only blob URLs, so they aren't persisted. */
function stripLocal(tracks: Track[]): Track[] {
  return tracks.filter((track) => track.type !== 'local');
}

export const usePlaylistStore = create<PlaylistState>()(
  persist(
    (set, get) => ({
      playlists: [],
      favorites: [],
      recent: [],

      createPlaylist: (name) => {
        const playlist: Playlist = {
          id: `pl-${crypto.randomUUID()}`,
          name: name.trim() || 'New playlist',
          tracks: [],
          createdAt: now(),
          updatedAt: now(),
        };
        set((state) => ({ playlists: [playlist, ...state.playlists] }));
        return playlist;
      },

      renamePlaylist: (id, name) =>
        set((state) => ({
          playlists: state.playlists.map((pl) =>
            pl.id === id ? { ...pl, name: name.trim() || pl.name, updatedAt: now() } : pl,
          ),
        })),

      deletePlaylist: (id) =>
        set((state) => ({ playlists: state.playlists.filter((pl) => pl.id !== id) })),

      addTrackToPlaylist: (id, track) => {
        const playlist = get().playlists.find((pl) => pl.id === id);
        if (!playlist) return false;
        if (playlist.tracks.some((t) => t.id === track.id)) return false; // already present

        set((state) => ({
          playlists: state.playlists.map((pl) =>
            pl.id === id
              ? { ...pl, tracks: [...pl.tracks, track], updatedAt: now() }
              : pl,
          ),
        }));
        return true;
      },

      removeTrackFromPlaylist: (id, trackId) =>
        set((state) => ({
          playlists: state.playlists.map((pl) =>
            pl.id === id
              ? { ...pl, tracks: pl.tracks.filter((t) => t.id !== trackId), updatedAt: now() }
              : pl,
          ),
        })),

      removeTracksById: (trackIds) =>
        set((state) => {
          const ids = new Set(trackIds);
          if (ids.size === 0) return state;

          return {
            playlists: state.playlists.map((pl) => {
              const tracks = pl.tracks.filter((track) => !ids.has(track.id));
              return tracks.length === pl.tracks.length
                ? pl
                : { ...pl, tracks, updatedAt: now() };
            }),
            favorites: state.favorites.filter((track) => !ids.has(track.id)),
            recent: state.recent.filter((track) => !ids.has(track.id)),
          };
        }),

      toggleFavorite: (track) =>
        set((state) => {
          const exists = state.favorites.some((t) => t.id === track.id);
          return {
            favorites: exists
              ? state.favorites.filter((t) => t.id !== track.id)
              : [track, ...state.favorites],
          };
        }),

      isFavorite: (trackId) => get().favorites.some((t) => t.id === trackId),

      addRecent: (track) =>
        set((state) => ({
          recent: [track, ...state.recent.filter((t) => t.id !== track.id)].slice(0, MAX_RECENT),
        })),
    }),
    {
      name: STORAGE_KEYS.playlists,
      partialize: (state) => ({
        playlists: state.playlists.map((pl) => ({ ...pl, tracks: stripLocal(pl.tracks) })),
        favorites: stripLocal(state.favorites),
        recent: stripLocal(state.recent),
      }),
    },
  ),
);
