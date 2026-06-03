import { useUiStore } from './store/uiStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useMediaSession } from './hooks/useMediaSession';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { PlayerBar } from './components/PlayerBar';
import { Queue } from './components/Queue';
import { NowPlaying } from './components/NowPlaying';
import { Toaster } from './components/Toaster';
import { SearchView } from './components/SearchView';
import { LibraryView } from './components/LibraryView';
import { PlaylistView } from './components/PlaylistView';
import { LocalFilesView } from './components/LocalFilesView';

function CurrentView() {
  const view = useUiStore((s) => s.view);
  switch (view) {
    case 'library':
      return <LibraryView />;
    case 'playlist':
      return <PlaylistView />;
    case 'local':
      return <LocalFilesView />;
    case 'search':
    default:
      return <SearchView />;
  }
}

export default function App() {
  const queueOpen = useUiStore((s) => s.queueOpen);
  useKeyboardShortcuts();
  useMediaSession();

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Topbar />

      <div className="flex min-h-0 flex-1">
        <Sidebar />

        <main className="min-w-0 flex-1 overflow-y-auto">
          <CurrentView />
        </main>

        {queueOpen && <Queue />}
      </div>

      <PlayerBar />
      <NowPlaying />
      <Toaster />
    </div>
  );
}
