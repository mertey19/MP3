import { Play, Trash2, HardDrive, Info } from 'lucide-react';
import { useLocalStore } from '../store/localStore';
import { usePlayerStore } from '../store/playerStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useUiStore } from '../store/uiStore';
import { LocalFileUploader } from './LocalFileUploader';
import { TrackCard } from './TrackCard';

export function LocalFilesView() {
  const localTracks = useLocalStore((s) => s.localTracks);
  const addLocalTracks = useLocalStore((s) => s.addLocalTracks);
  const removeLocalTrack = useLocalStore((s) => s.removeLocalTrack);
  const clearLocalTracks = useLocalStore((s) => s.clearLocalTracks);

  const playQueue = usePlayerStore((s) => s.playQueue);
  const removeTracksFromQueue = usePlayerStore((s) => s.removeTracksById);
  const removeTracksFromLibrary = usePlaylistStore((s) => s.removeTracksById);
  const addToast = useUiStore((s) => s.addToast);

  function removeEverywhere(trackIds: string[]) {
    removeTracksFromQueue(trackIds);
    removeTracksFromLibrary(trackIds);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 sm:px-6">
      <header className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
          <HardDrive className="h-6 w-6 text-brand-soft" />
          Local Files
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          Play audio straight from your device. Files never leave your computer.
        </p>
      </header>

      <div className="mb-6">
        <LocalFileUploader
          onAdd={(tracks) => {
            addLocalTracks(tracks);
            addToast(`Added ${tracks.length} local file${tracks.length === 1 ? '' : 's'}`, 'success');
          }}
          onError={(message) => addToast(message, 'error')}
        />
      </div>

      <div className="mb-4 flex items-start gap-2 rounded-xl bg-surface-raised/60 px-3 py-2.5 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
        <span>
          Local files are kept for this session only and are cleared when you reload the page.
        </span>
      </div>

      {localTracks.length > 0 && (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-ink-soft">
              {localTracks.length} file{localTracks.length === 1 ? '' : 's'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playQueue(localTracks, 0)}
                className="focus-ring inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong"
              >
                <Play className="h-4 w-4 fill-current" />
                Play all
              </button>
              <button
                type="button"
                onClick={() => {
                  removeEverywhere(localTracks.map((track) => track.id));
                  clearLocalTracks();
                  addToast('Cleared local files', 'info');
                }}
                className="focus-ring inline-flex items-center gap-2 rounded-full border border-surface-border px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-surface-hover hover:text-ink"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {localTracks.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                queue={localTracks}
                onRemove={() => {
                  removeEverywhere([track.id]);
                  removeLocalTrack(track.id);
                  addToast('Removed local file', 'info');
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
