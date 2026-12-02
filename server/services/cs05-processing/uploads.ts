import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { advanceMachine } from '@/server/services/cs04-capture/machine-path';

/**
 * Recording uploads (CS-05, APP01-F007.3 / F007.6). The server-side view of the `upload` machine:
 * queued → uploading → uploaded → verified (upload_failed when verification finds a bad chunk).
 * Device-only states (Saved Offline, Waiting for Connection, Paused) are shown from the device's
 * local store; the server never pretends to know them.
 */
export interface UploadSessionRow {
  id: string;
  owner_id: string;
  meeting_id: string | null;
  channel_id: string | null;
  purpose: string;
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

export function createRecordingUpload(input: { ownerId: string; meetingId: string; channelId: string; chunkSize: number }): UploadSessionRow {
  const id = newId();
  const now = Date.now();
  recordTransition('upload', id, null, 'queued', input.ownerId, 'recording_started');
  db().run(
    `INSERT INTO upload_sessions (id, owner_id, meeting_id, channel_id, purpose, mime, chunk_size, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'recording', 'audio/L16;rate=16000', ?, 'queued', ?, ?)`,
    [id, input.ownerId, input.meetingId, input.channelId, input.chunkSize, now, now],
  );
  return getUpload(id)!;
}

export function getUpload(id: string) {
  return db().get<UploadSessionRow>('SELECT * FROM upload_sessions WHERE id = ?', [id]);
}

/** Move an upload to `to` through valid states; no-op when not reachable (e.g. already verified). */
export function transitionUpload(id: string, to: string, actor: string | null, reason?: string, extra: { errorCode?: string | null } = {}) {
  const u = getUpload(id);
  if (!u) return null;
  const path = advanceMachine('upload', id, u.status, to, actor, reason);
  if (!path || !path.length) return u;
  db().run('UPDATE upload_sessions SET status = ?, error_code = ?, updated_at = ? WHERE id = ?', [
    to,
    extra.errorCode !== undefined ? extra.errorCode : to === 'upload_failed' ? u.error_code : null,
    Date.now(),
    id,
  ]);
  return getUpload(id)!;
}

export interface UploadView {
  id: string;
  meetingId: string | null;
  meetingTitle: string | null;
  channelId: string | null;
  sessionId: string | null;
  deviceLabel: string | null;
  state: string;
  receivedChunks: number;
  expectedChunks: number | null;
  receivedBytes: number;
  receivedMs: number;
  verified: boolean;
  discarded: boolean;
  errorCode: string | null;
  updatedAt: number;
}

interface UploadListRow {
  id: string;
  meeting_id: string | null;
  channel_id: string | null;
  status: string;
  received_bytes: number;
  error_code: string | null;
  updated_at: number;
  title: string | null;
  session_id: string | null;
  device_label: string | null;
  expected_chunks: number | null;
  verified_at: number | null;
  discarded_at: number | null;
  received_chunks: number;
  received_samples: number | null;
}

const UPLOAD_LIST_SQL = `
  SELECT u.id, u.meeting_id, u.channel_id, u.status, u.received_bytes, u.error_code, u.updated_at,
         m.title, cu.session_id, rs.device_label, cu.expected_chunks, cu.verified_at, cu.discarded_at,
         (SELECT COUNT(*) FROM upload_chunks c WHERE c.upload_id = u.id) AS received_chunks,
         (SELECT SUM(samples) FROM capture_chunks c WHERE c.upload_id = u.id) AS received_samples
    FROM upload_sessions u
    LEFT JOIN meetings m ON m.id = u.meeting_id
    LEFT JOIN capture_uploads cu ON cu.upload_id = u.id
    LEFT JOIN recording_sessions rs ON rs.id = cu.session_id`;

function toView(r: UploadListRow): UploadView {
  return {
    id: r.id,
    meetingId: r.meeting_id,
    meetingTitle: r.title,
    channelId: r.channel_id,
    sessionId: r.session_id,
    deviceLabel: r.device_label,
    state: r.status,
    receivedChunks: r.received_chunks,
    expectedChunks: r.expected_chunks,
    receivedBytes: r.received_bytes,
    receivedMs: Math.round((r.received_samples ?? 0) / 16),
    verified: !!r.verified_at,
    discarded: !!r.discarded_at,
    errorCode: r.error_code,
    updatedAt: r.updated_at,
  };
}

/** Server view of the owner's recording uploads, newest first (Processing Center). */
export function listUploads(ownerId: string, opts: { limit?: number; activeOnly?: boolean } = {}): UploadView[] {
  const rows = db().all<UploadListRow>(
    `${UPLOAD_LIST_SQL}
      WHERE u.owner_id = ? AND u.purpose = 'recording' ${opts.activeOnly ? "AND u.status != 'verified'" : ''}
      ORDER BY u.updated_at DESC LIMIT ?`,
    [ownerId, opts.limit ?? 50],
  );
  return rows.map(toView);
}

export function getUploadView(ownerId: string, uploadId: string): UploadView | null {
  const row = db().get<UploadListRow>(`${UPLOAD_LIST_SQL} WHERE u.owner_id = ? AND u.id = ?`, [ownerId, uploadId]);
  return row ? toView(row) : null;
}
