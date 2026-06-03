import { useRef, useState } from 'react';
import {
  MoreHorizontal,
  ListPlus,
  ListEnd,
  Plus,
  ExternalLink,
  ListMusic,
  Check,
} from 'lucide-react';
import type { Track } from '../types/Track';
import { usePlayerStore } from '../store/playerStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useUiStore } from '../store/uiStore';
import { useClickOutside } from '../hooks/useClickOutside';
import { cn } from '../utils/cn';

interface TrackMenuProps {
  track: Track;
  align?: 'left' | 'right';
}

/** Context menu (•••) with queue + playlist actions for a single track. */
export function TrackMenu({ track, align = 'right' }: TrackMenuProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useClickOutside(containerRef, () => setOpen(false), open);

  function toggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      // Flip the menu above/below the trigger based on available space.
      if (next && triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setOpenUp(window.innerHeight - rect.bottom < 340);
      }
      return next;
    });
  }

  const playNext = usePlayerStore((s) => s.playNext);
  const addToQueue = usePlayerStore((s) => s.addToQueue);
  const playlists = usePlaylistStore((s) => s.playlists);
  const addTrackToPlaylist = usePlaylistStore((s) => s.addTrackToPlaylist);
  const createPlaylist = usePlaylistStore((s) => s.createPlaylist);
  const addToast = useUiStore((s) => s.addToast);

  function close() {
    setOpen(false);
  }

  function handlePlayNext() {
    playNext(track);
    addToast('Added to play next', 'success');
    close();
  }

  function handleAddToQueue() {
    addToQueue(track);
    addToast('Added to queue', 'success');
    close();
  }

  function handleAddToPlaylist(id: string, name: string) {
    const added = addTrackToPlaylist(id, track);
    addToast(added ? `Added to "${name}"` : `Already in "${name}"`, added ? 'success' : 'info');
    close();
  }

  function handleCreateAndAdd() {
    const playlist = createPlaylist(`${track.title.slice(0, 24)}…`);
    addTrackToPlaylist(playlist.id, track);
    addToast(`Created playlist & added track`, 'success');
    close();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggleOpen}
        className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-hover hover:text-ink"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-30 w-60 overflow-hidden rounded-xl border border-surface-border bg-surface-raised p-1.5 shadow-card animate-scale-in',
            openUp ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {track.previewUrl && (
            <>
              <MenuButton icon={ListEnd} label="Play next" onClick={handlePlayNext} />
              <MenuButton icon={ListPlus} label="Add to queue" onClick={handleAddToQueue} />
            </>
          )}

          {track.externalUrl && (
            <MenuButton
              icon={ExternalLink}
              label="Open on platform"
              onClick={() => {
                window.open(track.externalUrl!, '_blank', 'noopener,noreferrer');
                close();
              }}
            />
          )}

          <div className="my-1.5 h-px bg-surface-border" />
          <p className="px-3 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            Add to playlist
          </p>

          <div className="max-h-44 overflow-y-auto">
            {playlists.length === 0 && (
              <p className="px-3 py-2 text-xs text-ink-faint">No playlists yet</p>
            )}
            {playlists.map((pl) => {
              const present = pl.tracks.some((t) => t.id === track.id);
              return (
                <MenuButton
                  key={pl.id}
                  icon={present ? Check : ListMusic}
                  label={pl.name}
                  muted={present}
                  onClick={() => handleAddToPlaylist(pl.id, pl.name)}
                />
              );
            })}
          </div>

          <div className="my-1.5 h-px bg-surface-border" />
          <MenuButton icon={Plus} label="New playlist from track" onClick={handleCreateAndAdd} />
        </div>
      )}
    </div>
  );
}

interface MenuButtonProps {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
  muted?: boolean;
}

function MenuButton({ icon: Icon, label, onClick, muted }: MenuButtonProps) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink transition hover:bg-surface-hover"
    >
      <Icon className={cn('h-4 w-4 shrink-0', muted ? 'text-brand-soft' : 'text-ink-soft')} />
      <span className="truncate">{label}</span>
    </button>
  );
}
