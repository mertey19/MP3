import { Search, LibraryBig, FolderUp, ListMusic, Plus, Music, X, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useUiStore } from '../store/uiStore';
import { usePlaylistStore } from '../store/playlistStore';
import { cn } from '../utils/cn';

export function Sidebar() {
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNav = useUiStore((s) => s.setMobileNav);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col gap-3 p-3 md:flex">
        <SidebarNav />
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-black/60 animate-fade-in"
            onClick={() => setMobileNav(false)}
          />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85%] flex-col gap-3 bg-surface p-3 shadow-2xl animate-slide-up">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMobileNav(false)}
                aria-label="Close menu"
                className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-surface-hover"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav />
          </div>
        </div>
      )}
    </>
  );
}

function SidebarNav() {
  const view = useUiStore((s) => s.view);
  const activePlaylistId = useUiStore((s) => s.activePlaylistId);
  const navigate = useUiStore((s) => s.navigate);
  const addToast = useUiStore((s) => s.addToast);

  const playlists = usePlaylistStore((s) => s.playlists);
  const createPlaylist = usePlaylistStore((s) => s.createPlaylist);

  function handleCreatePlaylist() {
    const playlist = createPlaylist(`My Playlist ${playlists.length + 1}`);
    navigate('playlist', playlist.id);
    addToast('Playlist created', 'success');
  }

  return (
    <>
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-2 py-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-fuchsia-500 shadow-glow">
          <Music className="h-5 w-5 text-white" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold">Music Finder</p>
          <p className="text-[11px] text-ink-faint">Universal Player</p>
        </div>
      </div>

      {/* Primary nav */}
      <nav className="flex flex-col gap-1 rounded-2xl bg-surface p-2">
        <NavItem icon={Search} label="Search" active={view === 'search'} onClick={() => navigate('search')} />
        <NavItem icon={LibraryBig} label="Your Library" active={view === 'library'} onClick={() => navigate('library')} />
        <NavItem icon={FolderUp} label="Local Files" active={view === 'local'} onClick={() => navigate('local')} />
      </nav>

      {/* Playlists */}
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-surface p-2">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Playlists</span>
          <button
            type="button"
            onClick={handleCreatePlaylist}
            aria-label="Create playlist"
            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-hover hover:text-ink"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
          {playlists.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-ink-faint">
              No playlists yet. Create one with the + button.
            </p>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => navigate('playlist', pl.id)}
                className={cn(
                  'focus-ring flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition',
                  view === 'playlist' && activePlaylistId === pl.id
                    ? 'bg-surface-hover text-ink'
                    : 'text-ink-soft hover:bg-surface-hover/60 hover:text-ink',
                )}
              >
                <ListMusic className="h-4 w-4 shrink-0 text-ink-faint" />
                <span className="truncate">{pl.name}</span>
                <span className="ml-auto shrink-0 text-[11px] tabular-nums text-ink-faint">
                  {pl.tracks.length}
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Legal note */}
      <div className="flex items-start gap-2 rounded-2xl bg-surface px-3 py-3 text-[11px] leading-relaxed text-ink-faint">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-soft/80" />
        <span>
          Plays only legal previews, your own local files, and royalty-free audio. No downloads or
          DRM bypass.
        </span>
      </div>
    </>
  );
}

interface NavItemProps {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon: Icon, label, active, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'focus-ring flex items-center gap-3.5 rounded-lg px-3 py-2.5 text-sm font-medium transition',
        active ? 'bg-surface-hover text-ink' : 'text-ink-soft hover:bg-surface-hover/60 hover:text-ink',
      )}
    >
      <Icon className={cn('h-5 w-5', active && 'text-brand-soft')} />
      {label}
    </button>
  );
}
