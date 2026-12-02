import 'server-only';
import { db } from '@/server/db';
import { ApiError } from '@/server/lib/http';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { latestState } from '@/server/services/cs04-capture/machine-path';
import {
  changeSessionState,
  getMeta,
  getOwnedSession,
  isFresh,
  sessionUploads,
  sweepStaleSessions,
  type SessionRow,
} from '@/server/services/cs04-capture/sessions';

/**
 * Recovery & Continuity Center, server side (APP01-F007.4, APP01-F007.6).
 * The device that recorded holds the full local copy and recovers it itself (it never reopens the
 * microphone automatically). This file covers what the server knows: sessions whose device went
 * silent, how much of their audio arrived, and "save what was uploaded" when the device is gone.
 */
export interface ServerRecoveryItem {
  sessionId: string;
  meetingId: string;
  meetingTitle: string;
  role: 'host' | 'channel';
  deviceLabel: string | null;
  state: string;
  recoveryState: string | null;
  lastHeartbeat: number | null;
  uploadedMs: number;
  uploadedChunks: number;
  startedAt: number | null;
}

export function serverRecoveryItems(ownerId: string, now = Date.now()): ServerRecoveryItem[] {
  sweepStaleSessions(ownerId, now);
  const rows = db().all<SessionRow>(
    `SELECT * FROM recording_sessions WHERE owner_id = ? AND state IN ('recovery_available','recovered','interrupted') ORDER BY created_at DESC LIMIT 50`,
    [ownerId],
  );
  return rows
    .filter((s) => s.state !== 'interrupted' || !isFresh(s, now))
    .map((s) => {
      const meta = getMeta(s.id);
      const m = getMeeting(s.meeting_id);
      const agg = db().get<{ n: number; samples: number | null }>(
        `SELECT COUNT(*) AS n, SUM(c.samples) AS samples FROM capture_chunks c JOIN capture_uploads cu ON cu.upload_id = c.upload_id WHERE cu.session_id = ?`,
        [s.id],
      );
      return {
        sessionId: s.id,
        meetingId: s.meeting_id,
        meetingTitle: m?.title ?? 'Meeting',
        role: meta.role,
        deviceLabel: s.device_label,
        state: s.state,
        recoveryState: latestState('recovery', s.id),
        lastHeartbeat: s.last_heartbeat,
        uploadedMs: Math.round((agg?.samples ?? 0) / 16),
        uploadedChunks: agg?.n ?? 0,
        startedAt: s.started_at,
      };
    });
}

/**
 * The owner chose to keep only what reached the server (the recording device is lost or wiped).
 * Missing parts stay silent and are marked as gaps; nothing pretends to be continuous.
 */
export function saveUploadedAudio(userId: string, sessionId: string) {
  const s = getOwnedSession(sessionId, userId);
  if (!['recovery_available', 'interrupted', 'recovered'].includes(s.state) || (s.state === 'interrupted' && isFresh(s))) {
    throw new ApiError(409, 'not_recoverable', 'This recording is still active on its device, or already saved.');
  }
  const now = Date.now();
  db().tx(() => {
    for (const up of sessionUploads(s.id)) {
      const agg = db().get<{ maxSeq: number | null; samples: number | null }>(
        'SELECT MAX(seq) AS maxSeq, SUM(samples) AS samples FROM capture_chunks WHERE upload_id = ?',
        [up.upload_id],
      );
      db().run('UPDATE capture_uploads SET expected_chunks = ?, expected_samples = ?, declared_at = ?, accept_partial = 1 WHERE upload_id = ?', [
        (agg?.maxSeq ?? -1) + 1,
        agg?.samples ?? 0,
        now,
        up.upload_id,
      ]);
    }
  });
  if (s.state !== 'recovered') changeSessionState(userId, s.id, { to: 'recovered', reason: 'saved_uploaded_audio', recovery: { incomplete: true } });
  return changeSessionState(userId, s.id, { to: 'saved', reason: 'saved_uploaded_audio', channels: [] });
}
