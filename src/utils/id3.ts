export interface AudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  artworkUrl?: string;
}

const HEADER_SIZE = 10;
const FRAME_HEADER_SIZE = 10;
const TEXT_DECODERS = new Map<string, TextDecoder>();

function decoder(label: string): TextDecoder {
  const existing = TEXT_DECODERS.get(label);
  if (existing) return existing;
  const created = new TextDecoder(label);
  TEXT_DECODERS.set(label, created);
  return created;
}

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  let value = '';
  for (let i = 0; i < length; i += 1) {
    value += String.fromCharCode(bytes[offset + i] ?? 0);
  }
  return value;
}

function synchsafe(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) << 21) |
    ((bytes[offset + 1] ?? 0) << 14) |
    ((bytes[offset + 2] ?? 0) << 7) |
    (bytes[offset + 3] ?? 0)
  );
}

function uint32(view: DataView, offset: number): number {
  return view.getUint32(offset, false);
}

function cleanText(value: string): string {
  return value.replace(/\0/g, ' ').replace(/\s+/g, ' ').trim();
}

function decodeUtf16BE(bytes: Uint8Array): string {
  let output = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);
    if (code !== 0) output += String.fromCharCode(code);
  }
  return output;
}

function decodeEncodedText(bytes: Uint8Array, encoding: number): string {
  if (bytes.length === 0) return '';

  if (encoding === 0) {
    return cleanText(decoder('iso-8859-1').decode(bytes));
  }

  if (encoding === 3) {
    return cleanText(decoder('utf-8').decode(bytes));
  }

  if (encoding === 2) {
    return cleanText(decodeUtf16BE(bytes));
  }

  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return cleanText(decodeUtf16BE(bytes.slice(2)));
  }

  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return cleanText(decoder('utf-16le').decode(bytes.slice(2)));
  }

  return cleanText(decoder('utf-16le').decode(bytes));
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length < 2) return '';
  return decodeEncodedText(bytes.slice(1), bytes[0] ?? 0);
}

function textTerminatorLength(encoding: number): number {
  return encoding === 1 || encoding === 2 ? 2 : 1;
}

function findTextTerminator(bytes: Uint8Array, start: number, encoding: number): number {
  const length = textTerminatorLength(encoding);
  if (length === 1) {
    const index = bytes.indexOf(0, start);
    return index === -1 ? bytes.length : index;
  }

  for (let i = start; i + 1 < bytes.length; i += 2) {
    if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
  }
  return bytes.length;
}

function readApicFrame(bytes: Uint8Array): string | undefined {
  if (bytes.length < 5) return undefined;

  const encoding = bytes[0] ?? 0;
  const mimeEnd = bytes.indexOf(0, 1);
  if (mimeEnd === -1) return undefined;

  const mimeType = ascii(bytes, 1, mimeEnd - 1) || 'image/jpeg';
  let offset = mimeEnd + 2; // null terminator + picture type byte
  if (offset >= bytes.length) return undefined;

  const descriptionEnd = findTextTerminator(bytes, offset, encoding);
  offset = descriptionEnd + textTerminatorLength(encoding);
  if (offset >= bytes.length) return undefined;

  const imageBytes = bytes.slice(offset);
  if (imageBytes.length === 0) return undefined;

  return URL.createObjectURL(new Blob([imageBytes], { type: mimeType }));
}

function validFrameId(id: string): boolean {
  return /^[A-Z0-9]{4}$/.test(id);
}

export async function readAudioMetadata(file: File): Promise<AudioMetadata> {
  const header = new Uint8Array(await file.slice(0, HEADER_SIZE).arrayBuffer());
  if (header.length < HEADER_SIZE || ascii(header, 0, 3) !== 'ID3') return {};

  const version = header[3] ?? 0;
  if (version < 3 || version > 4) return {};

  const tagSize = synchsafe(header, 6);
  if (tagSize <= 0) return {};

  const end = Math.min(file.size, HEADER_SIZE + tagSize);
  const bytes = new Uint8Array(await file.slice(0, end).arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const metadata: AudioMetadata = {};
  let offset = HEADER_SIZE;

  if ((header[5] ?? 0) & 0x40) {
    const extendedSize = version === 4 ? synchsafe(bytes, offset) : uint32(view, offset);
    offset += version === 4 ? extendedSize : extendedSize + 4;
  }

  while (offset + FRAME_HEADER_SIZE <= bytes.length) {
    const id = ascii(bytes, offset, 4);
    if (!validFrameId(id)) break;

    const size =
      version === 4 ? synchsafe(bytes, offset + 4) : uint32(view, offset + 4);
    if (size <= 0) break;

    const frameStart = offset + FRAME_HEADER_SIZE;
    const frameEnd = Math.min(frameStart + size, bytes.length);
    const frame = bytes.slice(frameStart, frameEnd);

    if (id === 'TIT2') metadata.title = metadata.title || decodeTextFrame(frame);
    if (id === 'TPE1') metadata.artist = metadata.artist || decodeTextFrame(frame);
    if (id === 'TALB') metadata.album = metadata.album || decodeTextFrame(frame);
    if (id === 'APIC' && !metadata.artworkUrl) metadata.artworkUrl = readApicFrame(frame);

    offset = frameStart + size;
  }

  return metadata;
}
