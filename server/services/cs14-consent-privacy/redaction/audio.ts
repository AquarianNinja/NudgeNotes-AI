import 'server-only';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { absolutePath, extFor, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { FfmpegError, measureRmsDb, runFfmpeg, sameFormatEncoderArgs } from '@/server/services/cs16-lifecycle/ffmpeg';
import type { RangeMs } from './scrub';

/**
 * Audio side of the Redaction Studio (APP05-F003): silence replaces the selected ranges and the
 * timeline is preserved (`volume=enable='between(t,a,b)':volume=0`), on EVERY audio asset of the
 * meeting including originals — the explicit, authorised exception to the preserve-originals rule.
 * Verification re-measures RMS inside each range with `astats`.
 */
export const AUDIO_ROLES = ['original', 'canonical', 'enhanced', 'redacted', 'section', 'extracted', 'export'] as const;
/** Silence threshold for verification (dBFS). Lossy codecs leave a tiny noise floor at frame edges. */
export const SILENCE_DB = -60;

export function meetingAudioAssets(meetingId: string): MediaAssetRow[] {
  return db()
    .all<MediaAssetRow>(`SELECT * FROM media_assets WHERE meeting_id = ? AND role IN (${AUDIO_ROLES.map(() => '?').join(',')}) ORDER BY created_at`, [meetingId, ...AUDIO_ROLES])
    .filter((a) => a.mime.startsWith('audio/') || a.mime.startsWith('video/'));
}

/** Where an asset starts on the meeting timeline: channel offset plus section offset (if recorded). */
export function assetOffsetMs(a: MediaAssetRow) {
  let offset = 0;
  if (a.channel_id) offset += db().get<{ g: number }>('SELECT global_start_ms AS g FROM channels WHERE id = ?', [a.channel_id])?.g ?? 0;
  if (a.data_json) {
    try {
      const d = JSON.parse(a.data_json) as { offsetMs?: number; startMs?: number; sectionStartMs?: number };
      offset += Number(d.offsetMs ?? d.sectionStartMs ?? (a.role === 'section' ? d.startMs : 0) ?? 0) || 0;
    } catch {
      /* no offset */
    }
  }
  return offset;
}

export function localRanges(a: MediaAssetRow, ranges: RangeMs[]): RangeMs[] {
  const off = assetOffsetMs(a);
  const dur = a.duration_ms ?? null;
  return ranges
    .map((r) => ({ startMs: r.startMs - off, endMs: r.endMs - off }))
    .filter((r) => r.endMs > 0 && (dur == null || r.startMs < dur))
    .map((r) => ({ startMs: Math.max(0, r.startMs), endMs: dur == null ? r.endMs : Math.min(dur, r.endMs) }));
}

async function pcmCodec(abs: string): Promise<string | null> {
  try {
    await runFfmpeg(['-i', abs]);
  } catch (err) {
    const tail = err instanceof FfmpegError ? err.stderrTail : '';
    return /Audio:\s*(pcm_[a-z0-9]+)/.exec(tail)?.[1] ?? null;
  }
  return null;
}

/** Edge padding so the frame that straddles a range boundary is silenced too (privacy errs to silence). */
const EDGE_PAD_MS = 5;

/**
 * Timeline `enable` is evaluated once per audio frame, and decoders emit large frames (≈256 ms for
 * PCM WAV) — so audio is first re-framed into 32-sample frames (≤ 2 ms at 16 kHz) to make the
 * silenced span precise. Found by the RMS verification step.
 */
export function volumeFilter(ranges: RangeMs[]) {
  const expr = ranges
    .map((r) => `between(t,${(Math.max(0, r.startMs - EDGE_PAD_MS) / 1000).toFixed(3)},${((r.endMs + EDGE_PAD_MS) / 1000).toFixed(3)})`)
    .join('+');
  return `asetnsamples=n=32:p=0,volume=enable='${expr}':volume=0`;
}

/** Rewrite one asset in place with the ranges silenced. Returns false when no range touches it. */
export async function silenceAsset(a: MediaAssetRow, ranges: RangeMs[], redactionId: string, signal?: AbortSignal): Promise<{ changed: boolean; local: RangeMs[] }> {
  const local = localRanges(a, ranges);
  if (!local.length) return { changed: false, local };
  const abs = absolutePath(a.path);
  if (!fs.existsSync(abs)) return { changed: false, local: [] };
  const ext = extFor(a.mime, a.path);
  const tmp = `${abs}.redacting-${redactionId.slice(-8)}.${ext}`;
  let enc = sameFormatEncoderArgs(ext);
  if (ext === 'wav') {
    const codec = await pcmCodec(abs);
    if (codec) enc = ['-c:a', codec];
  }
  await runFfmpeg(['-i', abs, '-map', '0:a', '-map', '0:v?', '-af', volumeFilter(local), ...enc, '-y', tmp], { signal, timeoutMs: 60 * 60_000 });
  fs.renameSync(tmp, abs);
  const buf = fs.readFileSync(abs);
  let data: Record<string, unknown> = {};
  try {
    data = a.data_json ? (JSON.parse(a.data_json) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  const ids = Array.isArray(data.redactionIds) ? (data.redactionIds as string[]) : [];
  data = { ...data, redactedAt: Date.now(), redactionIds: [...new Set([...ids, redactionId])] };
  if (a.peaks_path) {
    try {
      fs.rmSync(absolutePath(a.peaks_path), { force: true });
    } catch {
      /* gone */
    }
  }
  db().run('UPDATE media_assets SET bytes = ?, sha256 = ?, peaks_path = NULL, data_json = ? WHERE id = ?', [
    buf.length,
    crypto.createHash('sha256').update(buf).digest('hex'),
    JSON.stringify(data),
    a.id,
  ]);
  return { changed: true, local };
}

/** Verify silence inside every local range (inner window avoids codec frame edges). */
export async function verifyAssetSilence(a: MediaAssetRow, ranges: RangeMs[]): Promise<{ checked: number; failed: number; worstDb: number }> {
  const abs = absolutePath(a.path);
  let checked = 0;
  let failed = 0;
  let worst = -Infinity;
  for (const r of localRanges(a, ranges)) {
    const dur = r.endMs - r.startMs;
    const inset = dur > 300 ? 60 : dur > 120 ? 25 : 0;
    const db_ = await measureRmsDb(abs, (r.startMs + inset) / 1000, Math.max(20, dur - 2 * inset) / 1000);
    checked++;
    if (Number.isNaN(db_) || db_ > SILENCE_DB) failed++;
    if (!Number.isNaN(db_)) worst = Math.max(worst, db_);
  }
  return { checked, failed, worstDb: worst };
}
