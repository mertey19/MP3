import type { ReactNode } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Volume1,
  VolumeX,
  Heart,
  ListVideo,
  Music2,
  ChevronUp,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useUiStore } from '../store/uiStore';
import { formatTime } from '../utils/formatTime';
import { cn } from '../utils/cn';
import { CoverArt } from './CoverArt';
import { Slider } from './Slider';

export function PlayerBar() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const repeat = usePlayerStore((s) => s.repeat);
  const shuffle = usePlayerStore((s) => s.shuffle);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);

  const queueOpen = useUiStore((s) => s.queueOpen);
  const toggleQueue = useUiStore((s) => s.toggleQueue);
  const setNowPlaying = useUiStore((s) => s.setNowPlaying);

  const track = queue[currentIndex];
  const isFavorite = usePlaylistStore((s) => (track ? s.favorites.some((t) => t.id === track.id) : false));
  const toggleFavorite = usePlaylistStore((s) => s.toggleFavorite);

  const hasTrack = Boolean(track);
  const effectiveVolume = isMuted ? 0 : volume;
  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <footer className="relative z-10 border-t border-surface-border bg-surface/85 backdrop-blur-xl">
      {/* Mobile progress line */}
      <div className="md:hidden">
        <Slider
          value={currentTime}
          max={duration || 0}
          step={0.1}
          onChange={seek}
          disabled={!hasTrack}
          ariaLabel="Seek"
          className="!h-1 rounded-none"
        />
      </div>

      <div className="grid grid-cols-[1fr_auto] items-center gap-3 px-3 py-2.5 md:grid-cols-3 md:px-4 md:py-3">
        {/* Track info */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => hasTrack && setNowPlaying(true)}
            disabled={!hasTrack}
            aria-label="Tam ekran oynatıcıyı aç"
            className="focus-ring group flex min-w-0 items-center gap-3 rounded-lg text-left disabled:cursor-default"
          >
            {hasTrack ? (
              <div className="relative shrink-0">
                <CoverArt
                  src={track.artworkUrl}
                  seed={track.id + track.title}
                  className="h-12 w-12 rounded-lg"
                  iconClassName="h-5 w-5"
                />
                <span className="absolute inset-0 hidden items-center justify-center rounded-lg bg-black/45 group-hover:flex">
                  <ChevronUp className="h-5 w-5 text-white" />
                </span>
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-hover">
                <Music2 className="h-5 w-5 text-ink-faint" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                {hasTrack ? track.title : 'Çalan parça yok'}
              </p>
              <p className="truncate text-xs text-ink-soft">
                {hasTrack ? track.artist : 'Bir şey arayıp oynatın'}
              </p>
            </div>
          </button>
          {hasTrack && (
            <button
              type="button"
              onClick={() => toggleFavorite(track)}
              aria-label={isFavorite ? 'Unlike' : 'Like'}
              className={cn(
                'focus-ring ml-1 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full transition sm:flex',
                isFavorite ? 'text-brand-soft' : 'text-ink-faint hover:text-ink',
              )}
            >
              <Heart className={cn('h-[18px] w-[18px]', isFavorite && 'fill-current')} />
            </button>
          )}
        </div>

        {/* Center controls */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1 md:gap-2">
            <ControlButton
              label="Shuffle"
              onClick={toggleShuffle}
              active={shuffle}
              className="hidden sm:flex"
            >
              <Shuffle className="h-[18px] w-[18px]" />
            </ControlButton>

            <ControlButton label="Previous" onClick={() => prev()} disabled={!hasTrack}>
              <SkipBack className="h-5 w-5 fill-current" />
            </ControlButton>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!hasTrack}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="focus-ring flex h-11 w-11 items-center justify-center rounded-full bg-white text-black transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 translate-x-[1px] fill-current" />
              )}
            </button>

            <ControlButton label="Next" onClick={() => next()} disabled={!hasTrack}>
              <SkipForward className="h-5 w-5 fill-current" />
            </ControlButton>

            <ControlButton
              label={`Repeat: ${repeat}`}
              onClick={cycleRepeat}
              active={repeat !== 'off'}
              className="hidden sm:flex"
            >
              {repeat === 'one' ? (
                <Repeat1 className="h-[18px] w-[18px]" />
              ) : (
                <Repeat className="h-[18px] w-[18px]" />
              )}
            </ControlButton>
          </div>

          {/* Desktop seek bar */}
          <div className="hidden w-full items-center gap-2 md:flex">
            <span className="w-10 text-right text-[11px] tabular-nums text-ink-soft">
              {formatTime(currentTime)}
            </span>
            <Slider
              value={currentTime}
              max={duration || 0}
              step={0.1}
              onChange={seek}
              disabled={!hasTrack}
              ariaLabel="Seek"
            />
            <span className="w-10 text-[11px] tabular-nums text-ink-soft">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center justify-end gap-1 md:gap-2">
          <ControlButton
            label="Queue"
            onClick={toggleQueue}
            active={queueOpen}
            className="hidden sm:flex"
          >
            <ListVideo className="h-[18px] w-[18px]" />
          </ControlButton>

          {/* Play/pause shortcut on mobile (since center is hidden-ish on xs) */}
          <button
            type="button"
            onClick={togglePlay}
            disabled={!hasTrack}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition active:scale-95 disabled:opacity-40 sm:hidden"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-current" />
            )}
          </button>

          <div className="hidden items-center gap-1.5 md:flex">
            <ControlButton label={isMuted ? 'Unmute' : 'Mute'} onClick={toggleMute}>
              <VolumeIcon className="h-[18px] w-[18px]" />
            </ControlButton>
            <Slider
              value={effectiveVolume}
              max={1}
              step={0.01}
              onChange={setVolume}
              ariaLabel="Volume"
              className="w-24"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}

interface ControlButtonProps {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

function ControlButton({ label, onClick, active, disabled, className, children }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'focus-ring relative flex h-9 w-9 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40',
        active ? 'text-brand-soft' : 'text-ink-soft hover:text-ink',
        className,
      )}
    >
      {children}
      {active && <span className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-brand-soft" />}
    </button>
  );
}
