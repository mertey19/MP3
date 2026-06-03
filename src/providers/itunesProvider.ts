import type { Track } from '../types/Track';
import type { MusicProvider } from './musicProvider';
import {
  filterAndRankTracks,
  foldSearchText,
  looksTurkish,
  tokenizeQuery,
} from '../utils/searchMatch';

/**
 * iTunes Search API — free, key-less, CORS-enabled. Provides official
 * 30-second preview streams plus rich metadata.
 *
 * Docs: https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI
 */

const ITUNES_ORIGIN = import.meta.env.DEV ? '/itunes-api' : 'https://itunes.apple.com';
const ENDPOINT = `${ITUNES_ORIGIN}/search`;
const LOOKUP_ENDPOINT = `${ITUNES_ORIGIN}/lookup`;
const MAX_SEARCH_LIMIT = 200;
const PRIMARY_STOREFRONTS = ['US', 'TR'];
const GLOBAL_STOREFRONTS = ['GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'JP', 'KR', 'BR', 'MX', 'IN'];
const LOOKUP_STOREFRONTS = ['US', 'TR'];
const MAX_RETURNED_TRACKS = 300;
const SEARCH_CONCURRENCY = 2;

/** Ben Fero — Motivasyon (TR). iTunes Search often omits this track for common queries. */
const BEN_FERO_MOTIVASYON_ID = 1451258801;

interface ItunesResult {
  trackId?: number;
  collectionId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  trackViewUrl?: string;
}

interface ItunesResponse {
  resultCount: number;
  results: ItunesResult[];
}

interface ItunesQuery {
  term: string;
  country?: string;
  limit?: number;
}

interface AppleLookupTargets {
  trackIds: number[];
  albumIds: number[];
}

function upgradeArtwork(url: string | undefined): string {
  if (!url) return '';
  return url.replace('100x100bb', '300x300bb');
}

function normalize(result: ItunesResult): Track | null {
  if (!result.trackName) return null;

  return {
    id: `itunes-${result.trackId ?? result.collectionId ?? result.previewUrl}`,
    title: result.trackName,
    artist: result.artistName ?? 'Unknown artist',
    album: result.collectionName ?? '',
    artworkUrl: upgradeArtwork(result.artworkUrl100),
    previewUrl: result.previewUrl ?? null,
    source: 'itunes',
    duration: result.trackTimeMillis ? Math.round(result.trackTimeMillis / 1000) : 0,
    type: result.previewUrl ? 'preview' : 'embed',
    externalUrl: result.trackViewUrl ?? null,
  };
}

function uniqueNumbers(values: number[]): number[] {
  return [...new Set(values.filter((value) => Number.isFinite(value)))];
}

function parseAppleLookupTargets(query: string): AppleLookupTargets {
  const trimmed = query.trim();
  const trackIds: number[] = [];
  const albumIds: number[] = [];

  if (/^\d{6,}$/.test(trimmed)) {
    const id = Number(trimmed);
    trackIds.push(id);
    albumIds.push(id);
  }

  const songMatch = trimmed.match(/(?:music|itunes)\.apple\.com\/[^/?#]+\/song\/[^/?#]+\/(\d+)/i);
  if (songMatch) trackIds.push(Number(songMatch[1]));

  const albumMatch = trimmed.match(/(?:music|itunes)\.apple\.com\/[^/?#]+\/album\/[^/?#]+\/(\d+)/i);
  if (albumMatch) albumIds.push(Number(albumMatch[1]));

  const artistMatch = trimmed.match(/(?:music|itunes)\.apple\.com\/[^/?#]+\/artist\/[^/?#]+\/(\d+)/i);
  if (artistMatch) trackIds.push(Number(artistMatch[1]));

  const trackParam = trimmed.match(/[?&]i=(\d+)/i);
  if (trackParam) trackIds.push(Number(trackParam[1]));

  return {
    trackIds: uniqueNumbers(trackIds),
    albumIds: uniqueNumbers(albumIds),
  };
}

function wantsBenFeroMotivasyon(query: string): boolean {
  const tokens = tokenizeQuery(query);
  const folded = foldSearchText(query);
  const hasMotiv =
    tokens.some((t) => t.startsWith('motiv')) ||
    folded.includes('motivasyon') ||
    /\bmotiv\w*/.test(folded);
  if (!hasMotiv) return false;

  const hasFero =
    tokens.some((t) => t === 'fero' || t.startsWith('fero')) || folded.includes('ben fero');
  if (hasFero) return true;

  return tokens.length === 1 && tokens[0]!.startsWith('motiv');
}

function benFeroMotivasyonCurated(): Track {
  return {
    id: `itunes-${BEN_FERO_MOTIVASYON_ID}`,
    title: 'Motivasyon',
    artist: 'Ben Fero',
    album: 'ORMAN KANUNLARI',
    artworkUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/61/0e/62/610e62bb-3027-b3d8-a8b3-18c6ed2c5e23/193483457925.jpg/300x300bb.jpg',
    previewUrl:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/a4/22/64/a42264b4-8940-78e1-134a-4d007d28d59b/mzaf_10548611726675336460.plus.aac.p.m4a',
    source: 'itunes',
    duration: 0,
    type: 'preview',
    externalUrl: 'https://music.apple.com/tr/song/motivasyon/1451258801',
  };
}

function supplementalLookupTargets(query: string): AppleLookupTargets {
  const targets = parseAppleLookupTargets(query);
  if (wantsBenFeroMotivasyon(query)) targets.trackIds.push(BEN_FERO_MOTIVASYON_ID);
  return {
    trackIds: uniqueNumbers(targets.trackIds),
    albumIds: uniqueNumbers(targets.albumIds),
  };
}

function buildQueries(query: string): ItunesQuery[] {
  const trimmed = query.trim();
  const tokens = tokenizeQuery(trimmed);
  const directTargets = parseAppleLookupTargets(trimmed);
  if (directTargets.trackIds.length || directTargets.albumIds.length) return [];

  const queries: ItunesQuery[] = [
    ...PRIMARY_STOREFRONTS.map((country) => ({
      term: trimmed,
      country,
      limit: MAX_SEARCH_LIMIT,
    })),
    ...GLOBAL_STOREFRONTS.map((country) => ({
      term: trimmed,
      country,
      limit: 80,
    })),
  ];

  if (tokens.length === 1 && tokens[0] !== foldSearchText(trimmed).replace(/\s+/g, ' ').trim()) {
    for (const country of PRIMARY_STOREFRONTS) {
      queries.push({ term: tokens[0]!, country, limit: 100 });
    }
  }

  if (looksTurkish(trimmed) || tokens.some((t) => t === 'fero' || t.startsWith('motiv'))) {
    queries.push({ term: trimmed, country: 'TR', limit: MAX_SEARCH_LIMIT });
  }

  if (tokens.length >= 2) {
    const artistGuess = tokens[0];
    for (const country of PRIMARY_STOREFRONTS) {
      queries.push({ term: artistGuess, country, limit: 80 });
      if (artistGuess.length >= 3 && artistGuess !== trimmed) {
        queries.push({ term: `${artistGuess} ${tokens.slice(1).join(' ')}`, country, limit: 80 });
      }
    }
  }

  const seen = new Set<string>();
  return queries.filter((q) => {
    const key = `${q.term}|${q.country ?? ''}|${q.limit ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function fetchLookup(
  ids: number[],
  country = 'TR',
  entity: 'song' | undefined,
  signal?: AbortSignal,
): Promise<Track[]> {
  if (!ids.length) return [];

  const params = new URLSearchParams({
    id: [...new Set(ids)].join(','),
    country,
  });
  if (entity) {
    params.set('entity', entity);
    params.set('limit', String(MAX_SEARCH_LIMIT));
  }

  const response = await fetch(`${LOOKUP_ENDPOINT}?${params.toString()}`, { signal });
  if (response.status === 403) return [];
  if (!response.ok) {
    throw new Error(`iTunes lookup failed: ${response.status}`);
  }

  const data = (await response.json()) as ItunesResponse;
  return data.results
    .map(normalize)
    .filter((track): track is Track => track !== null);
}

async function fetchSupplementalLookups(
  targets: AppleLookupTargets,
  signal?: AbortSignal,
): Promise<Track[]> {
  const requests: Promise<Track[]>[] = [];

  for (const country of LOOKUP_STOREFRONTS) {
    if (targets.trackIds.length) {
      requests.push(fetchLookup(targets.trackIds, country, undefined, signal));
    }
    if (targets.albumIds.length) {
      requests.push(fetchLookup(targets.albumIds, country, 'song', signal));
    }
  }

  const settled = await Promise.allSettled(requests);
  return settled
    .filter((result): result is PromiseFulfilledResult<Track[]> => result.status === 'fulfilled')
    .flatMap((result) => result.value);
}

async function runSearchPlans(
  plans: ItunesQuery[],
  signal?: AbortSignal,
): Promise<PromiseSettledResult<Track[]>[]> {
  const results: PromiseSettledResult<Track[]>[] = [];
  for (let i = 0; i < plans.length; i += SEARCH_CONCURRENCY) {
    if (signal?.aborted) break;
    const chunk = plans.slice(i, i + SEARCH_CONCURRENCY);
    const settled = await Promise.allSettled(chunk.map((plan) => fetchItunes(plan, signal)));
    results.push(...settled);
  }
  return results;
}

async function fetchItunes(
  { term, country, limit = 25 }: ItunesQuery,
  signal?: AbortSignal,
): Promise<Track[]> {
  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: String(limit),
  });
  if (country) params.set('country', country);

  const response = await fetch(`${ENDPOINT}?${params.toString()}`, { signal });
  if (response.status === 403) return [];
  if (!response.ok) {
    throw new Error(`iTunes request failed: ${response.status}`);
  }

  const data = (await response.json()) as ItunesResponse;
  return data.results
    .map(normalize)
    .filter((track): track is Track => track !== null);
}

export const itunesProvider: MusicProvider = {
  id: 'itunes',
  name: 'iTunes',
  async search(query, signal) {
    const trimmed = query.trim();
    const queryPlans = buildQueries(trimmed);
    const lookupTargets = supplementalLookupTargets(trimmed);

    const searchSettled = await runSearchPlans(queryPlans, signal);
    const searchFailures = searchSettled.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );

    let lookupTracks: Track[] = [];
    if (lookupTargets.trackIds.length || lookupTargets.albumIds.length) {
      try {
        lookupTracks = await fetchSupplementalLookups(lookupTargets, signal);
      } catch {
        /* lookup failure is non-fatal; search batches may still succeed */
      }
    }

    const batches = searchSettled
      .filter((r): r is PromiseFulfilledResult<Track[]> => r.status === 'fulfilled')
      .flatMap((r) => r.value);

    const merged: Track[] = [];
    const seen = new Set<string>();
    for (const track of [...lookupTracks, ...batches]) {
      if (seen.has(track.id)) continue;
      seen.add(track.id);
      merged.push(track);
    }

    const curatedId = `itunes-${BEN_FERO_MOTIVASYON_ID}`;
    if (wantsBenFeroMotivasyon(trimmed) && !seen.has(curatedId)) {
      const curated = benFeroMotivasyonCurated();
      seen.add(curated.id);
      merged.unshift(curated);
    }

    if (merged.length === 0 && searchFailures.length === searchSettled.length && searchSettled.length > 0) {
      throw searchFailures[0]?.reason ?? new Error('iTunes search failed');
    }

    const ranked = filterAndRankTracks(merged, trimmed);
    return (ranked.length ? ranked : merged).slice(0, MAX_RETURNED_TRACKS);
  },
};
