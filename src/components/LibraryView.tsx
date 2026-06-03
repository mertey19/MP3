import type { ReactNode } from 'react';
import { Heart, Clock, Play, Sparkles } from 'lucide-react';
import type { Track } from '../types/Track';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { useUiStore } from '../store/uiStore';
import { TrackCard } from './TrackCard';
import { EmptyState } from './EmptyState';

export function LibraryView() {
  const favorites = usePlaylistStore((s) => s.favorites);
  const recent = usePlaylistStore((s) => s.recent);
  const playQueue = usePlayerStore((s) => s.playQueue);
  const navigate = useUiStore((s) => s.navigate);

  const hasContent = favorites.length > 0 || recent.length > 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Your Library</h1>

      {!hasContent ? (
        <EmptyState
          icon={Sparkles}
          title="Your library is empty"
          description="Like songs and play tracks to build up your liked songs and recently played lists."
          action={
            <button
              type="button"
              onClick={() => navigate('search')}
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong"
            >
              Browse music
            </button>
          }
        />
      ) : (
        <div className="space-y-10">
          <Section
            icon={<Heart className="h-4 w-4 text-brand-soft" />}
            title="Liked Songs"
            count={favorites.length}
            tracks={favorites}
            onPlayAll={favorites.length ? () => playQueue(favorites, 0) : undefined}
          />
          <Section
            icon={<Clock className="h-4 w-4 text-brand-soft" />}
            title="Recently Played"
            count={recent.length}
            tracks={recent}
            onPlayAll={recent.length ? () => playQueue(recent, 0) : undefined}
          />
        </div>
      )}
    </div>
  );
}

interface SectionProps {
  icon: ReactNode;
  title: string;
  count: number;
  tracks: Track[];
  onPlayAll?: () => void;
}

function Section({ icon, title, count, tracks, onPlayAll }: SectionProps) {
  if (tracks.length === 0) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-lg font-semibold">{title}</h2>
          <span className="text-sm text-ink-faint">{count}</span>
        </div>
        {onPlayAll && (
          <button
            type="button"
            onClick={onPlayAll}
            className="focus-ring inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft transition hover:bg-surface-hover hover:text-ink"
          >
            <Play className="h-4 w-4 fill-current" />
            Play
          </button>
        )}
      </div>
      <div className="space-y-1">
        {tracks.map((track) => (
          <TrackCard key={track.id} track={track} queue={tracks} />
        ))}
      </div>
    </section>
  );
}
