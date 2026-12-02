import 'server-only';
import { db } from '@/server/db';
import type { SQLInputValue } from 'node:sqlite';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { recordTransition, canTransition, InvalidTransition } from '@/server/services/cs02-core/state-registry';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { indexActionItem } from '@/server/services/cs11-knowledge/indexer';
import {
  ATTENTION_CATEGORIES,
  CLOSED_STATUSES,
  OPEN_STATUSES,
  normaliseAiPriority,
  normaliseCategory,
  normaliseUrgency,
  type ActionCategory,
  type ActionView,
  type DueFilter,
} from '@/components/actions/model';
import { evidenceResolver } from './evidence';

/**
 * Unified AI Action and Follow-Up Center (CS-12, APP01-F052). One centre for attended, bot-attended
 * and imported meetings. Items are INSERTED by notes generation (CS-10) into `action_items`; this
 * service reads and updates them and supports manual creation.
 * - Statuses come from the `action` machine (X-05) via recordTransition + an action_events audit row.
 * - Mentions never become accepted commitments: `accepted_at` is only set by an explicit Accept.
 * - Owners are stable ids (APP01-F017.2): labels resolve at render time; ownership changes only via
 *   the separate, user-authorised reassignment workflow (reassign.ts).
 */
export interface ActionRow {
  id: string;
  owner_id: string;
  meeting_id: string | null;
  category: string;
  title: string;
  detail: string | null;
  owner_speaker_id: string | null;
  owner_display: string | null;
  due_text: string | null;
  due_at: number | null;
  status: string;
  stated_urgency: string | null;
  ai_priority: string | null;
  evidence_json: string;
  source_version_id: string | null;
  accepted_at: number | null;
  created_at: number;
  updated_at: number;
  origin: string;
  owner_is_me: number;
  draft_artifact_id: string | null;
  status_changed_at: number | null;
}

type Joined = ActionRow & {
  m_title: string | null;
  m_source: string | null;
  m_client: string | null;
  m_project: string | null;
  m_at: number | null;
  has_note: number;
  pending_reassign: number;
};

export function recordActionEvent(actionId: string, ownerId: string, actorId: string | null, kind: string, data?: Record<string, unknown>) {
  db().run('INSERT INTO action_events (id, action_id, owner_id, actor_id, kind, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    newId(),
    actionId,
    ownerId,
    actorId,
    kind,
    data ? JSON.stringify(data) : null,
    Date.now(),
  ]);
}

const BASE_SELECT = `
  SELECT a.*, m.title AS m_title, m.source AS m_source, m.client AS m_client, m.project AS m_project,
         COALESCE(m.started_at, m.created_at) AS m_at,
         EXISTS (SELECT 1 FROM personal_notes pn WHERE pn.owner_id = a.owner_id AND pn.kind = 'action_note' AND pn.linked_kind = 'action_item'
                 AND pn.linked_id = a.id AND pn.deleted_at IS NULL AND pn.body != '') AS has_note,
         EXISTS (SELECT 1 FROM action_reassignments r WHERE r.action_id = a.id AND r.status = 'pending') AS pending_reassign
    FROM action_items a
    LEFT JOIN meetings m ON m.id = a.meeting_id`;

/**
 * Visible = owned by the user, not hidden by the lifecycle service (CS-16 `lifecycle_hidden_at`), and
 * (no meeting, or meeting owned + active). Discarded meetings leave the Action Center (APP01-F060.2).
 */
const VISIBLE = `a.owner_id = ? AND a.lifecycle_hidden_at IS NULL AND (a.meeting_id IS NULL OR (m.owner_id = a.owner_id AND m.lifecycle_state = 'active'))`;

export function getOwnedActionRow(userId: string, actionId: string): Joined {
  const row = db().get<Joined>(`${BASE_SELECT} WHERE a.id = ? AND ${VISIBLE}`, [actionId, userId]);
  if (!row) throw notFound('Action not found');
  return row;
}

function userNames(userId: string) {
  const u = getUserById(userId);
  const names = new Set<string>();
  if (u) {
    const dn = u.display_name.trim().toLowerCase();
    if (dn) {
      names.add(dn);
      const first = dn.split(/\s+/)[0];
      if (first && first.length > 1) names.add(first);
    }
    names.add(u.email.split('@')[0].toLowerCase());
  }
  return { names, displayName: u?.display_name ?? 'You' };
}

/** Day window in the user's timezone (for due filters). */
export function dayBounds(now: number, tz: string) {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(now))
        .map((p) => [p.type, p.value]),
    );
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    const offset = asUtc - Math.floor(now / 1000) * 1000;
    const start = Date.UTC(+parts.year, +parts.month - 1, +parts.day) - offset;
    return { start, end: start + 86_400_000 };
  } catch {
    const d = new Date(now);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return { start, end: start + 86_400_000 };
  }
}

export interface ViewContext {
  userId: string;
  names: Set<string>;
  displayName: string;
  today: { start: number; end: number };
  resolve: ReturnType<typeof evidenceResolver>;
}

/** `audience: 'recipient'` hides contact-only speaker names (used for MCP and other integrations — APP07-F010). */
export function viewContext(userId: string, now = Date.now(), audience: 'owner' | 'recipient' = 'owner'): ViewContext {
  const { names, displayName } = userNames(userId);
  return { userId, names, displayName, today: dayBounds(now, getSettings(userId).timezone), resolve: evidenceResolver(audience) };
}

export function toView(r: Joined, ctx: ViewContext): ActionView {
  const category = normaliseCategory(r.category);
  const ownerLabel = r.owner_is_me ? ctx.displayName : ctx.resolve.speakerLabel(r.meeting_id, r.owner_speaker_id) ?? r.owner_display ?? null;
  const isMe = !!r.owner_is_me || (!!ownerLabel && ctx.names.has(ownerLabel.trim().toLowerCase()));
  const open = (OPEN_STATUSES as readonly string[]).includes(r.status);
  const overdue = open && r.due_at != null && r.due_at < ctx.today.start;
  const hasDraft = !!r.draft_artifact_id;
  const attention =
    open && ((ATTENTION_CATEGORIES as string[]).includes(category) || isMe || r.status === 'draft_prepared' || r.status === 'awaiting_clarification');
  return {
    id: r.id,
    title: r.title,
    detail: r.detail,
    category,
    status: r.status,
    origin: r.origin === 'manual' ? 'manual' : 'ai',
    accepted: r.accepted_at != null,
    acceptedAt: r.accepted_at,
    owner: { label: ownerLabel, speakerId: r.owner_speaker_id, isMe },
    dueText: r.due_text,
    dueAt: r.due_at,
    overdue,
    statedUrgency: normaliseUrgency(r.stated_urgency),
    aiPriority: normaliseAiPriority(r.ai_priority),
    attention,
    meeting: r.meeting_id
      ? { id: r.meeting_id, title: r.m_title ?? 'Untitled', source: r.m_source ?? 'browser', client: r.m_client, project: r.m_project, at: r.m_at }
      : null,
    evidence: ctx.resolve.evidence(r.meeting_id, r.evidence_json),
    hasDraft,
    hasNote: !!r.has_note,
    pendingReassignment: !!r.pending_reassign,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export interface ActionFilters {
  view?: 'attention' | 'open' | 'closed' | 'all';
  category?: ActionCategory;
  status?: string;
  meetingId?: string;
  client?: string;
  project?: string;
  source?: string;
  priority?: 'urgent' | 'high' | 'medium' | 'normal' | 'low';
  due?: DueFilter;
  q?: string;
  limit?: number;
}

function matchesPriority(v: ActionView, p: NonNullable<ActionFilters['priority']>) {
  if (p === 'urgent') return v.statedUrgency === 'urgent';
  if (p === 'high') return v.statedUrgency === 'high' || v.statedUrgency === 'urgent' || v.aiPriority === 'high';
  if (p === 'medium' || p === 'normal') return v.statedUrgency === 'normal' || v.aiPriority === 'medium';
  return v.statedUrgency === 'low' || v.aiPriority === 'low';
}

function matchesDue(v: ActionView, due: DueFilter, today: { start: number; end: number }) {
  if (due === 'any') return true;
  if (due === 'none') return v.dueAt == null;
  if (v.dueAt == null) return false;
  if (due === 'overdue') return v.overdue;
  if (due === 'today') return v.dueAt >= today.start && v.dueAt < today.end;
  return v.dueAt >= today.start && v.dueAt < today.start + 7 * 86_400_000;
}

/** List with filters by meeting, client, project, source, priority, due date, status and category (APP01-F052). */
export function listActions(userId: string, f: ActionFilters = {}, opts: { audience?: 'owner' | 'recipient' } = {}) {
  const where = [VISIBLE];
  const params: SQLInputValue[] = [userId];
  if (f.meetingId) {
    where.push('a.meeting_id = ?');
    params.push(f.meetingId);
  }
  if (f.client) {
    where.push('m.client = ? COLLATE NOCASE');
    params.push(f.client);
  }
  if (f.project) {
    where.push('m.project = ? COLLATE NOCASE');
    params.push(f.project);
  }
  if (f.source) {
    where.push('m.source = ?');
    params.push(f.source);
  }
  if (f.q?.trim()) {
    where.push("(a.title LIKE ? ESCAPE '\\' OR a.detail LIKE ? ESCAPE '\\')");
    const like = `%${f.q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    params.push(like, like);
  }
  const rows = db().all<Joined>(`${BASE_SELECT} WHERE ${where.join(' AND ')} ORDER BY COALESCE(a.due_at, 9e15), a.created_at DESC LIMIT 2000`, params);
  const ctx = viewContext(userId, Date.now(), opts.audience ?? 'owner');
  const all = rows.map((r) => toView(r, ctx));

  const view = f.view ?? 'attention';
  const inView = (v: ActionView) =>
    view === 'all' ? true : view === 'closed' ? (CLOSED_STATUSES as readonly string[]).includes(v.status) : view === 'attention' ? v.attention : (OPEN_STATUSES as readonly string[]).includes(v.status);
  const passesOther = (v: ActionView) =>
    (!f.status || v.status === f.status) && (!f.priority || matchesPriority(v, f.priority)) && matchesDue(v, f.due ?? 'any', ctx.today);
  const inCategory = (v: ActionView) => !f.category || (f.category === 'draft_response' ? v.category === 'draft_response' || v.hasDraft : v.category === f.category);

  const base = all.filter((v) => inView(v) && passesOther(v));
  const byCategory: Record<string, number> = {};
  for (const v of base) {
    byCategory[v.category] = (byCategory[v.category] ?? 0) + 1;
    if (v.hasDraft && v.category !== 'draft_response') byCategory.draft_response = (byCategory.draft_response ?? 0) + 1;
  }
  const items = base.filter(inCategory);
  // Attention first, then overdue, then by due date.
  items.sort((a, b) => Number(b.overdue) - Number(a.overdue) || (a.dueAt ?? 9e15) - (b.dueAt ?? 9e15) || b.createdAt - a.createdAt);

  const facetRows = all;
  const uniq = (xs: (string | null | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b));
  const meetingsMap = new Map<string, string>();
  for (const v of facetRows) if (v.meeting) meetingsMap.set(v.meeting.id, v.meeting.title);

  return {
    items: items.slice(0, f.limit ?? 300),
    total: items.length,
    counts: {
      attention: all.filter((v) => v.attention).length,
      open: all.filter((v) => (OPEN_STATUSES as readonly string[]).includes(v.status)).length,
      closed: all.filter((v) => (CLOSED_STATUSES as readonly string[]).includes(v.status)).length,
      all: all.length,
      byCategory,
    },
    facets: {
      meetings: [...meetingsMap.entries()].map(([id, title]) => ({ id, title })).sort((a, b) => a.title.localeCompare(b.title)),
      clients: uniq(facetRows.map((v) => v.meeting?.client)),
      projects: uniq(facetRows.map((v) => v.meeting?.project)),
      sources: uniq(facetRows.map((v) => v.meeting?.source)),
    },
  };
}

export function getAction(userId: string, actionId: string): ActionView {
  return toView(getOwnedActionRow(userId, actionId), viewContext(userId));
}

/** Manual creation (APP01-F052). A user-created item is an explicit commitment, so it is accepted. */
export function createAction(
  userId: string,
  input: { title: string; detail?: string | null; category?: ActionCategory; meetingId?: string | null; dueAt?: number | null; dueText?: string | null; ownerIsMe?: boolean; ownerDisplay?: string | null; statedUrgency?: string | null },
) {
  if (input.meetingId) getOwnedMeeting(input.meetingId, userId);
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT INTO action_items (id, owner_id, meeting_id, category, title, detail, owner_display, owner_is_me, due_text, due_at, status, stated_urgency,
                                 evidence_json, accepted_at, origin, created_at, updated_at, status_changed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'needs_review', ?, '[]', ?, 'manual', ?, ?, ?)`,
      [
        id,
        userId,
        input.meetingId ?? null,
        input.category ?? 'assigned_action',
        input.title.trim(),
        input.detail?.trim() || null,
        input.ownerIsMe === false ? input.ownerDisplay?.trim() || null : null,
        input.ownerIsMe === false ? 0 : 1,
        input.dueText?.trim() || null,
        input.dueAt ?? null,
        input.statedUrgency ?? null,
        now,
        now,
        now,
        now,
      ],
    );
    recordTransition('action', id, null, 'needs_review', userId, 'manual_create');
    recordTransition('action', id, 'needs_review', 'pending_response', userId, 'manual_create');
    db().run("UPDATE action_items SET status = 'pending_response' WHERE id = ?", [id]);
    recordActionEvent(id, userId, userId, 'created', { origin: 'manual' });
  });
  indexActionItem(id);
  return getAction(userId, id);
}

/** Edit wording or deadline (explicit user action, audited). Owners are NOT editable here — see reassign.ts. */
export function editAction(userId: string, actionId: string, patch: { title?: string; detail?: string | null; dueAt?: number | null; dueText?: string | null; category?: ActionCategory }) {
  const row = getOwnedActionRow(userId, actionId);
  const sets: string[] = [];
  const params: SQLInputValue[] = [];
  const changed: string[] = [];
  if (patch.title !== undefined && patch.title.trim() !== row.title) {
    if (!patch.title.trim()) throw badRequest('Title cannot be empty');
    sets.push('title = ?');
    params.push(patch.title.trim());
    changed.push('title');
  }
  if (patch.detail !== undefined && (patch.detail?.trim() || null) !== row.detail) {
    sets.push('detail = ?');
    params.push(patch.detail?.trim() || null);
    changed.push('detail');
  }
  if (patch.dueAt !== undefined && patch.dueAt !== row.due_at) {
    sets.push('due_at = ?');
    params.push(patch.dueAt);
    changed.push('due_at');
  }
  if (patch.dueText !== undefined && (patch.dueText?.trim() || null) !== row.due_text) {
    sets.push('due_text = ?');
    params.push(patch.dueText?.trim() || null);
    changed.push('due_text');
  }
  if (patch.category !== undefined && patch.category !== normaliseCategory(row.category)) {
    sets.push('category = ?');
    params.push(patch.category);
    changed.push('category');
  }
  if (!sets.length) return getAction(userId, actionId);
  db().tx(() => {
    db().run(`UPDATE action_items SET ${sets.join(', ')}, updated_at = ? WHERE id = ? AND owner_id = ?`, [...params, Date.now(), actionId, userId]);
    recordActionEvent(actionId, userId, userId, 'edited', { fields: changed });
  });
  indexActionItem(actionId);
  return getAction(userId, actionId);
}

/** Status change through the State Machine Registry (X-05), with audit. */
export function transitionAction(userId: string, actionId: string, to: string, reason?: string | null, actorId: string | null = userId) {
  const row = getOwnedActionRow(userId, actionId);
  const from = row.status;
  if (from === to) return getAction(userId, actionId);
  try {
    db().tx(() => {
      recordTransition('action', actionId, from, to, actorId, reason?.slice(0, 200) ?? undefined);
      const res = db().run('UPDATE action_items SET status = ?, status_changed_at = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND status = ?', [
        to,
        Date.now(),
        Date.now(),
        actionId,
        userId,
        from,
      ]);
      if (Number(res.changes) === 0) throw new ApiError(409, 'conflict', 'This item changed elsewhere. Reload to see the latest.');
      recordActionEvent(actionId, userId, actorId, 'status', { from, to });
    });
  } catch (err) {
    if (err instanceof InvalidTransition) throw new ApiError(409, 'invalid_transition', `You can't move this item from “${from}” to “${to}”.`, { from, to });
    throw err;
  }
  return getAction(userId, actionId);
}

/** Explicit acceptance of a commitment (the only way accepted_at is set for AI-extracted items). */
export function acceptAction(userId: string, actionId: string) {
  const row = getOwnedActionRow(userId, actionId);
  if (row.accepted_at) return getAction(userId, actionId);
  if ((CLOSED_STATUSES as readonly string[]).includes(row.status)) throw new ApiError(409, 'closed', 'Reopen this item before accepting it.');
  db().tx(() => {
    db().run('UPDATE action_items SET accepted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [Date.now(), Date.now(), actionId, userId]);
    recordActionEvent(actionId, userId, userId, 'accepted');
  });
  // Reviewed → no longer "Needs Review".
  if (row.status === 'needs_review' && canTransition('action', 'needs_review', 'pending_response')) transitionAction(userId, actionId, 'pending_response', 'accepted');
  return getAction(userId, actionId);
}

export function actionEvents(userId: string, actionId: string) {
  getOwnedActionRow(userId, actionId);
  return db()
    .all<{ id: string; kind: string; data_json: string | null; at: number; actor_id: string | null }>('SELECT id, kind, data_json, at, actor_id FROM action_events WHERE action_id = ? ORDER BY at DESC, id DESC LIMIT 100', [actionId])
    .map((e) => ({ id: e.id, kind: e.kind, data: e.data_json ? (JSON.parse(e.data_json) as Record<string, unknown>) : null, at: e.at, byMe: e.actor_id === userId }));
}
