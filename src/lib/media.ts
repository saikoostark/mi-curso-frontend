import type { MediaKind, MediaStatus } from './types';

export const MEDIA_MAX_BYTES: Record<MediaKind, number> = {
  video: 2 * 1024 ** 3,
  image: 10 * 1024 ** 2,
  file: 1 * 1024 ** 3,
};

export const KIND_LABEL: Record<MediaKind, string> = {
  video: 'Video',
  image: 'Image',
  file: 'File',
};

export const KIND_ACCEPT: Record<MediaKind, string> = {
  video: 'video/*',
  image: 'image/*',
  file: '*/*',
};

const EXT_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  pdf: 'application/pdf',
  zip: 'application/zip',
};

/** Best-effort MIME guess from a filename when the browser reports none. */
export function guessMimeType(filename: string): string | null {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ext ? (EXT_MIME[ext] ?? null) : null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = -1;
  do {
    value /= 1024;
    unitIndex += 1;
  } while (value >= 1024 && unitIndex < units.length - 1);
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${
    units[unitIndex]
  }`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function statusVariant(
  status: MediaStatus,
): 'default' | 'secondary' | 'outline' | 'destructive' {
  switch (status) {
    case 'ready':
      return 'default';
    case 'processing':
    case 'uploaded':
      return 'secondary';
    case 'failed':
      return 'destructive';
    case 'pending':
      return 'outline';
  }
}
