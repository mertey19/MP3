import { useState } from 'react';
import { Music2 } from 'lucide-react';
import { gradientFor } from '../utils/cover';
import { cn } from '../utils/cn';

interface CoverArtProps {
  src?: string;
  /** Stable seed (track id/title) used to pick the fallback gradient. */
  seed: string;
  alt?: string;
  className?: string;
  iconClassName?: string;
}

/**
 * Square cover image with a graceful gradient fallback. If `src` is missing
 * or fails to load, a deterministic gradient + music glyph is shown instead.
 */
export function CoverArt({ src, seed, alt = '', className, iconClassName }: CoverArtProps) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden bg-surface-hover',
        className,
      )}
      style={showImage ? undefined : { backgroundImage: gradientFor(seed) }}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Music2 className={cn('text-white/80', iconClassName)} />
      )}
    </div>
  );
}
