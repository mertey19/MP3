import { useEffect } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Volume2,
  Volume1,
  VolumeX,
  ListVideo,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { usePlaylistStore } from '../store/playlistStore';
import { useUiStore } from '../store/uiStore';
import { formatTime } from '../utils/formatTime';
import { gradientFor } from '../utils/cover';
import { cn } from '../utils/cn';
import { CoverArt } from './CoverArt';
import { Slider } from './Slider';
import { TrackMenu } from './TrackMenu';

/** Full-screen "now playing" view with large artwork and full controls. */
export function NowPlaying() {
  const open = useUiStore((s) => s.nowPlayingOpen);
  const setNowPlaying = useUiStore((s) => s.setNowPlaying);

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

  const track = queue[currentIndex];
  const upNext = queue[currentIndex + 1];

  const isFavorite = usePlaylistStore((s) =>
    track ? s.favorites.some((t) => t.id === track.id) : false,
  );
  const toggleFavorite = usePlaylistStore((s) => s.toggleFavorite);

  // Close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNowPlaying(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setNowPlaying]);

  // If the queue empties while the view is open, dismiss it.
  useEffect(() => {
    if (open && !track) setNowPlaying(false);
  }, [open, track, setNowPlaying]);

  if (!open || !track) return null;

  const effectiveVolume = isMuted ? 0 : volume;
  const VolumeIcon = effectiveVolume === 0 ? VolumeX : effectiveVolume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="fixed inset-0 z-[45] flex flex-col overflow-hidden animate-fade-in">
      {/* Artwork-derived backdrop */}
      <div className="absolute inset-0 -z-10" style={{ backgroundImage: gradientFor(track.id + track.title) }}>
        {track.artworkUrl && (
          <img
            src={track.artworkUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-125 object-cover opacity-40 blur-3xl"
          />
        )}
        <div className="absolute inset-0 bg-base/85 backdrop-blur-2xl" />
      </div>

      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={() => setNowPlaying(false)}
          aria-label="Tam ekranı kapat"
          className="focus-ring flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-hover hover:text-ink"
        >
          <ChevronDown className="h-6 w-6" />
        </button>
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-soft">
          Şimdi çalıyor
        </span>
        <TrackMenu track={track} align="right" />
      </div>

      {/* Centered content */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7 px-6 pb-8 animate-slide-up">
        <CoverArt
          src={track.artworkUrl}
          seed={track.id + track.title}
          alt={`${track.title} kapağı`}
          className="mx-auto aspect-square w-full max-w-[20rem] rounded-3xl shadow-card ring-1 ring-white/10"
          iconClassName="h-20 w-20"
        />

        {/* Title + like */}
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-bold tracking-tight">{track.title}</h2>
            <p className="truncate text-base text-ink-soft">{track.artist}</p>
            {track.album && <p className="truncate text-sm text-ink-faint">{track.album}</p>}
          </div>
          <button
            type="button"
            onClick={() => toggleFavorite(track)}
            aria-label={isFavorite ? 'Beğeniyi kaldır' : 'Beğen'}
            className={cn(
              'focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition',
              isFavorite ? 'text-brand-soft' : 'text-ink-soft hover:text-ink',
            )}
          >
            <Heart className={cn('h-6 w-6', isFavorite && 'fill-current')} />
          </button>
        </div>

        {/* Seek */}
        <div>
          <Slider
            value={currentTime}
            max={duration || 0}
            step={0.1}
            onChange={seek}
            ariaLabel="İlerleme"
          />
          <div className="mt-1.5 flex justify-between text-xs tabular-nums text-ink-soft">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Transport controls */}
        <div className="flex items-center justify-between">
          <RoundButton label="Karıştır" onClick={toggleShuffle} active={shuffle}>
            <Shuffle className="h-5 w-5" />
          </RoundButton>
          <RoundButton label="Önceki" onClick={() => prev()}>
            <SkipBack className="h-7 w-7 fill-current" />
          </RoundButton>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
            className="focus-ring flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-glow transition hover:scale-105 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-7 w-7 fill-current" />
            ) : (
              <Play className="h-7 w-7 translate-x-[2px] fill-current" />
            )}
          </button>
          <RoundButton label="Sonraki" onClick={() => next()}>
            <SkipForward className="h-7 w-7 fill-current" />
          </RoundButton>
          <RoundButton
            label={`Tekrar: ${repeat}`}
            onClick={cycleRepeat}
            active={repeat !== 'off'}
          >
            {repeat === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
          </RoundButton>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Sesi aç' : 'Sessize al'}
            className="focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:text-ink"
          >
            <VolumeIcon className="h-5 w-5" />
          </button>
          <Slider
            value={effectiveVolume}
            max={1}
            step={0.01}
            onChange={setVolume}
            ariaLabel="Ses düzeyi"
          />
        </div>

        {/* Up next */}
        {upNext && (
          <button
            type="button"
            onClick={() => next()}
            className="focus-ring flex items-center gap-3 rounded-xl border border-surface-border/70 bg-surface-raised/50 px-3 py-2.5 text-left transition hover:bg-surface-raised"
          >
            <ListVideo className="h-4 w-4 shrink-0 text-ink-faint" />
            <CoverArt
              src={upNext.artworkUrl}
              seed={upNext.id + upNext.title}
              className="h-10 w-10 rounded-md"
              iconClassName="h-4 w-4"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                Sıradaki
              </p>
              <p className="truncate text-sm text-ink">{upNext.title}</p>
            </div>
            <span className="truncate text-xs text-ink-soft">{upNext.artist}</span>
          </button>
        )}
      </div>
    </div>
  );
}

interface RoundButtonProps {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: ReactNode;
}

function RoundButton({ label, onClick, active, children }: RoundButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'focus-ring relative flex h-11 w-11 items-center justify-center rounded-full transition hover:scale-105 active:scale-95',
        active ? 'text-brand-soft' : 'text-ink hover:text-ink',
      )}
    >
      {children}
      {active && <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-brand-soft" />}
    </button>
  );
}
