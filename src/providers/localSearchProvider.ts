import type { MusicProvider } from './musicProvider';
import { useLocalStore } from '../store/localStore';
import { filterAndRankTracks } from '../utils/searchMatch';

/** Search tracks the user added under Local Files (same session). */
export const localSearchProvider: MusicProvider = {
  id: 'local',
  name: 'Your files',
  async search(query) {
    const tracks = useLocalStore.getState().localTracks;
    return filterAndRankTracks(tracks, query);
  },
};
