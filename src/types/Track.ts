/**
 * The provider a track originates from. Used for badges and de-duplication.
 */
export type TrackSource = 'itunes' | 'local' | 'spotify' | 'youtube' | 'free';

/**
 * How a track can be played:
 * - "preview": an official 30s preview stream (e.g. iTunes) is available in-app.
 * - "local":   a user-provided file played via an object URL.
 * - "embed":   only an official embed/external player is available (no in-app audio).
 */
export type TrackType = 'preview' | 'local' | 'embed';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  /** Cover image URL. Empty string falls back to a generated gradient cover. */
  artworkUrl: string;
  /** Direct, legally streamable audio URL. `null` when only an embed/external link exists. */
  previewUrl: string | null;
  source: TrackSource;
  /** Track length in seconds (0 if unknown until metadata loads). */
  duration: number;
  type: TrackType;
  /** Link to the official platform page (e.g. iTunes/Spotify). `null` if not applicable. */
  externalUrl: string | null;
}
