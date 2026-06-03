/** Placeholder row shown while search results are loading. */
export function SkeletonCard() {
  return (
    <div className="flex items-center gap-4 rounded-xl px-3 py-2.5">
      <div className="h-12 w-12 shrink-0 animate-pulse rounded-lg bg-surface-hover" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-surface-hover" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-surface-hover/70" />
      </div>
      <div className="hidden h-3 w-10 animate-pulse rounded bg-surface-hover/70 sm:block" />
    </div>
  );
}

/** A list of skeleton rows. */
export function SkeletonList({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
