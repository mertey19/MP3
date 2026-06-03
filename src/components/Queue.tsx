import { useState } from 'react';
import { X, Trash2, ListVideo, GripVertical, ChevronUp, ChevronDown } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useUiStore } from '../store/uiStore';
import { CoverArt } from './CoverArt';
import { Equalizer } from './Equalizer';
import { EmptyState } from './EmptyState';
import { cn } from '../utils/cn';
import type { Track } from '../types/Track';

export function Queue() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const jumpTo = usePlayerStore((s) => s.jumpTo);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const toggleQueue = useUiStore((s) => s.toggleQueue);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const current = queue[currentIndex];
  const upNext = queue
    .map((track, index) => ({ track, index }))
    .filter(({ index }) => index > currentIndex);

  return (
    <>
      {/* Backdrop (mobile only) */}
      <div
        className="fixed inset-0 z-20 bg-black/50 md:hidden"
        onClick={toggleQueue}
        aria-hidden="true"
      />

      <aside className="fixed inset-y-0 right-0 z-30 flex w-80 max-w-[85%] shrink-0 flex-col border-l border-surface-border bg-surface md:static md:max-w-none md:bg-surface/40">
        <div className="flex items-center justify-between px-4 py-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink">
            <ListVideo className="h-4 w-4 text-brand-soft" />
            Queue
          </h2>
          <div className="flex items-center gap-1">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={clearQueue}
                aria-label="Clear queue"
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleQueue}
              aria-label="Close queue"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {queue.length === 0 ? (
            <EmptyState icon={ListVideo} title="Queue is empty" description="Play a track to get started." />
          ) : (
            <>
              {current && (
                <div className="mb-4">
                  <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                    Now playing
                  </p>
                  <QueueRow track={current} active playing={isPlaying} onPlay={() => jumpTo(currentIndex)} />
                </div>
              )}

              {upNext.length > 0 && (
                <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                  Next up
                </p>
              )}
              <div className="space-y-0.5">
                {upNext.map(({ track, index }) => (
                  <QueueRow
                    key={`${track.id}-${index}`}
                    track={track}
                    onPlay={() => jumpTo(index)}
                    onRemove={() => removeFromQueue(index)}
                    draggable
                    dragging={draggingIndex === index}
                    dropTarget={dropIndex === index && draggingIndex !== index}
                    onDragStart={() => {
                      setDraggingIndex(index);
                      setDropIndex(index);
                    }}
                    onDragOver={() => {
                      if (draggingIndex !== null && draggingIndex !== index) {
                        setDropIndex(index);
                      }
                    }}
                    onDrop={() => {
                      if (draggingIndex !== null) {
                        reorderQueue(draggingIndex, index);
                      }
                      setDraggingIndex(null);
                      setDropIndex(null);
                    }}
                    onDragEnd={() => {
                      setDraggingIndex(null);
                      setDropIndex(null);
                    }}
                    canMoveUp={index > currentIndex + 1}
                    canMoveDown={index < queue.length - 1}
                    onMoveUp={() => reorderQueue(index, index - 1)}
                    onMoveDown={() => reorderQueue(index, index + 1)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

interface QueueRowProps {
  track: Track;
  active?: boolean;
  playing?: boolean;
  onPlay: () => void;
  onRemove?: () => void;
  draggable?: boolean;
  dragging?: boolean;
  dropTarget?: boolean;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

function QueueRow({
  track,
  active,
  playing,
  onPlay,
  onRemove,
  draggable,
  dragging,
  dropTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: QueueRowProps) {
  return (
    <div
      draggable={draggable}
      onDragStart={(event) => {
        if (!draggable) return;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', track.id);
        onDragStart?.();
      }}
      onDragOver={(event) => {
        if (!draggable) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        onDragOver?.();
      }}
      onDrop={(event) => {
        if (!draggable) return;
        event.preventDefault();
        onDrop?.();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-2 py-2 transition',
        active ? 'bg-surface-hover' : 'hover:bg-surface-raised',
        draggable && 'cursor-grab active:cursor-grabbing',
        dragging && 'opacity-50',
        dropTarget && 'bg-brand/10 ring-1 ring-brand/30',
      )}
    >
      <GripVertical className={cn('h-4 w-4 shrink-0 text-ink-faint/50', draggable && 'text-ink-faint')} />
      <button
        type="button"
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <CoverArt
          src={track.artworkUrl}
          seed={track.id + track.title}
          className="h-10 w-10 rounded-md"
          iconClassName="h-4 w-4"
        />
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-sm font-medium', active ? 'text-brand-soft' : 'text-ink')}>
            {track.title}
          </p>
          <p className="truncate text-xs text-ink-soft">{track.artist}</p>
        </div>
      </button>

      {active && playing ? (
        <Equalizer className="text-brand-soft" />
      ) : (
        onRemove && (
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={!canMoveUp}
              aria-label={`Move ${track.title} earlier`}
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={!canMoveDown}
              aria-label={`Move ${track.title} later`}
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remove from queue"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      )}
    </div>
  );
}
