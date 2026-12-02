import 'server-only';
import { db } from '@/server/db';
import { shortCode } from '@/server/lib/ids';
import { ApiError, notFound } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { CAPTURE } from './config';
import { getMeta, getOwnedSession, isFresh, LIVE_STATES, notifySession, type SessionRow } from './sessions';

/**
 * Join codes (APP01-F058 web equivalent, APP07-F018): the host shows a short code + QR; a phone
 * signed in to the SAME account enters it to join the running meeting as a separate mic channel.
 * The code is a convenience, not a credential: joining also requires the owner's session.
 */
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

export function normaliseCode(code: string) {
  return code.replace(/[\s-]/g, '').toUpperCase();
}

export function issueJoinCode(userId: string, hostSessionId: string, now = Date.now()) {
  const s = getOwnedSession(hostSessionId, userId);
  const meta = getMeta(s.id);
  if (meta.role !== 'host') throw new ApiError(409, 'not_host', 'Only the device running the meeting can invite another microphone.');
  if (!LIVE_STATES.includes(s.state)) throw new ApiError(409, 'meeting_not_live', 'Start recording first, then add another microphone.');
  if (s.join_code && (meta.join_code_expires_at ?? 0) > now + 60_000) {
    return { code: s.join_code, expiresAt: meta.join_code_expires_at! };
  }
  const expiresAt = now + CAPTURE.joinCodeTtlMs;
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = shortCode(6);
    try {
      db().tx(() => {
        db().run('UPDATE recording_sessions SET join_code = ? WHERE id = ?', [code, s.id]);
        db().run('UPDATE capture_session_meta SET join_code_expires_at = ? WHERE session_id = ?', [expiresAt, s.id]);
      });
      return { code, expiresAt };
    } catch {
      // UNIQUE collision on join_code: try another code.
    }
  }
  throw new ApiError(503, 'code_unavailable', 'Could not create a join code. Please try again.');
}

export function revokeJoinCode(userId: string, hostSessionId: string) {
  const s = getOwnedSession(hostSessionId, userId);
  db().run('UPDATE recording_sessions SET join_code = NULL WHERE id = ?', [s.id]);
  db().run('UPDATE capture_session_meta SET join_code_expires_at = NULL WHERE session_id = ?', [s.id]);
}

/** Resolve a code for the signed-in user. Codes of other accounts look exactly like unknown codes. */
export function resolveJoinCode(userId: string, rawCode: string, now = Date.now()): { host: SessionRow; meetingTitle: string } {
  rateLimit(`capture-join:${userId}`, 20, 10 * 60_000);
  const code = normaliseCode(rawCode);
  const generic = () => notFound('That code is not valid or has expired. Check that this device is signed in to the same account as the recording.');
  if (!CODE_RE.test(code)) throw generic();
  const s = db().get<SessionRow>('SELECT * FROM recording_sessions WHERE join_code = ?', [code]);
  if (!s || s.owner_id !== userId) throw generic();
  const meta = getMeta(s.id);
  if ((meta.join_code_expires_at ?? 0) < now) throw generic();
  if (!LIVE_STATES.includes(s.state) || !isFresh(s, now)) {
    throw new ApiError(409, 'meeting_not_live', 'That meeting is no longer recording, so there is nothing to join.');
  }
  notifySession(s);
  return { host: s, meetingTitle: getMeeting(s.meeting_id)?.title ?? 'Meeting' };
}
