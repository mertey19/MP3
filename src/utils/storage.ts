/**
 * Tiny, safe wrappers around localStorage. All access is guarded so the app
 * never crashes in private-mode / storage-disabled browsers.
 */

export const STORAGE_KEYS = {
  player: 'umfp:player',
  playlists: 'umfp:playlists',
} as const;

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded or serialization error — ignore */
  }
}
