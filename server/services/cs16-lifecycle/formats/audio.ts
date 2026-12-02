import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { ApiError } from '@/server/lib/http';
import { newId } from '@/server/lib/ids';
import { absolutePath, extFor, listAssets, tmpDir, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { AUDIO_FORMATS, FfmpegError, ffmpegAvailable, runFfmpeg, type AudioFormat } from '../ffmpeg';
import { writeZip, safeName } from '../zip';

/**
 * Audio export (APP01-F023): MP3, WAV, M4A, FLAC via ffmpeg, plus the original file(s) without
 * conversion. Multi-channel meetings are mixed on the meeting timeline (channel offsets).
 * When a format cannot be produced the error says so (no silent fallback to another format).
 */
export interface FileResult {
  path: string;
  mime: string;
  ext: string;
  /** Delete temporary output after streaming. */
  temporary: boolean;
}

const AUDIO_ROLES = ['canonical', 'original', 'enhanced'] as const;

export function audioSources(meetingId: string) {
  const all = listAssets(meetingId, [...AUDIO_ROLES]).filter((a) => a.mime.startsWith('audio/') || a.mime.startsWith('video/'));
  const existing = all.filter((a) => {
    try {
      return fs.existsSync(absolutePath(a.path));
    } catch {
      return false;
    }
  });
  return {
    canonical: existing.filter((a) => a.role === 'canonical'),
    original: existing.filter((a) => a.role === 'original'),
    enhanced: existing.filter((a) => a.role === 'enhanced'),
  };
}

function channelOffsetMs(a: MediaAssetRow) {
  if (!a.channel_id) return 0;
  return db().get<{ g: number }>('SELECT global_start_ms AS g FROM channels WHERE id = ?', [a.channel_id])?.g ?? 0;
}

export async function exportAudio(meetingId: string, format: AudioFormat | 'original'): Promise<FileResult> {
  const src = audioSources(meetingId);
  if (format === 'original') {
    const originals = src.original.length ? src.original : src.canonical;
    if (!originals.length) throw new ApiError(404, 'no_audio', 'This meeting has no audio to export.');
    if (originals.length === 1) {
      const a = originals[0];
      return { path: absolutePath(a.path), mime: a.mime, ext: extFor(a.mime, a.path), temporary: false };
    }
    const out = path.join(tmpDir(), `export-${newId()}.zip`);
    await writeZip(
      out,
      originals.map((a, i) => ({ name: `${safeName(a.label ?? `Channel ${i + 1}`)}.${extFor(a.mime, a.path)}`, path: absolutePath(a.path) })),
    );
    return { path: out, mime: 'application/zip', ext: 'zip', temporary: true };
  }

  const spec = AUDIO_FORMATS[format];
  if (!spec) throw new ApiError(400, 'unsupported_format', 'That audio format is not supported.');
  const inputs = src.canonical.length ? src.canonical : src.original.length ? src.original : src.enhanced;
  if (!inputs.length) throw new ApiError(404, 'no_audio', 'This meeting has no audio to export.');
  if (!ffmpegAvailable()) throw new ApiError(503, 'converter_not_configured', `MP3/WAV/M4A/FLAC conversion needs ffmpeg, which is not available on this server. Download the original instead.`);

  const out = path.join(tmpDir(), `export-${newId()}.${spec.ext}`);
  const args: string[] = [];
  for (const a of inputs) args.push('-i', absolutePath(a.path));
  if (inputs.length > 1) {
    const chains = inputs.map((a, i) => `[${i}:a]adelay=delays=${Math.max(0, channelOffsetMs(a))}:all=1[a${i}]`);
    args.push('-filter_complex', `${chains.join(';')};${inputs.map((_, i) => `[a${i}]`).join('')}amix=inputs=${inputs.length}:normalize=0[mix]`, '-map', '[mix]');
  } else {
    args.push('-map', '0:a:0');
  }
  args.push('-vn', ...spec.args, '-y', out);
  try {
    await runFfmpeg(args, { timeoutMs: 30 * 60_000 });
  } catch (err) {
    fs.rmSync(out, { force: true });
    if (err instanceof FfmpegError && err.code === 'ffmpeg_missing') {
      throw new ApiError(503, 'converter_not_configured', 'Audio conversion is not available on this server. Download the original instead.');
    }
    throw new ApiError(422, 'format_not_produced', `This recording could not be converted to ${format.toUpperCase()}. Try another format or download the original.`);
  }
  return { path: out, mime: spec.mime, ext: spec.ext, temporary: true };
}
