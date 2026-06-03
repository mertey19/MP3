import type { Track } from '../types/Track';
import { itunesProvider } from './itunesProvider';
import { localSearchProvider } from './localSearchProvider';
import { freeMusicProvider } from './mockProvider';
import { matchScore, foldSearchText } from '../utils/searchMatch';

/** Cap on returned results so the UI stays focused after merging storefronts. */
const MAX_RESULTS = 60;

/**
 * A music provider knows how to turn a text query into normalized `Track`s.
 * New legal sources (e.g. an official Spotify/YouTube metadata API) can be
 * added simply by implementing this interface and registering it below.
 */
export interface MusicProvider {
  id: string;
  name: string;
  search(query: string, signal?: AbortSignal): Promise<Track[]>;
}

/** Registered providers, searched in parallel. */
export const providers: MusicProvider[] = [
  localSearchProvider,
  itunesProvider,
  freeMusicProvider,
];

export interface SearchOutcome {
  tracks: Track[];
  /** Names of providers that failed (e.g. network error), for surfacing in the UI. */
  failed: string[];
}

function isAppleLookupQuery(query: string): boolean {
  const trimmed = query.trim();
  return /(?:music|itunes)\.apple\.com/i.test(trimmed) || /^\d{6,}$/.test(trimmed);
}

/**
 * Search every provider in parallel and merge their results. A failing
 * provider never breaks the others — its rejection is recorded in `failed`
 * and skipped, so the UI can keep showing whatever did come back.
 */
export async function searchAllProviders(
  query: string,
  signal?: AbortSignal,
): Promise<SearchOutcome> {
  const trimmed = query.trim();
  if (!trimmed) return { tracks: [], failed: [] };

  const appleOnly = isAppleLookupQuery(trimmed);
  const activeProviders = appleOnly ? [itunesProvider] : providers;

  const settled = await Promise.allSettled(
    activeProviders.map((provider) => provider.search(trimmed, signal)),
  );

  const tracks: Track[] = [];
  const failed: string[] = [];
  const seen = new Set<string>();

  settled.forEach((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      for (const track of outcome.value) {
        if (seen.has(track.id)) continue;
        seen.add(track.id);
        tracks.push(track);
      }
    } else if (outcome.reason?.name !== 'AbortError') {
      failed.push(activeProviders[index]!.name);
      console.warn(`[search] ${activeProviders[index]!.name} failed:`, outcome.reason);
    }
  });

  const ranked = [...tracks].sort(
    (a, b) => matchScore(b, trimmed) - matchScore(a, trimmed),
  );

  // Collapse the same song returned by multiple storefronts (keeping the best
  // ranked position), preferring a copy that can actually be streamed.
  const byKey = new Map<string, Track>();
  for (const track of ranked) {
    const key = foldSearchText(`${track.title} ${track.artist}`).trim();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, track);
    } else if (!existing.previewUrl && track.previewUrl) {
      byKey.set(key, track);
    }
  }
  const deduped = [...byKey.values()].slice(0, MAX_RESULTS);

  const itunesCount = ranked.filter((t) => t.source === 'itunes').length;
  const failedFiltered = failed.filter((name) => {
    if (name !== 'iTunes') return true;
    return itunesCount === 0;
  });

  return { tracks: deduped, failed: failedFiltered };
}
