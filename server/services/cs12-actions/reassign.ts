import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, conflict, notFound } from '@/server/lib/http';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { indexActionItem } from '@/server/services/cs11-knowledge/indexer';
import { getAction, getOwnedActionRow, recordActionEvent, viewContext } from './actions';

/**
 * Owner reassignment workflow (APP01-F017.2, new requirement under APP01-F039).
 * Renaming a speaker never reassigns an item. A real ownership change is a separate two-step,
 * user-authorised flow: request (preview of exactly what changes) → explicit confirmation with
 * `authorised: true`. Due date, wording, decision, status and evidence are never touched.
 * Every step is audited in action_events and audit_log (ids only).
 */
export type ReassignTarget = { kind: 'speaker'; speakerId: string } | { kind: 'me' } | { kind: 'person'; name: string };

interface ReassignRow {
  id: string;
  action_id: string;
  owner_id: string;
  from_speaker_id: string | null;
  from_display: string | null;
  from_is_me: number;
  to_speaker_id: string | null;
  to_display: string | null;
  to_is_me: number;
  reason: string | null;
  status: 'pending' | 'confirmed' | 'cancelled' | 'superseded';
  created_at: number;
  decided_at: number | null;
}

export const UNCHANGED_BY_REASSIGNMENT = ['Due date', 'Wording and decision', 'Status', 'Evidence and timestamps', 'Speaker names in the transcript'];

function label(ctx: ReturnType<typeof viewContext>, meetingId: string | null, speakerId: string | null, display: string | null, isMe: number) {
  if (isMe) return `${ctx.displayName} (you)`;
  return ctx.resolve.speakerLabel(meetingId, speakerId) ?? display ?? 'No owner';
}

function view(r: ReassignRow, meetingId: string | null, ctx: ReturnType<typeof viewContext>) {
  return {
    id: r.id,
    status: r.status,
    from: label(ctx, meetingId, r.from_speaker_id, r.from_display, r.from_is_me),
    to: label(ctx, meetingId, r.to_speaker_id, r.to_display, r.to_is_me),
    reason: r.reason,
    createdAt: r.created_at,
    decidedAt: r.decided_at,
    changes: ['Owner'],
    unchanged: UNCHANGED_BY_REASSIGNMENT,
  };
}

/** Step 1: propose a new owner. Nothing about the item changes yet. */
export function requestReassignment(userId: string, actionId: string, input: { to: ReassignTarget; reason?: string | null }) {
  const row = getOwnedActionRow(userId, actionId);
  let toSpeakerId: string | null = null;
  let toDisplay: string | null = null;
  let toIsMe = 0;
  if (input.to.kind === 'speaker') {
    if (!row.meeting_id) throw badRequest('This item is not linked to a meeting, so it has no speakers to choose from.');
    const targetId = input.to.speakerId;
    const sp = listSpeakers(row.meeting_id).find((s) => s.id === targetId);
    if (!sp) throw badRequest('That speaker is not part of this meeting.');
    toSpeakerId = sp.id;
  } else if (input.to.kind === 'me') {
    toIsMe = 1;
  } else {
    toDisplay = input.to.name.trim().slice(0, 80);
    if (!toDisplay) throw badRequest('Enter the new owner’s name.');
  }
  const same = (toIsMe && row.owner_is_me) || (toSpeakerId && toSpeakerId === row.owner_speaker_id && !row.owner_is_me) || (toDisplay && !toSpeakerId && !row.owner_speaker_id && !row.owner_is_me && toDisplay === row.owner_display);
  if (same) throw badRequest('That is already the owner.');
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run("UPDATE action_reassignments SET status = 'superseded', decided_at = ? WHERE action_id = ? AND status = 'pending'", [now, actionId]);
    db().run(
      `INSERT INTO action_reassignments (id, action_id, owner_id, requested_by, from_speaker_id, from_display, from_is_me, to_speaker_id, to_display, to_is_me, reason, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [id, actionId, userId, userId, row.owner_speaker_id, row.owner_display, row.owner_is_me, toSpeakerId, toDisplay, toIsMe, input.reason?.trim().slice(0, 300) || null, now],
    );
    recordActionEvent(actionId, userId, userId, 'reassignment_requested', { requestId: id });
  });
  const r = db().get<ReassignRow>('SELECT * FROM action_reassignments WHERE id = ?', [id])!;
  return view(r, row.meeting_id, viewContext(userId));
}

/** Step 2: confirm (requires explicit `authorised: true`) or cancel. */
export function decideReassignment(userId: string, actionId: string, requestId: string, input: { decision: 'confirm' | 'cancel'; authorised?: boolean }) {
  const row = getOwnedActionRow(userId, actionId);
  const r = db().get<ReassignRow>('SELECT * FROM action_reassignments WHERE id = ? AND action_id = ?', [requestId, actionId]);
  if (!r || r.owner_id !== userId) throw notFound('Reassignment request not found');
  if (r.status !== 'pending') throw conflict('This request has already been handled.');
  const now = Date.now();
  if (input.decision === 'cancel') {
    db().tx(() => {
      db().run("UPDATE action_reassignments SET status = 'cancelled', decided_at = ?, decided_by = ? WHERE id = ?", [now, userId, requestId]);
      recordActionEvent(actionId, userId, userId, 'reassignment_cancelled', { requestId });
    });
    return { request: view({ ...r, status: 'cancelled', decided_at: now }, row.meeting_id, viewContext(userId)), action: getAction(userId, actionId) };
  }
  if (input.authorised !== true) {
    throw new ApiError(400, 'authorisation_required', 'Confirm that you authorise this ownership change.');
  }
  // The owner must still be what the request was based on (no silent overwrite).
  if ((row.owner_speaker_id ?? null) !== (r.from_speaker_id ?? null) || (row.owner_display ?? null) !== (r.from_display ?? null) || row.owner_is_me !== r.from_is_me) {
    throw conflict('The owner changed since this request was made. Start a new reassignment.');
  }
  db().tx(() => {
    const res = db().run(
      'UPDATE action_items SET owner_speaker_id = ?, owner_display = ?, owner_is_me = ?, updated_at = ? WHERE id = ? AND owner_id = ?',
      [r.to_speaker_id, r.to_display, r.to_is_me, now, actionId, userId],
    );
    if (Number(res.changes) !== 1) throw conflict('Could not update this item. Reload and try again.');
    db().run("UPDATE action_reassignments SET status = 'confirmed', decided_at = ?, decided_by = ? WHERE id = ?", [now, userId, requestId]);
    recordActionEvent(actionId, userId, userId, 'reassigned', {
      requestId,
      fromSpeakerId: r.from_speaker_id,
      toSpeakerId: r.to_speaker_id,
      fromIsMe: !!r.from_is_me,
      toIsMe: !!r.to_is_me,
    });
    db().run('INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      newId(),
      userId,
      userId,
      'action.owner_reassigned',
      'action_item',
      actionId,
      JSON.stringify({ requestId }),
      now,
    ]);
  });
  indexActionItem(actionId);
  return { request: view({ ...r, status: 'confirmed', decided_at: now }, row.meeting_id, viewContext(userId)), action: getAction(userId, actionId) };
}

export function listReassignments(userId: string, actionId: string) {
  const row = getOwnedActionRow(userId, actionId);
  const ctx = viewContext(userId);
  return db()
    .all<ReassignRow>('SELECT * FROM action_reassignments WHERE action_id = ? ORDER BY created_at DESC LIMIT 50', [actionId])
    .map((r) => view(r, row.meeting_id, ctx));
}

/** Speakers that can be chosen as a new owner (stable ids; labels for display only). */
export function ownerCandidates(userId: string, actionId: string) {
  const row = getOwnedActionRow(userId, actionId);
  if (!row.meeting_id) return [];
  return listSpeakers(row.meeting_id).map((s) => ({ id: s.id, label: s.display_label }));
}
