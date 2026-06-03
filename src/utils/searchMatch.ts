import type { Track } from '../types/Track';

const TR_FOLD: Record<string, string> = {
  ş: 's',
  ç: 'c',
  ğ: 'g',
  ü: 'u',
  ö: 'o',
  ı: 'i',
};

/** Case-insensitive text with Turkish-friendly ASCII folding for fuzzy matching. */
export function foldSearchText(text: string): string {
  let out = text.toLocaleLowerCase('tr');
  for (const [from, to] of Object.entries(TR_FOLD)) {
    out = out.split(from).join(to);
  }
  return out.replace(/[^a-z0-9]+/g, ' ');
}

/** Trim a single-token typo suffix (e.g. motivasyonp → motivasyon). */
export function softenToken(token: string): string {
  const stem = 'motivasyon';
  if (token.startsWith(stem) && token.length > stem.length && token.length <= stem.length + 2) {
    return stem;
  }
  if (token.startsWith('motiv') && token.length >= 8 && token.length <= stem.length + 2) {
    return stem;
  }
  return token;
}

export function tokenizeQuery(query: string): string[] {
  return foldSearchText(query)
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .map(softenToken);
}

export function trackSearchFields(track: Track): string[] {
  return [track.title, track.artist, track.album].filter(Boolean);
}

export function trackSearchBlob(track: Track): string {
  return foldSearchText(trackSearchFields(track).join(' '));
}

/** Higher = better match. Returns 0 when the track does not match the query. */
export function matchScore(track: Track, query: string): number {
  const trimmed = query.trim();
  if (!trimmed) return 0;

  const hay = trackSearchBlob(track);
  const phrase = foldSearchText(trimmed);
  const tokens = tokenizeQuery(trimmed);
  if (!tokens.length) return 0;

  let score = 0;

  if (phrase.length >= 3 && hay.includes(phrase)) {
    score += 40;
  }

  for (const token of tokens) {
    if (hay.includes(token)) {
      score += 15;
      continue;
    }
    // Partial token match (e.g. "motiv" → "motivasyon")
    if (token.length >= 3 && [...hay.split(/\s+/)].some((word) => word.includes(token) || token.includes(word))) {
      score += 8;
    }
  }

  const artist = foldSearchText(track.artist);
  const title = foldSearchText(track.title);
  if (tokens[0] && (artist.includes(tokens[0]) || title.includes(tokens[0]))) {
    score += 5;
  }

  if (tokens.length === 1 && title === tokens[0]) {
    score += 25;
  }

  if (tokens.length >= 2 && tokens.every((token) => artist.includes(token) || title.includes(token))) {
    score += 20;
  }

  return score;
}

export function filterAndRankTracks(tracks: Track[], query: string, minScore = 8): Track[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const scored = tracks
    .map((track) => ({ track, score: matchScore(track, trimmed) }))
    .filter((row) => row.score >= minScore)
    .sort((a, b) => b.score - a.score);

  if (scored.length) return scored.map((row) => row.track);

  const tokens = tokenizeQuery(trimmed);
  if (tokens.length === 0) return [];

  return tracks
    .filter((track) => {
      const hay = trackSearchBlob(track);
      return tokens.some((token) => hay.includes(token));
    })
    .sort((a, b) => matchScore(b, trimmed) - matchScore(a, trimmed));
}

export function looksTurkish(query: string): boolean {
  return /[çğıöşüÇĞİÖŞÜ]/.test(query);
}
