import { useEffect } from 'react';
import { usePlayerStore } from '../store/playerStore';

const SEEK_STEP = 5; // seconds

/** Returns true when the user is typing into a form field. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

/**
 * Global playback shortcuts:
 *   Space      — play / pause
 *   ArrowRight — seek forward 5s
 *   ArrowLeft  — seek backward 5s
 *   M          — mute / unmute
 * Shortcuts are ignored while typing in inputs.
 */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;

      const store = usePlayerStore.getState();
      const hasTrack = store.queue.length > 0 && store.currentIndex >= 0;

      switch (event.code) {
        case 'Space':
          if (!hasTrack) return;
          event.preventDefault();
          store.togglePlay();
          break;
        case 'ArrowRight':
          if (!hasTrack) return;
          event.preventDefault();
          store.seek(Math.min(store.duration || 0, store.currentTime + SEEK_STEP));
          break;
        case 'ArrowLeft':
          if (!hasTrack) return;
          event.preventDefault();
          store.seek(Math.max(0, store.currentTime - SEEK_STEP));
          break;
        case 'KeyM':
          if (!hasTrack) return;
          store.toggleMute();
          break;
        default:
          break;
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
