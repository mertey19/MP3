import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useUiStore, type ToastType } from '../store/uiStore';
import { cn } from '../utils/cn';

const ICONS: Record<ToastType, LucideIcon> = {
  success: CheckCircle2,
  info: Info,
  error: AlertCircle,
};

const ACCENTS: Record<ToastType, string> = {
  success: 'text-emerald-400',
  info: 'text-brand-soft',
  error: 'text-red-400',
};

/** Bottom-center stack of transient toast notifications. */
export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 md:bottom-28">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type];
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-surface-border bg-surface-raised/95 px-4 py-3 shadow-card backdrop-blur animate-slide-up"
          >
            <Icon className={cn('h-5 w-5 shrink-0', ACCENTS[toast.type])} />
            <p className="min-w-0 flex-1 truncate text-sm text-ink">{toast.message}</p>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss"
              className="focus-ring -mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-surface-hover hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
