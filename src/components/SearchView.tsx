import { useEffect, useMemo, useState } from 'react';
import { SearchX, AlertCircle, Sparkles, Play, Music4, WifiOff } from 'lucide-react';
import type { Track } from '../types/Track';
import { searchAllProviders } from '../providers/musicProvider';
import { featuredTracks } from '../providers/mockProvider';
import { usePlayerStore } from '../store/playerStore';
import { useDebounce } from '../hooks/useDebounce';
import { SearchBar } from './SearchBar';
import { TrackCard } from './TrackCard';
import { SkeletonList } from './SkeletonCard';
import { EmptyState } from './EmptyState';

type Status = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export function SearchView() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Track[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const debouncedQuery = useDebounce(query, 400);

  const playQueue = usePlayerStore((s) => s.playQueue);
  const featured = useMemo(() => featuredTracks(), []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults([]);
      setFailed([]);
      setStatus('idle');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');

    searchAllProviders(trimmed, controller.signal)
      .then((outcome) => {
        if (controller.signal.aborted) return; // ignore stale results
        setResults(outcome.tracks);
        setFailed(outcome.failed);
        setStatus(outcome.tracks.length ? 'success' : 'empty');
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStatus('error');
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 sm:px-6">
      <header className="mb-6">
        <h1 className="mb-4 text-2xl font-bold tracking-tight">Search</h1>
        <SearchBar value={query} onChange={setQuery} autoFocus />
      </header>

      {failed.length > 0 && (status === 'success' || status === 'empty') && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-200/90">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            {failed.join(', ')} {failed.length === 1 ? 'is' : 'are'} unavailable right now — showing
            results from other sources.
          </span>
        </div>
      )}

      {status === 'loading' && <SkeletonList count={8} />}

      {status === 'error' && (
        <EmptyState
          icon={AlertCircle}
          title="Something went wrong"
          description="The search service could not be reached. Check your connection and try again."
        />
      )}

      {status === 'empty' && (
        <EmptyState
          icon={SearchX}
          title={`No results for “${query.trim()}”`}
          description="Try a shorter query (e.g. artist name only), check spelling, or add your MP3 under Local Files — uploaded tracks are searchable here too."
        />
      )}

      {status === 'success' && (
        <section className="animate-fade-in">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-ink-soft">
              {results.length} result{results.length === 1 ? '' : 's'}
            </p>
            <button
              type="button"
              onClick={() => playQueue(results, 0)}
              className="focus-ring inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong"
            >
              <Play className="h-4 w-4 fill-current" />
              Play all
            </button>
          </div>
          <div className="space-y-1">
            {results.map((track) => (
              <TrackCard key={track.id} track={track} queue={results} />
            ))}
          </div>
        </section>
      )}

      {status === 'idle' && (
        <section className="animate-fade-in">
          <div className="mb-3 flex items-center gap-2 text-ink-soft">
            <Sparkles className="h-4 w-4 text-brand-soft" />
            <h2 className="text-sm font-semibold uppercase tracking-wide">
              Royalty-free starters
            </h2>
          </div>
          <p className="mb-4 text-sm text-ink-soft">
            Search any song above, or press play on these license-free tracks to try the player.
          </p>
          {featured.length ? (
            <div className="space-y-1">
              {featured.map((track) => (
                <TrackCard key={track.id} track={track} queue={featured} />
              ))}
            </div>
          ) : (
            <EmptyState icon={Music4} title="Nothing to show yet" />
          )}
        </section>
      )}
    </div>
  );
}
