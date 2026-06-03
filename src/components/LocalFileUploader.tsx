import { useId, useRef, useState } from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';
import type { Track } from '../types/Track';
import { createLocalTracks } from '../providers/localProvider';
import { cn } from '../utils/cn';

interface LocalFileUploaderProps {
  onAdd: (tracks: Track[]) => void;
  onError?: (message: string) => void;
}

/** Drag-and-drop / click-to-browse uploader for local audio files. */
export function LocalFileUploader({ onAdd, onError }: LocalFileUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);

  async function ingest(files: FileList | File[]) {
    setLoading(true);
    try {
      const tracks = await createLocalTracks(files);
      if (tracks.length === 0) {
        onError?.('No supported audio files found');
      } else {
        onAdd(tracks);
      }
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files?.length) void ingest(e.dataTransfer.files);
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition',
        dragOver
          ? 'border-brand bg-brand/10'
          : 'border-surface-border bg-surface-raised/50 hover:border-brand/50 hover:bg-surface-raised',
      )}
    >
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.opus"
        multiple
        className="sr-only"
        onChange={(e) => e.target.files && void ingest(e.target.files)}
      />

      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-hover">
        {loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-brand-soft" />
        ) : (
          <UploadCloud className="h-6 w-6 text-brand-soft" />
        )}
      </div>

      <div>
        <p className="text-sm font-semibold text-ink">
          {loading ? 'Reading files…' : 'Drop audio files here'}
        </p>
        <p className="mt-1 text-xs text-ink-soft">
          or <span className="text-brand-soft underline">browse</span> — MP3, M4A, WAV, FLAC, OGG
        </p>
      </div>
    </label>
  );
}
