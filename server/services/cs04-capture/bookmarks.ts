import 'server-only';
import { db } from '@/server/db';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { createAnchor, deleteAnchor, listAnchors, updateAnchor, type AnchorRow } from '@/server/services/cs02-core/anchors';
import { findClientOp, saveClientOp } from './client-ops';
import { getMeta, timelineAt, type SessionRow } from './sessions';

/**
 * Bookmarks (APP01-F059): tap-to-bookmark timestamped markers stored as Anchors (X-06, T-4.6).
 * Web button + `B` key today; the same REST endpoint serves a future Watch client, which may omit
 * the timestamp — the server then reads the live meeting timeline.
 */
export interface BookmarkDto {
  id: string;
  meetingId: string;
  tMs: number | null;
  label: string | null;
  note: string | null;
  source: string;
  createdAt: number;
}

function toDto(a: AnchorRow): BookmarkDto {
  let source = 'web';
  try {
    source = (a.data_json ? (JSON.parse(a.data_json) as { source?: string }).source : undefined) ?? 'web';
  } catch {
    /* default */
  }
  return { id: a.id, meetingId: a.meeting_id!, tMs: a.t_ms, label: a.label, note: a.note, source, createdAt: a.created_at };
}

/** Current timeline position of the meeting's live host session (for clients that cannot know it). */
export function liveTimelineMs(meetingId: string, ownerId: string, now = Date.now()): number | null {
  const host = db().get<SessionRow>(
    `SELECT s.* FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id
      WHERE s.meeting_id = ? AND s.owner_id = ? AND m.role = 'host' AND s.state IN ('recording','paused','interrupted')
      ORDER BY s.created_at DESC LIMIT 1`,
    [meetingId, ownerId],
  );
  if (!host) return null;
  return timelineAt(getMeta(host.id), now);
}

export function addBookmark(input: { userId: string; meetingId: string; tMs?: number | null; label?: string | null; clientId?: string | null; source?: 'web' | 'watch' | 'api' }): BookmarkDto {
  const meeting = getOwnedMeeting(input.meetingId, input.userId);
  const prior = findClientOp(input.userId, input.clientId, 'bookmark');
  if (prior) {
    const a = db().get<AnchorRow>('SELECT * FROM anchors WHERE id = ? AND owner_id = ?', [prior, input.userId]);
    if (a) return toDto(a);
  }
  let tMs = input.tMs ?? null;
  if (tMs == null) tMs = liveTimelineMs(meeting.id, input.userId);
  if (tMs == null) throw new ApiError(400, 'timestamp_required', 'This meeting is not recording, so the bookmark needs a timestamp.');
  if (!Number.isFinite(tMs) || tMs < 0 || tMs > 48 * 3600_000) throw badRequest('Invalid timestamp');
  const label = input.label?.trim().slice(0, 120) || null;
  const a = createAnchor({
    ownerId: input.userId,
    meetingId: meeting.id,
    type: 'bookmark',
    tMs: Math.round(tMs),
    label,
    data: { source: input.source ?? 'web' },
  });
  saveClientOp(input.userId, input.clientId, 'bookmark', a.id);
  return toDto(a);
}

export function listBookmarks(userId: string, meetingId: string): BookmarkDto[] {
  getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  return listAnchors(meetingId, userId, ['bookmark']).map(toDto);
}

function ownedBookmark(userId: string, meetingId: string, anchorId: string) {
  const a = db().get<AnchorRow>("SELECT * FROM anchors WHERE id = ? AND owner_id = ? AND meeting_id = ? AND type = 'bookmark'", [anchorId, userId, meetingId]);
  if (!a) throw notFound('Bookmark not found');
  return a;
}

export function updateBookmark(userId: string, meetingId: string, anchorId: string, patch: { label?: string | null; note?: string | null; tMs?: number }) {
  ownedBookmark(userId, meetingId, anchorId);
  const p: Parameters<typeof updateAnchor>[2] = {};
  if (patch.label !== undefined) p.label = patch.label?.trim().slice(0, 120) || null;
  if (patch.note !== undefined) p.note = patch.note?.trim().slice(0, 2000) || null;
  if (patch.tMs !== undefined) {
    if (!Number.isFinite(patch.tMs) || patch.tMs < 0) throw badRequest('Invalid timestamp');
    p.t_ms = Math.round(patch.tMs);
  }
  updateAnchor(anchorId, userId, p);
  return toDto(ownedBookmark(userId, meetingId, anchorId));
}

export function removeBookmark(userId: string, meetingId: string, anchorId: string) {
  ownedBookmark(userId, meetingId, anchorId);
  deleteAnchor(anchorId, userId);
}
