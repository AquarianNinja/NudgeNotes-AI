import 'server-only';
import { db } from '@/server/db';
import { createAnchor, deleteAnchor, updateAnchor, type AnchorRow } from '@/server/services/cs02-core/anchors';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { notFound } from '@/server/lib/http';
import { jumpHref } from '@/components/search/model';
import { indexPassage, removeIndexedDoc } from './indexer';

/**
 * Saved passages (APP07-F047; OQ-47 resolved naming). Stored as Anchor type `saved_passage` (X-06),
 * owner-only, indexed for search, distinct from Bookmarks (recording markers) and Pins (MindNote).
 */
export interface PassageView {
  id: string;
  meetingId: string | null;
  meetingTitle: string | null;
  tMs: number | null;
  endMs: number | null;
  label: string | null;
  note: string | null;
  text: string;
  query: string | null;
  createdAt: number;
  href: string | null;
}

function toView(a: AnchorRow & { meeting_title?: string | null }): PassageView {
  let data: { text?: string; query?: string } = {};
  try {
    data = a.data_json ? JSON.parse(a.data_json) : {};
  } catch {
    data = {};
  }
  return {
    id: a.id,
    meetingId: a.meeting_id,
    meetingTitle: a.meeting_title ?? null,
    tMs: a.t_ms,
    endMs: a.end_ms,
    label: a.label,
    note: a.note,
    text: typeof data.text === 'string' ? data.text : '',
    query: typeof data.query === 'string' ? data.query : null,
    createdAt: a.created_at,
    href: a.meeting_id ? jumpHref(a.meeting_id, a.t_ms) : null,
  };
}

export function savePassage(userId: string, input: { meetingId: string; tMs: number | null; endMs?: number | null; text: string; label?: string | null; note?: string | null; segKey?: string | null; query?: string | null }) {
  const m = getOwnedMeeting(input.meetingId, userId);
  const anchor = createAnchor({
    ownerId: userId,
    meetingId: m.id,
    type: 'saved_passage',
    tMs: input.tMs,
    endMs: input.endMs ?? null,
    targetKind: input.segKey ? 'segment' : null,
    targetId: input.segKey ?? null,
    label: input.label?.trim() || null,
    note: input.note?.trim() || null,
    data: { text: input.text.slice(0, 2000), query: input.query?.slice(0, 200) ?? null },
    visibility: 'owner',
  });
  indexPassage(anchor.id);
  return toView({ ...anchor, meeting_title: m.title });
}

export function listPassages(userId: string, opts: { meetingId?: string; limit?: number } = {}) {
  const params: (string | number)[] = [userId, userId];
  let sql = `SELECT a.*, m.title AS meeting_title FROM anchors a JOIN meetings m ON m.id = a.meeting_id
              WHERE a.type = 'saved_passage' AND a.owner_id = ? AND m.owner_id = ? AND m.lifecycle_state = 'active'`;
  if (opts.meetingId) {
    sql += ' AND a.meeting_id = ?';
    params.push(opts.meetingId);
  }
  sql += opts.meetingId ? ' ORDER BY COALESCE(a.t_ms, 0)' : ' ORDER BY a.created_at DESC';
  sql += ' LIMIT ?';
  params.push(opts.limit ?? 200);
  return db().all<AnchorRow & { meeting_title: string }>(sql, params).map(toView);
}

function ownedPassage(userId: string, id: string) {
  const a = db().get<AnchorRow>("SELECT * FROM anchors WHERE id = ? AND type = 'saved_passage'", [id]);
  if (!a || a.owner_id !== userId) throw notFound('Saved passage not found');
  return a;
}

export function updatePassage(userId: string, id: string, patch: { label?: string | null; note?: string | null }) {
  ownedPassage(userId, id);
  updateAnchor(id, userId, {
    ...(patch.label !== undefined ? { label: patch.label?.trim() || null } : {}),
    ...(patch.note !== undefined ? { note: patch.note?.trim() || null } : {}),
  });
  indexPassage(id);
  const a = db().get<AnchorRow & { meeting_title: string | null }>('SELECT a.*, m.title AS meeting_title FROM anchors a LEFT JOIN meetings m ON m.id = a.meeting_id WHERE a.id = ?', [id])!;
  return toView(a);
}

export function removePassage(userId: string, id: string) {
  ownedPassage(userId, id);
  deleteAnchor(id, userId);
  removeIndexedDoc('saved_passage', id);
}
