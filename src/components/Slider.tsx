import { cn } from '../utils/cn';

interface SliderProps {
  value: number;
  max: number;
  min?: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  ariaLabel: string;
  className?: string;
}

/**
 * Accessible, styled range input with a brand-colored filled track.
 * Used for both the seek bar and the volume control.
 */
export function Slider({
  value,
  max,
  min = 0,
  step = 1,
  onChange,
  disabled = false,
  ariaLabel,
  className,
}: SliderProps) {
  const span = max - min;
  const percent = span > 0 ? ((value - min) / span) * 100 : 0;
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <input
      type="range"
      className={cn('range group', className)}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{
        background: `linear-gradient(to right, #a78bfa 0%, #8b5cf6 ${clamped}%, #262633 ${clamped}%)`,
      }}
    />
  );
}
