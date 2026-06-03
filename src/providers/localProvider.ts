import type { Track } from '../types/Track';
import { readAudioMetadata } from '../utils/id3';

/**
 * Turns user-selected local audio files into playable `Track`s using the
 * browser File API. Nothing is uploaded anywhere — an in-memory object URL
 * is created so the file plays straight from the user's machine.
 */

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|webm)$/i;

export function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || AUDIO_EXTENSIONS.test(file.name);
}

/** Best-effort metadata from a filename like "Artist - Title.mp3". */
function parseName(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^.]+$/, '').trim();
  const dashIndex = base.indexOf(' - ');
  if (dashIndex > 0) {
    return {
      artist: base.slice(0, dashIndex).trim(),
      title: base.slice(dashIndex + 3).trim(),
    };
  }
  return { title: base || fileName, artist: 'Local file' };
}

async function readMetadata(file: File) {
  try {
    return await readAudioMetadata(file);
  } catch {
    return {};
  }
}

/** Read the duration of an object URL via a throwaway audio element. */
function readDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const probe = document.createElement('audio');
    probe.preload = 'metadata';
    probe.src = objectUrl;

    const cleanup = () => {
      probe.removeEventListener('loadedmetadata', onLoaded);
      probe.removeEventListener('error', onError);
    };
    const onLoaded = () => {
      cleanup();
      resolve(Number.isFinite(probe.duration) ? probe.duration : 0);
    };
    const onError = () => {
      cleanup();
      resolve(0);
    };

    probe.addEventListener('loadedmetadata', onLoaded);
    probe.addEventListener('error', onError);
  });
}

export async function createLocalTrack(file: File): Promise<Track> {
  const objectUrl = URL.createObjectURL(file);
  const metadata = await readMetadata(file);
  const fallback = parseName(file.name);
  const duration = await readDuration(objectUrl);

  return {
    id: `local-${crypto.randomUUID()}`,
    title: metadata.title || fallback.title,
    artist: metadata.artist || fallback.artist,
    album: metadata.album || 'Local files',
    artworkUrl: metadata.artworkUrl || '',
    previewUrl: objectUrl,
    source: 'local',
    duration,
    type: 'local',
    externalUrl: null,
  };
}

/** Convert a FileList/array of files into tracks, skipping non-audio files. */
export async function createLocalTracks(files: FileList | File[]): Promise<Track[]> {
  const list = Array.from(files).filter(isAudioFile);
  return Promise.all(list.map(createLocalTrack));
}
