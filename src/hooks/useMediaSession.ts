import { useEffect } from 'react';
import { usePlayerStore } from '../store/playerStore';

const SEEK_STEP = 10;

export function useMediaSession(): void {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const seek = usePlayerStore((s) => s.seek);

  const track = queue[currentIndex];

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    if (!track) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: track.artworkUrl
        ? [
            {
              src: track.artworkUrl,
              sizes: '300x300',
            },
          ]
        : [],
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [isPlaying, track]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
      play: () => {
        if (!usePlayerStore.getState().isPlaying) togglePlay();
      },
      pause: () => {
        if (usePlayerStore.getState().isPlaying) togglePlay();
      },
      previoustrack: prev,
      nexttrack: () => next(),
      seekbackward: (details) => {
        const step = details.seekOffset ?? SEEK_STEP;
        const state = usePlayerStore.getState();
        seek(Math.max(0, state.currentTime - step));
      },
      seekforward: (details) => {
        const step = details.seekOffset ?? SEEK_STEP;
        const state = usePlayerStore.getState();
        seek(Math.min(state.duration || 0, state.currentTime + step));
      },
      seekto: (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime);
      },
    };

    for (const [action, handler] of Object.entries(handlers)) {
      try {
        navigator.mediaSession.setActionHandler(action as MediaSessionAction, handler);
      } catch {
        // Some browsers expose Media Session but not every action.
      }
    }

    return () => {
      for (const action of Object.keys(handlers)) {
        try {
          navigator.mediaSession.setActionHandler(action as MediaSessionAction, null);
        } catch {
          // Ignore unsupported cleanup actions.
        }
      }
    };
  }, [next, prev, seek, togglePlay]);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return;

    const total = duration || track.duration || 0;
    if (total <= 0 || !Number.isFinite(total)) return;

    try {
      navigator.mediaSession.setPositionState({
        duration: total,
        playbackRate: 1,
        position: Math.min(total, Math.max(0, currentTime)),
      });
    } catch {
      // Position state is best-effort and may reject stale durations.
    }
  }, [currentTime, duration, track]);
}
