/**
 * Media pipeline configuration (CS-06). Targets are configurable constants, "subject to verified limits"
 * (APP02-F033): override with env vars without code changes.
 * Isomorphic (no server-only) so the import page can show the same limits.
 */
const GB = 1024 ** 3;
const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);
const envOf = (k: string) => (typeof process !== 'undefined' ? process.env?.[k] : undefined);

export const IMPORT_LIMITS = {
  /** APP02-F033: 5 GB per file (standard). */
  perFileBytes: num(envOf('NUDGE_IMPORT_MAX_FILE_BYTES'), 5 * GB),
  /** APP02-F033: 20 GB per file in Advanced mode. */
  perFileAdvancedBytes: num(envOf('NUDGE_IMPORT_MAX_FILE_ADVANCED_BYTES'), 20 * GB),
  /** APP02-F033: 50 GB per batch. */
  perBatchBytes: num(envOf('NUDGE_IMPORT_MAX_BATCH_BYTES'), 50 * GB),
  /** No arbitrary duration limit on imports (APP02-F033). */
  maxDurationMs: null as number | null,
};

/** Upload chunks go through route handlers (server actions cap at 1 MB); ≤ 8 MB keeps under proxy limits. */
export const UPLOAD_CHUNK_BYTES = 8 * 1024 * 1024;

/** Canonical audio: what every engine, waveform and enhancement reads. */
export const CANONICAL = { sampleRate: 16_000, channels: 1, codec: 'pcm_s16le', mime: 'audio/wav' } as const;

/** Section planning for phased transcription (APP02-F033 "automatic sections at natural pauses"). */
export const SECTIONING = {
  targetMs: 10 * 60_000,
  maxMs: 15 * 60_000,
  minMs: 2 * 60_000,
  /** silencedetect thresholds: quiet enough and long enough to count as a natural pause. */
  silenceNoiseDb: -35,
  silenceMinSec: 0.6,
};

export interface FormatDef {
  ext: string;
  label: string;
  kind: 'audio' | 'video';
  mimes: string[];
}

/** APP02-F033 / APP02-F045 formats. */
export const IMPORT_FORMATS: FormatDef[] = [
  { ext: 'mp3', label: 'MP3', kind: 'audio', mimes: ['audio/mpeg', 'audio/mp3'] },
  { ext: 'm4a', label: 'M4A', kind: 'audio', mimes: ['audio/mp4', 'audio/x-m4a', 'audio/m4a'] },
  { ext: 'wav', label: 'WAV', kind: 'audio', mimes: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'] },
  { ext: 'flac', label: 'FLAC', kind: 'audio', mimes: ['audio/flac', 'audio/x-flac'] },
  { ext: 'aac', label: 'AAC', kind: 'audio', mimes: ['audio/aac', 'audio/x-aac', 'audio/aacp'] },
  { ext: 'ogg', label: 'OGG', kind: 'audio', mimes: ['audio/ogg', 'application/ogg'] },
  { ext: 'opus', label: 'OPUS', kind: 'audio', mimes: ['audio/opus', 'audio/ogg; codecs=opus'] },
  { ext: 'amr', label: 'AMR', kind: 'audio', mimes: ['audio/amr', 'audio/AMR'] },
  { ext: '3gp', label: '3GP', kind: 'audio', mimes: ['audio/3gpp', 'video/3gpp'] },
  { ext: '3gpp', label: '3GPP', kind: 'audio', mimes: ['audio/3gpp', 'video/3gpp'] },
  { ext: 'mp4', label: 'MP4', kind: 'video', mimes: ['video/mp4'] },
  { ext: 'mov', label: 'MOV', kind: 'video', mimes: ['video/quicktime'] },
  { ext: 'mkv', label: 'MKV', kind: 'video', mimes: ['video/x-matroska', 'video/matroska'] },
  { ext: 'webm', label: 'WEBM', kind: 'video', mimes: ['video/webm', 'audio/webm'] },
  { ext: 'avi', label: 'AVI', kind: 'video', mimes: ['video/x-msvideo', 'video/avi'] },
  { ext: 'wmv', label: 'WMV', kind: 'video', mimes: ['video/x-ms-wmv'] },
  { ext: 'mpeg', label: 'MPEG', kind: 'video', mimes: ['video/mpeg'] },
  { ext: 'mpg', label: 'MPG', kind: 'video', mimes: ['video/mpeg'] },
  { ext: 'm4v', label: 'M4V', kind: 'video', mimes: ['video/x-m4v', 'video/mp4'] },
];

export const IMPORT_ACCEPT = IMPORT_FORMATS.map((f) => `.${f.ext}`).join(',');

export function formatForFilename(name: string): FormatDef | undefined {
  const m = /\.([a-z0-9]{2,5})$/i.exec(name.trim());
  if (!m) return undefined;
  const ext = m[1].toLowerCase();
  return IMPORT_FORMATS.find((f) => f.ext === ext);
}

export function maxFileBytes(advanced: boolean) {
  return advanced ? IMPORT_LIMITS.perFileAdvancedBytes : IMPORT_LIMITS.perFileBytes;
}

/** Migration Studio (APP07-F051): accepted export files. */
export const MIGRATION_ACCEPT = '.txt,.docx,.srt,.md,.markdown';
export const MIGRATION_MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MIGRATION_MAX_FILES = 500;
