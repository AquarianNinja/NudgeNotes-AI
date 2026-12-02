'use client';

import { formatForFilename, type FormatDef } from '@/server/services/cs06-media/config';

/**
 * Smart Import Preview — client-side probe (APP02-F033). Reads only metadata the browser exposes
 * (format from the name, size, last-modified time, and duration when the browser can decode the
 * container). Duration is `null` when unknown; the server measures it exactly after upload.
 * File contents never leave this function and are never logged.
 */
export interface ProbedFile {
  file: File;
  /** Stable key for resume (name + size + lastModified). */
  key: string;
  name: string;
  bytes: number;
  lastModified: number | null;
  format: FormatDef | null;
  hasVideo: boolean;
  durationMs: number | null;
}

export function fileKey(f: Pick<File, 'name' | 'size' | 'lastModified'>) {
  return `${f.name}|${f.size}|${f.lastModified}`;
}

function mediaDuration(file: File, kind: 'audio' | 'video', timeoutMs = 8000): Promise<number | null> {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    const url = URL.createObjectURL(file);
    let done = false;
    const finish = (v: number | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.removeAttribute('src');
      try {
        el.load();
      } catch {
        /* ignore */
      }
      URL.revokeObjectURL(url);
      resolve(v);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    el.preload = 'metadata';
    el.muted = true;
    el.addEventListener('loadedmetadata', () => {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0) finish(Math.round(d * 1000));
      else if (d === Infinity) {
        // Some containers (e.g. streamed WebM) report Infinity until seeked to the end.
        el.currentTime = 1e9;
        el.addEventListener('durationchange', () => finish(Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration * 1000) : null), { once: true });
      } else finish(null);
    });
    el.addEventListener('error', () => finish(null));
    el.src = url;
  });
}

export async function probeFile(file: File): Promise<ProbedFile> {
  const format = formatForFilename(file.name) ?? null;
  const kind = format?.kind ?? (file.type.startsWith('video/') ? 'video' : 'audio');
  const durationMs = format ? await mediaDuration(file, kind) : null;
  return {
    file,
    key: fileKey(file),
    name: file.name,
    bytes: file.size,
    lastModified: Number.isFinite(file.lastModified) && file.lastModified > 0 ? file.lastModified : null,
    format,
    hasVideo: kind === 'video',
    durationMs,
  };
}

export function titleFromFilename(name: string) {
  return (
    name
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200) || 'Imported recording'
  );
}
