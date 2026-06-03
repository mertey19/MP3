import { cn } from '../utils/cn';

/** Tiny animated "now playing" equalizer (three bouncing bars). */
export function Equalizer({ className }: { className?: string }) {
  return (
    <span className={cn('flex h-4 items-end gap-[3px]', className)} aria-hidden="true">
      <span className="h-full w-[3px] origin-bottom animate-equalize rounded-full bg-current [animation-delay:-0.2s]" />
      <span className="h-full w-[3px] origin-bottom animate-equalize rounded-full bg-current [animation-delay:-0.5s]" />
      <span className="h-full w-[3px] origin-bottom animate-equalize rounded-full bg-current" />
    </span>
  );
}
