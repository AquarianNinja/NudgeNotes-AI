import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { assetDir, mediaRoot, absolutePath } from '@/server/services/cs03-storage/media-store';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { wakeWaiting } from '@/server/services/cs05-processing/queue';
import { transitionUpload } from '@/server/services/cs05-processing/uploads';
import { CAPTURE } from './config';
import { getOwnedSession, getMeta, hadConsent, isFresh, LIVE_STATES, sessionUploads, type CaptureUploadRow, type SessionRow } from './sessions';

/**
 * Continuous save (APP01-F007): devices persist ~4 s PCM16 chunks locally, then upload them here.
 * PUT is idempotent per (upload, seq): the same bytes again → "duplicate"; different bytes → conflict.
 * Retries therefore never duplicate audio (APP01-F007.5: Retry reuses the existing upload).
 */
export interface PutChunkInput {
  userId: string;
  sessionId: string;
  channelId: string;
  seq: number;
  startSample: number;
  sha256: string;
  body: Buffer;
  sampleRate?: number;
}

export type PutChunkResult = { status: 'stored' | 'duplicate'; seq: number; received: number; expected: number | null; complete: boolean };

/** Level statistics for silence / mic-failure detection (APP01-F061.1, APP01-F007.5). */
export function chunkStats(buf: Buffer): { peak: number; rms: number; zeroRatio: number; samples: number } {
  const samples = Math.floor(buf.length / 2);
  if (!samples) return { peak: 0, rms: 0, zeroRatio: 1, samples: 0 };
  let peak = 0;
  let sq = 0;
  let zeros = 0;
  for (let i = 0; i < samples; i++) {
    const v = buf.readInt16LE(i * 2);
    const a = v < 0 ? -v : v;
    if (a > peak) peak = a;
    if (v === 0) zeros++;
    sq += v * v;
  }
  return { peak: Math.min(32767, peak), rms: Math.sqrt(sq / samples), zeroRatio: zeros / samples, samples };
}

export function sha256Hex(buf: Buffer) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/** Collapse sorted seq numbers into inclusive ranges: [0,1,2,5] → [[0,2],[5,5]]. */
export function seqRanges(seqs: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const s of [...seqs].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && s === last[1] + 1) last[1] = s;
    else if (!last || s > last[1]) out.push([s, s]);
  }
  return out;
}

export function missingSeqs(expected: number, received: Set<number>, limit = 2000): number[] {
  const out: number[] = [];
  for (let i = 0; i < expected && out.length < limit; i++) if (!received.has(i)) out.push(i);
  return out;
}

function uploadFor(sessionId: string, channelId: string) {
  return db().get<CaptureUploadRow>('SELECT * FROM capture_uploads WHERE session_id = ? AND channel_id = ?', [sessionId, channelId]);
}

function receivedSeqs(uploadId: string): Set<number> {
  return new Set(db().all<{ seq: number }>('SELECT seq FROM upload_chunks WHERE upload_id = ?', [uploadId]).map((r) => r.seq));
}

/** Upload complete = declared and every seq below the declared count has arrived. */
export function uploadComplete(up: CaptureUploadRow): boolean {
  if (up.expected_chunks == null) return false;
  if (up.accept_partial) return true;
  const n = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM upload_chunks WHERE upload_id = ? AND seq < ?', [up.upload_id, up.expected_chunks])?.n ?? 0;
  return n >= up.expected_chunks;
}

export function chunkPath(ownerId: string, meetingId: string, uploadId: string, seq: number) {
  const dir = path.join(assetDir(ownerId, meetingId), 'chunks', uploadId);
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `${String(seq).padStart(7, '0')}.pcm`);
}

function assertSessionAcceptsAudio(s: SessionRow) {
  // X-16: audio only for a session that went through the Consent Gate and actually started.
  if (!hadConsent(s)) throw new ApiError(409, 'consent_required', 'This recording has no consent record, so its audio cannot be saved.');
  if (s.state === 'consent_pending' || s.state === 'ready') throw new ApiError(409, 'session_not_started', 'This recording has not started yet.');
  if (s.state === 'cancelled') throw new ApiError(410, 'session_cancelled', 'This recording was cancelled.');
}

export function putChunk(input: PutChunkInput): PutChunkResult {
  if (!Number.isInteger(input.seq) || input.seq < 0 || input.seq > 1_000_000) throw badRequest('Invalid chunk number');
  if (!Number.isInteger(input.startSample) || input.startSample < 0) throw badRequest('Invalid chunk position');
  if ((input.sampleRate ?? CAPTURE.sampleRate) !== CAPTURE.sampleRate) throw badRequest('Audio must be 16 kHz mono PCM16');
  if (!/^[0-9a-f]{64}$/.test(input.sha256)) throw badRequest('Missing or invalid checksum');
  if (input.body.length === 0 || input.body.length % 2 !== 0) throw badRequest('Chunk must contain whole 16-bit samples');
  if (input.body.length > CAPTURE.maxChunkBytes) throw new ApiError(413, 'chunk_too_large', 'Chunk is larger than 8 MB');
  if (sha256Hex(input.body) !== input.sha256) throw new ApiError(422, 'checksum_mismatch', 'The chunk was damaged in transit. It will be sent again.');

  const s = getOwnedSession(input.sessionId, input.userId);
  const meeting = getMeeting(s.meeting_id);
  // APP01-F007.6: deleted content is never restored from stale queues.
  if (!meeting || meeting.lifecycle_state === 'permanently_deleted' || meeting.lifecycle_state === 'permanent_removal_pending') {
    throw new ApiError(410, 'meeting_deleted', 'This meeting was deleted, so this audio was not uploaded.');
  }
  assertSessionAcceptsAudio(s);
  const up = uploadFor(s.id, input.channelId);
  if (!up) throw notFound('Channel not found for this recording');
  if (up.discarded_at) throw new ApiError(410, 'segment_discarded', 'This part of the recording was discarded.');
  if (up.expected_chunks != null && input.seq >= up.expected_chunks) throw badRequest('Chunk number is past the end of this recording');

  const existing = db().get<{ sha256: string }>('SELECT sha256 FROM upload_chunks WHERE upload_id = ? AND seq = ?', [up.upload_id, input.seq]);
  if (existing) {
    if (existing.sha256 !== input.sha256) throw new ApiError(409, 'chunk_conflict', 'A different chunk with this number was already saved.');
    return result('duplicate', up, input.seq);
  }

  const abs = chunkPath(s.owner_id, s.meeting_id, up.upload_id, input.seq);
  const tmp = `${abs}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, input.body);
  fs.renameSync(tmp, abs);
  const stats = chunkStats(input.body);
  const now = Date.now();
  const inserted = db().tx(() => {
    const r = db().run('INSERT OR IGNORE INTO upload_chunks (upload_id, seq, bytes, sha256, received_at) VALUES (?, ?, ?, ?, ?)', [
      up.upload_id,
      input.seq,
      input.body.length,
      input.sha256,
      now,
    ]);
    if (Number(r.changes) === 0) return false;
    db().run(
      `INSERT INTO capture_chunks (upload_id, seq, start_sample, samples, peak, rms, zero_ratio, rel_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [up.upload_id, input.seq, input.startSample, stats.samples, stats.peak, stats.rms, stats.zeroRatio, path.relative(mediaRoot(), abs)],
    );
    db().run('UPDATE upload_sessions SET received_bytes = received_bytes + ?, updated_at = ? WHERE id = ?', [input.body.length, now, up.upload_id]);
    transitionUpload(up.upload_id, 'uploading', input.userId, 'chunk_received');
    return true;
  });
  if (!inserted) {
    // A concurrent PUT of the same chunk won; keep its file.
    return result('duplicate', up, input.seq);
  }
  const res = result('stored', up, input.seq);
  if (res.complete) onUploadComplete(up, input.userId);
  return res;
}

function result(status: 'stored' | 'duplicate', up: CaptureUploadRow, seq: number): PutChunkResult {
  const received = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM upload_chunks WHERE upload_id = ?', [up.upload_id])?.n ?? 0;
  const fresh = db().get<CaptureUploadRow>('SELECT * FROM capture_uploads WHERE upload_id = ?', [up.upload_id]) ?? up;
  return { status, seq, received, expected: fresh.expected_chunks, complete: uploadComplete(fresh) };
}

/** All declared chunks arrived: Uploaded (APP01-F007.6 "Uploaded vs Verified") and wake the finalize job. */
export function onUploadComplete(up: CaptureUploadRow, actor: string) {
  transitionUpload(up.upload_id, 'uploaded', actor, 'all_chunks_received');
  wakeWaiting(actor, `waiting_for_upload:${up.meeting_id}`);
}

/** Resume status for a device: which chunks the server already has per channel (APP01-F007.3/F007.6). */
export function sessionUploadStatus(userId: string, sessionId: string) {
  const s = getOwnedSession(sessionId, userId);
  const meta = getMeta(s.id);
  return {
    sessionId: s.id,
    meetingId: s.meeting_id,
    state: s.state,
    role: meta.role,
    live: LIVE_STATES.includes(s.state) && isFresh(s),
    channels: sessionUploads(s.id).map((up) => {
      const seqs = receivedSeqs(up.upload_id);
      const state = db().get<{ status: string }>('SELECT status FROM upload_sessions WHERE id = ?', [up.upload_id])?.status ?? 'queued';
      return {
        channelId: up.channel_id,
        uploadId: up.upload_id,
        received: seqs.size,
        receivedRanges: seqRanges([...seqs]),
        expected: up.expected_chunks,
        missing: up.expected_chunks != null ? missingSeqs(up.expected_chunks, seqs, 500) : [],
        uploadState: state,
        verified: !!up.verified_at,
        discarded: !!up.discarded_at,
      };
    }),
  };
}

/** Chunk rows of an upload in timeline order. */
export function uploadChunks(uploadId: string) {
  return db().all<{ upload_id: string; seq: number; start_sample: number; samples: number; peak: number; rms: number; zero_ratio: number; rel_path: string; sha256: string; bytes: number }>(
    `SELECT c.*, u.sha256, u.bytes FROM capture_chunks c JOIN upload_chunks u ON u.upload_id = c.upload_id AND u.seq = c.seq
      WHERE c.upload_id = ? ORDER BY c.start_sample, c.seq`,
    [uploadId],
  );
}

/** Remove a damaged chunk so the device sends it again (verification failure). */
export function dropChunk(uploadId: string, seq: number) {
  const row = db().get<{ rel_path: string; bytes: number }>(
    'SELECT c.rel_path, u.bytes FROM capture_chunks c JOIN upload_chunks u ON u.upload_id = c.upload_id AND u.seq = c.seq WHERE c.upload_id = ? AND c.seq = ?',
    [uploadId, seq],
  );
  db().tx(() => {
    db().run('DELETE FROM capture_chunks WHERE upload_id = ? AND seq = ?', [uploadId, seq]);
    db().run('DELETE FROM upload_chunks WHERE upload_id = ? AND seq = ?', [uploadId, seq]);
    if (row) db().run('UPDATE upload_sessions SET received_bytes = MAX(0, received_bytes - ?), updated_at = ? WHERE id = ?', [row.bytes, Date.now(), uploadId]);
  });
  if (row) {
    try {
      fs.rmSync(absolutePath(row.rel_path), { force: true });
    } catch {
      /* already gone */
    }
  }
}

/** Delete chunk files once the canonical audio is verified (rows stay as the upload record). */
export function purgeChunkFiles(uploadId: string) {
  for (const c of db().all<{ rel_path: string }>('SELECT rel_path FROM capture_chunks WHERE upload_id = ?', [uploadId])) {
    try {
      fs.rmSync(absolutePath(c.rel_path), { force: true });
    } catch {
      /* ignore */
    }
  }
  db().run('UPDATE capture_uploads SET files_purged_at = ? WHERE upload_id = ?', [Date.now(), uploadId]);
}
