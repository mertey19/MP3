import type { Track } from './Track';

export interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
  /** Unix epoch (ms). */
  createdAt: number;
  /** Unix epoch (ms). */
  updatedAt: number;
}
