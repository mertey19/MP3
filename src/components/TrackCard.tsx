import { Play, Heart, ExternalLink, Trash2 } from 'lucide-react';
import type { Track, TrackSource } from '../types/Track';
import { usePlayerStore } from '../store/playerStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useUiStore } from '../store/uiStore';
import { formatTime } from '../utils/formatTime';
import { cn } from '../utils/cn';
import { CoverArt } from './CoverArt';
import { TrackMenu } from './TrackMenu';
import { Equalizer } from './Equalizer';

interface TrackCardProps {
  track: Track;
  /** Context queue to load when this track is played. Defaults to the track alone. */
  queue?: Track[];
  /** 1-based position label (optional). */
  index?: number;
  /** When provided, shows a remove action (used inside playlists/queue). */
  onRemove?: () => void;
}

const SOURCE_LABEL: Record<TrackSource, string> = {
  itunes: 'iTunes',
  local: 'Local',
  free: 'Free',
  spotify: 'Spotify',
  youtube: 'YouTube',
};

export function TrackCard({ track, queue, index, onRemove }: TrackCardProps) {
  const currentId = usePlayerStore((s) => s.queue[s.currentIndex]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playNow = usePlayerStore((s) => s.playNow);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const isFavorite = usePlaylistStore((s) => s.favorites.some((t) => t.id === track.id));
  const toggleFavorite = usePlaylistStore((s) => s.toggleFavorite);
  const addToast = useUiStore((s) => s.addToast);

  const isCurrent = currentId === track.id;
  const isActive = isCurrent && isPlaying;
  const playable = Boolean(track.previewUrl);

  function handlePlay() {
    if (!playable) {
      if (track.externalUrl) {
        window.open(track.externalUrl, '_blank', 'noopener,noreferrer');
      } else {
        addToast('No in-app preview available for this track', 'info');
      }
      return;
    }
    if (isCurrent) togglePlay();
    else playNow(track, queue && queue.length ? queue : [track]);
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-3 rounded-xl px-2.5 py-2 transition sm:gap-4 sm:px-3',
        isCurrent ? 'bg-surface-hover/70' : 'hover:bg-surface-raised',
      )}
    >
      {/* Cover + play overlay */}
      <div className="relative">
        <CoverArt
          src={track.artworkUrl}
          seed={track.id + track.title}
          alt={`${track.title} cover`}
          className="h-12 w-12 rounded-lg"
          iconClassName="h-5 w-5"
        />
        <button
          type="button"
          onClick={handlePlay}
          aria-label={isActive ? `Pause ${track.title}` : `Play ${track.title}`}
          className={cn(
            'absolute inset-0 flex items-center justify-center rounded-lg bg-black/55 text-white transition',
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          {isActive ? (
            <Equalizer />
          ) : playable ? (
            <Play className="h-5 w-5 fill-current" />
          ) : (
            <ExternalLink className="h-4 w-4" />
          )}
        </button>
        {index !== undefined && (
          <span className="pointer-events-none absolute -left-6 top-1/2 hidden w-5 -translate-y-1/2 text-right text-xs tabular-nums text-ink-faint group-hover:opacity-0 md:inline">
            {index}
          </span>
        )}
      </div>

      {/* Title + artist */}
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', isCurrent ? 'text-brand-soft' : 'text-ink')}>
          {track.title}
        </p>
        <p className="truncate text-xs text-ink-soft">{track.artist}</p>
      </div>

      {/* Album (desktop only) */}
      <p className="hidden min-w-0 flex-1 truncate text-xs text-ink-soft lg:block">{track.album}</p>

      {/* Badges */}
      <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
        {track.source === 'itunes' && track.previewUrl && (
          <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-soft">
            Preview
          </span>
        )}
        {track.source === 'itunes' && !track.previewUrl && track.externalUrl && (
          <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
            Open
          </span>
        )}
        <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[10px] font-medium text-ink-soft">
          {SOURCE_LABEL[track.source]}
        </span>
      </div>

      {/* Like */}
      <button
        type="button"
        onClick={() => toggleFavorite(track)}
        aria-label={isFavorite ? 'Remove from liked songs' : 'Add to liked songs'}
        className={cn(
          'focus-ring flex h-9 w-9 items-center justify-center rounded-full transition',
          isFavorite
            ? 'text-brand-soft'
            : 'text-ink-faint opacity-0 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        <Heart className={cn('h-[18px] w-[18px]', isFavorite && 'fill-current')} />
      </button>

      {/* Duration */}
      <span className="w-10 shrink-0 text-right text-xs tabular-nums text-ink-soft">
        {track.duration ? formatTime(track.duration) : '--:--'}
      </span>

      {/* Remove (in playlist/queue context) or menu */}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove track"
          className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink"
        >
          <Trash2 className="h-[18px] w-[18px]" />
        </button>
      ) : (
        <TrackMenu track={track} />
      )}
    </div>
  );
}
