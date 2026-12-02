import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, conflict, notFound } from '@/server/lib/http';
import { tmpDir } from '@/server/services/cs03-storage/media-store';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { UPLOAD_CHUNK_BYTES } from './config';

/**
 * Chunked, resumable uploads through route handlers (≤ 8 MB per chunk — server actions cap at 1 MB).
 * Chunks are written at their offset into one temp file, each with its own sha256, so a resumed upload
 * only re-sends missing chunks and a repeated chunk is a no-op (APP01-F007.3, APP02-F033).
 * State follows the `upload` machine (queued → uploading → uploaded → verified).
 */
export interface UploadRow {
  id: string;
  owner_id: string;
  meeting_id: string | null;
  channel_id: string | null;
  purpose: 'recording' | 'import' | 'photo' | 'attachment';
  filename: string | null;
  mime: string | null;
  total_bytes: number | null;
  received_bytes: number;
  chunk_size: number;
  status: string;
  sha256: string | null;
  asset_id: string | null;
  error_code: string | null;
  created_at: number;
  updated_at: number;
}

function uploadDir() {
  const d = path.join(tmpDir(), 'uploads');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function uploadTempPath(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw badRequest('Bad upload id');
  return path.join(uploadDir(), `${id}.part`);
}

export function getUpload(id: string) {
  return db().get<UploadRow>('SELECT * FROM upload_sessions WHERE id = ?', [id]);
}

export function getOwnedUpload(id: string, ownerId: string) {
  const u = getUpload(id);
  if (!u || u.owner_id !== ownerId) throw notFound('Upload not found');
  return u;
}

function setUploadStatus(u: UploadRow, to: string, extra: Record<string, string | number | null> = {}) {
  recordTransition('upload', u.id, u.status, to, u.owner_id);
  const fields = { status: to, updated_at: Date.now(), ...extra };
  const keys = Object.keys(fields);
  db().run(`UPDATE upload_sessions SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => fields[k as keyof typeof fields] as string | number | null), u.id]);
}

export function createUpload(input: { ownerId: string; purpose: UploadRow['purpose']; filename: string; mime: string | null; totalBytes: number }) {
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO upload_sessions (id, owner_id, purpose, filename, mime, total_bytes, received_bytes, chunk_size, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, 'queued', ?, ?)`,
    [id, input.ownerId, input.purpose, input.filename.slice(0, 255), input.mime, input.totalBytes, UPLOAD_CHUNK_BYTES, now, now],
  );
  recordTransition('upload', id, null, 'queued', input.ownerId);
  // Pre-size the temp file so chunks can land in any order.
  const fd = fs.openSync(uploadTempPath(id), 'w');
  fs.closeSync(fd);
  return getUpload(id)!;
}

export function chunkCount(u: Pick<UploadRow, 'total_bytes' | 'chunk_size'>) {
  return Math.max(1, Math.ceil((u.total_bytes ?? 0) / u.chunk_size));
}

export function receivedSeqs(uploadId: string): number[] {
  return db().all<{ seq: number }>('SELECT seq FROM upload_chunks WHERE upload_id = ? ORDER BY seq', [uploadId]).map((r) => r.seq);
}

/** Write one chunk. Idempotent: the same seq with the same hash is accepted again without rewriting. */
export function receiveChunk(u: UploadRow, seq: number, bytes: Uint8Array, expectedSha256: string | null) {
  if (!['queued', 'uploading', 'paused', 'upload_failed', 'waiting_for_connection'].includes(u.status)) throw conflict('This upload is already complete.');
  const n = chunkCount(u);
  if (!Number.isInteger(seq) || seq < 0 || seq >= n) throw badRequest('Chunk number out of range');
  const total = u.total_bytes ?? 0;
  const expectedLen = seq === n - 1 ? total - seq * u.chunk_size : u.chunk_size;
  if (bytes.byteLength !== expectedLen) throw badRequest('Chunk has the wrong size', { expected: expectedLen, got: bytes.byteLength });
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (expectedSha256 && expectedSha256.toLowerCase() !== sha) throw new ApiError(422, 'chunk_corrupt', 'Chunk checksum mismatch — it will be re-sent.');
  const existing = db().get<{ sha256: string }>('SELECT sha256 FROM upload_chunks WHERE upload_id = ? AND seq = ?', [u.id, seq]);
  if (existing?.sha256 === sha) return { received: receivedSeqs(u.id).length, total: n, duplicate: true };
  const fd = fs.openSync(uploadTempPath(u.id), 'r+');
  try {
    fs.writeSync(fd, bytes, 0, bytes.byteLength, seq * u.chunk_size);
  } finally {
    fs.closeSync(fd);
  }
  db().tx(() => {
    db().run('INSERT OR REPLACE INTO upload_chunks (upload_id, seq, bytes, sha256, received_at) VALUES (?, ?, ?, ?, ?)', [u.id, seq, bytes.byteLength, sha, Date.now()]);
    const sum = db().get<{ s: number }>('SELECT COALESCE(SUM(bytes), 0) AS s FROM upload_chunks WHERE upload_id = ?', [u.id])?.s ?? 0;
    const cur = getUpload(u.id)!;
    if (cur.status !== 'uploading') setUploadStatus(cur, 'uploading', { received_bytes: sum });
    else db().run('UPDATE upload_sessions SET received_bytes = ?, updated_at = ? WHERE id = ?', [sum, Date.now(), u.id]);
  });
  return { received: receivedSeqs(u.id).length, total: n, duplicate: false };
}

/** All chunks present and sizes add up → 'uploaded'. Integrity of the whole file is verified in the job. */
export function finishUpload(u: UploadRow) {
  if (u.status === 'uploaded' || u.status === 'verified') return u;
  const n = chunkCount(u);
  const seqs = receivedSeqs(u.id);
  if (seqs.length !== n) throw new ApiError(409, 'upload_incomplete', 'Some parts of the file have not arrived yet.', { missing: missingSeqs(n, seqs).slice(0, 200) });
  const size = fs.statSync(uploadTempPath(u.id)).size;
  if (size !== u.total_bytes) throw new ApiError(409, 'upload_size_mismatch', 'The uploaded size does not match the file.');
  const fresh = getUpload(u.id)!;
  if (fresh.status !== 'uploading') setUploadStatus(fresh, 'uploading');
  setUploadStatus(getUpload(u.id)!, 'uploaded', { received_bytes: size });
  return getUpload(u.id)!;
}

export function markVerified(uploadId: string, assetId: string, sha256: string) {
  const u = getUpload(uploadId);
  if (!u || u.status === 'verified') return;
  setUploadStatus(u, 'verified', { asset_id: assetId, sha256 });
}

export function missingSeqs(total: number, have: number[]) {
  const s = new Set(have);
  const out: number[] = [];
  for (let i = 0; i < total; i++) if (!s.has(i)) out.push(i);
  return out;
}

export function uploadView(u: UploadRow) {
  const n = chunkCount(u);
  const have = receivedSeqs(u.id);
  return {
    id: u.id,
    status: u.status,
    totalBytes: u.total_bytes,
    receivedBytes: u.received_bytes,
    chunkSize: u.chunk_size,
    chunkCount: n,
    missing: missingSeqs(n, have),
  };
}
