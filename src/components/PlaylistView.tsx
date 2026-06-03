import { useEffect, useRef, useState } from 'react';
import { Play, Pencil, Trash2, Check, X, ListMusic, Music2 } from 'lucide-react';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { useUiStore } from '../store/uiStore';
import { gradientFor } from '../utils/cover';
import { formatTime } from '../utils/formatTime';
import { TrackCard } from './TrackCard';
import { EmptyState } from './EmptyState';

export function PlaylistView() {
  const activePlaylistId = useUiStore((s) => s.activePlaylistId);
  const navigate = useUiStore((s) => s.navigate);
  const addToast = useUiStore((s) => s.addToast);

  const playlist = usePlaylistStore((s) => s.playlists.find((p) => p.id === activePlaylistId));
  const renamePlaylist = usePlaylistStore((s) => s.renamePlaylist);
  const deletePlaylist = usePlaylistStore((s) => s.deletePlaylist);
  const removeTrackFromPlaylist = usePlaylistStore((s) => s.removeTrackFromPlaylist);
  const playQueue = usePlayerStore((s) => s.playQueue);

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // Reset transient UI when switching playlists.
  useEffect(() => {
    setEditing(false);
    setConfirmDelete(false);
  }, [activePlaylistId]);

  if (!playlist) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        <EmptyState
          icon={ListMusic}
          title="Playlist not found"
          description="It may have been deleted."
          action={
            <button
              type="button"
              onClick={() => navigate('library')}
              className="focus-ring rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              Go to Library
            </button>
          }
        />
      </div>
    );
  }

  const totalDuration = playlist.tracks.reduce((sum, t) => sum + (t.duration || 0), 0);

  function startEditing() {
    setDraftName(playlist!.name);
    setEditing(true);
  }

  function saveName() {
    renamePlaylist(playlist!.id, draftName);
    setEditing(false);
  }

  function handleDelete() {
    deletePlaylist(playlist!.id);
    addToast('Playlist deleted', 'success');
    navigate('library');
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 sm:px-6">
      {/* Header */}
      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end">
        <div
          className="flex h-36 w-36 shrink-0 items-center justify-center self-center rounded-2xl shadow-card sm:self-auto"
          style={{ backgroundImage: gradientFor(playlist.id) }}
        >
          <Music2 className="h-14 w-14 text-white/90" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Playlist</p>

          {editing ? (
            <div className="mt-1 flex items-center gap-2">
              <input
                ref={inputRef}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveName();
                  if (e.key === 'Escape') setEditing(false);
                }}
                maxLength={60}
                className="focus-ring w-full max-w-md rounded-lg border border-surface-border bg-surface-raised px-3 py-2 text-2xl font-bold text-ink"
              />
              <button
                type="button"
                onClick={saveName}
                aria-label="Save name"
                className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-strong"
              >
                <Check className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cancel"
                className="focus-ring flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-surface-hover"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <h1 className="mt-1 break-words text-3xl font-bold tracking-tight sm:text-4xl">
              {playlist.name}
            </h1>
          )}

          <p className="mt-2 text-sm text-ink-soft">
            {playlist.tracks.length} track{playlist.tracks.length === 1 ? '' : 's'}
            {totalDuration > 0 && <> · {formatTime(totalDuration)}</>}
          </p>
        </div>
      </header>

      {/* Actions */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={playlist.tracks.length === 0}
          onClick={() => playQueue(playlist.tracks, 0)}
          className="focus-ring inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          Play
        </button>

        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-surface-border px-4 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-surface-hover hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
            Rename
          </button>
        )}

        {confirmDelete ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface-raised px-2 py-1.5">
            <span className="pl-2 text-sm text-ink-soft">Delete?</span>
            <button
              type="button"
              onClick={handleDelete}
              className="focus-ring rounded-full bg-red-500/90 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
            >
              Yes, delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="focus-ring rounded-full px-3 py-1.5 text-sm text-ink-soft hover:bg-surface-hover"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-surface-border px-4 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-surface-hover hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        )}
      </div>

      {/* Tracks */}
      {playlist.tracks.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="This playlist is empty"
          description="Find songs in Search and use the ••• menu to add them here."
          action={
            <button
              type="button"
              onClick={() => navigate('search')}
              className="focus-ring rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              Find songs
            </button>
          }
        />
      ) : (
        <div className="space-y-1">
          {playlist.tracks.map((track, i) => (
            <TrackCard
              key={track.id}
              track={track}
              queue={playlist.tracks}
              index={i + 1}
              onRemove={() => {
                removeTrackFromPlaylist(playlist.id, track.id);
                addToast('Removed from playlist', 'info');
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
