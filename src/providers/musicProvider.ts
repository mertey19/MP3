import type { Track } from '../types/Track';
import { itunesProvider } from './itunesProvider';
import { localSearchProvider } from './localSearchProvider';
import { freeMusicProvider } from './mockProvider';
import { matchScore } from '../utils/searchMatch';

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
  const activeProviders = isAppleLookupQuery(trimmed) ? [itunesProvider] : providers;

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
      failed.push(activeProviders[index].name);
      console.warn(`[search] ${activeProviders[index].name} failed:`, outcome.reason);
    }
  });

  const ranked = [...tracks].sort(
    (a, b) => matchScore(b, trimmed) - matchScore(a, trimmed),
  );

  return { tracks: ranked, failed };
}
