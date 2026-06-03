import { create } from 'zustand';

export type View = 'search' | 'library' | 'playlist' | 'local';

export type ToastType = 'info' | 'success' | 'error';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface UiState {
  view: View;
  activePlaylistId: string | null;
  queueOpen: boolean;
  mobileNavOpen: boolean;
  nowPlayingOpen: boolean;
  toasts: Toast[];

  navigate: (view: View, playlistId?: string | null) => void;
  toggleQueue: () => void;
  setMobileNav: (open: boolean) => void;
  toggleNowPlaying: () => void;
  setNowPlaying: (open: boolean) => void;

  addToast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  view: 'search',
  activePlaylistId: null,
  queueOpen: false,
  mobileNavOpen: false,
  nowPlayingOpen: false,
  toasts: [],

  navigate: (view, playlistId = null) =>
    set({ view, activePlaylistId: playlistId, mobileNavOpen: false }),

  toggleQueue: () => set((state) => ({ queueOpen: !state.queueOpen })),

  setMobileNav: (open) => set({ mobileNavOpen: open }),

  toggleNowPlaying: () => set((state) => ({ nowPlayingOpen: !state.nowPlayingOpen })),

  setNowPlaying: (open) => set({ nowPlayingOpen: open }),

  addToast: (message, type = 'info') => {
    const id = crypto.randomUUID();
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    window.setTimeout(() => get().removeToast(id), 3200);
  },

  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
