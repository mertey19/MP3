import { Menu, Music, ListVideo } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

/** Compact top bar shown only on mobile: menu toggle, brand, queue toggle. */
export function Topbar() {
  const setMobileNav = useUiStore((s) => s.setMobileNav);
  const toggleQueue = useUiStore((s) => s.toggleQueue);

  return (
    <header className="flex items-center justify-between border-b border-surface-border bg-surface/70 px-3 py-2.5 backdrop-blur md:hidden">
      <button
        type="button"
        onClick={() => setMobileNav(true)}
        aria-label="Open menu"
        className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-hover hover:text-ink"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-fuchsia-500">
          <Music className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-bold">Music Finder</span>
      </div>

      <button
        type="button"
        onClick={toggleQueue}
        aria-label="Toggle queue"
        className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-hover hover:text-ink"
      >
        <ListVideo className="h-5 w-5" />
      </button>
    </header>
  );
}
