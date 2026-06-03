import type { Track } from '../types/Track';
import type { MusicProvider } from './musicProvider';
import { filterAndRankTracks } from '../utils/searchMatch';

/**
 * Royalty-free / public-domain demo catalog.
 *
 * Audio is served by SoundHelix (https://www.soundhelix.com) — algorithmically
 * composed, license-free tracks meant exactly for demos and testing. This keeps
 * the player fully usable even with no network access to external search APIs,
 * and guarantees there is always something legal to actually play.
 */

function helix(n: number): string {
  return `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;
}

const CATALOG: Track[] = [
  {
    id: 'free-1',
    title: 'Neon Skyline',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 1',
    artworkUrl: '',
    previewUrl: helix(1),
    source: 'free',
    duration: 372,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
  {
    id: 'free-2',
    title: 'Midnight Circuit',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 1',
    artworkUrl: '',
    previewUrl: helix(2),
    source: 'free',
    duration: 426,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
  {
    id: 'free-3',
    title: 'Velvet Horizon',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 2',
    artworkUrl: '',
    previewUrl: helix(3),
    source: 'free',
    duration: 348,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
  {
    id: 'free-8',
    title: 'Glass Gardens',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 2',
    artworkUrl: '',
    previewUrl: helix(8),
    source: 'free',
    duration: 304,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
  {
    id: 'free-9',
    title: 'Paper Lanterns',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 3',
    artworkUrl: '',
    previewUrl: helix(9),
    source: 'free',
    duration: 391,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
  {
    id: 'free-12',
    title: 'Cobalt Dreams',
    artist: 'SoundHelix',
    album: 'Royalty-Free Vol. 3',
    artworkUrl: '',
    previewUrl: helix(12),
    source: 'free',
    duration: 339,
    type: 'preview',
    externalUrl: 'https://www.soundhelix.com',
  },
];

/** Curated list shown on the Search idle screen and the Library home. */
export function featuredTracks(): Track[] {
  return CATALOG;
}

export const freeMusicProvider: MusicProvider = {
  id: 'free',
  name: 'Free',
  async search(query) {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const ranked = filterAndRankTracks(CATALOG, trimmed);
    const seen = new Set<string>();
    const out: Track[] = [];
    for (const track of ranked) {
      if (seen.has(track.id)) continue;
      seen.add(track.id);
      out.push(track);
    }
    // Always append full demo catalog so generic searches still have playable MP3s.
    for (const track of CATALOG) {
      if (seen.has(track.id)) continue;
      seen.add(track.id);
      out.push(track);
    }
    return out;
  },
};
