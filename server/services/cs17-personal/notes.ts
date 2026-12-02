import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { indexThought, removeThought } from '@/server/services/cs11-knowledge/index-writer';

/**
 * One Personal Notes store (X-07) — the Office Diary (APP07-F024, module M14).
 * Every private-note surface writes here with a `kind` and link type. Everything in this store is
 * owner-only: no function in this file returns a note to anyone but its owner, and nothing here is
 * ever written to the shared search index, notes, summaries, team actions or exports.
 * Non-owners always get 404 (existence is never revealed).
 */
export type PersonalNoteKind = 'my_thought' | 'personal_summary' | 'recipient_note' | 'action_note' | 'mindnote_annotation' | 'pin_note';
export type NoteSource = 'typed' | 'dictated' | 'ai';

export const READ_ONLY_KINDS: PersonalNoteKind[] = ['personal_summary', 'recipient_note', 'action_note', 'mindnote_annotation', 'pin_note'];

export interface PersonalNoteRow {
  id: string;
  owner_id: string;
  kind: PersonalNoteKind;
  meeting_id: string | null;
  linked_kind: string | null;
  linked_id: string | null;
  t_ms: number | null;
  title: string | null;
  body: string;
  source: NoteSource;
  category: string | null;
  favorite: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface PersonalNoteDto {
  id: string;
  kind: PersonalNoteKind;
  meetingId: string | null;
  meetingTitle: string | null;
  linkedKind: string | null;
  linkedId: string | null;
  tMs: number | null;
  title: string | null;
  body: string;
  source: NoteSource;
  category: string | null;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  /** Ids of action items created from this note (lineage, X-13). */
  actionIds: string[];
}

export const LIMITS = { title: 200, body: 20_000, category: 40 } as const;

function clean(text: string | null | undefined, max: number): string | null {
  if (text == null) return null;
  const t = text.replace(/\r\n/g, '\n').trim();
  if (!t) return null;
  if (t.length > max) throw badRequest(`Text is too long (max ${max} characters).`);
  return t;
}

function cleanCategory(c: string | null | undefined) {
  const t = clean(c, LIMITS.category);
  return t ? t.replace(/\s+/g, ' ') : null;
}

function meetingTitles(ids: (string | null)[], ownerId: string) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map<string, string>();
  const rows = db().all<{ id: string; title: string }>(
    `SELECT id, title FROM meetings WHERE owner_id = ? AND lifecycle_state = 'active' AND id IN (${unique.map(() => '?').join(',')})`,
    [ownerId, ...unique],
  );
  return new Map(rows.map((r) => [r.id, r.title]));
}

function actionIdsFor(noteIds: string[]) {
  const out = new Map<string, string[]>();
  if (!noteIds.length) return out;
  const rows = db().all<{ from_id: string; to_id: string }>(
    `SELECT from_id, to_id FROM lineage_edges WHERE from_kind = 'personal_note' AND to_kind = 'action_item' AND from_id IN (${noteIds.map(() => '?').join(',')})`,
    noteIds,
  );
  for (const r of rows) out.set(r.from_id, [...(out.get(r.from_id) ?? []), r.to_id]);
  return out;
}

export function toDtos(rows: PersonalNoteRow[], ownerId: string): PersonalNoteDto[] {
  const titles = meetingTitles(
    rows.map((r) => r.meeting_id),
    ownerId,
  );
  const actions = actionIdsFor(rows.map((r) => r.id));
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    meetingId: r.meeting_id,
    meetingTitle: r.meeting_id ? (titles.get(r.meeting_id) ?? null) : null,
    linkedKind: r.linked_kind,
    linkedId: r.linked_id,
    tMs: r.t_ms,
    title: r.title,
    body: r.body,
    source: r.source,
    category: r.category,
    favorite: r.favorite === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    actionIds: actions.get(r.id) ?? [],
  }));
}

/** Owner-scoped fetch. Anyone else (or a deleted note) → 404, never 403. */
export function getOwnedNote(id: string, ownerId: string, opts: { kind?: PersonalNoteKind } = {}): PersonalNoteRow {
  const row = db().get<PersonalNoteRow>('SELECT * FROM personal_notes WHERE id = ? AND owner_id = ? AND deleted_at IS NULL', [id, ownerId]);
  if (!row || (opts.kind && row.kind !== opts.kind)) throw notFound('Note not found');
  return row;
}

function validateMeetingLink(ownerId: string, meetingId: string | null | undefined, tMs: number | null | undefined) {
  if (!meetingId) {
    if (tMs != null) throw badRequest('A timestamp needs a linked meeting.');
    return null;
  }
  // Only the owner's own meetings can be linked (APP07-F024: standalone or linked to meetings).
  getOwnedMeeting(meetingId, ownerId);
  if (tMs != null && (!Number.isFinite(tMs) || tMs < 0)) throw badRequest('Invalid timestamp.');
  return meetingId;
}

/**
 * Generic writer for every personal-note surface (X-07). Other modules (recipient notes, action notes,
 * MindNote annotations, pin notes, personal summaries) call this so all private content lands in one store.
 */
export function createPersonalNote(input: {
  ownerId: string;
  kind: PersonalNoteKind;
  body: string;
  title?: string | null;
  meetingId?: string | null;
  tMs?: number | null;
  linkedKind?: string | null;
  linkedId?: string | null;
  source?: NoteSource;
  category?: string | null;
}): PersonalNoteRow {
  const body = clean(input.body, LIMITS.body) ?? '';
  const title = clean(input.title, LIMITS.title);
  if (!body && !title) throw badRequest('Write something first.');
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT INTO personal_notes (id, owner_id, kind, meeting_id, linked_kind, linked_id, t_ms, title, body, source, category, favorite, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id,
        input.ownerId,
        input.kind,
        input.meetingId ?? null,
        input.linkedKind ?? null,
        input.linkedId ?? null,
        input.tMs ?? null,
        title,
        body,
        input.source ?? 'typed',
        cleanCategory(input.category),
        now,
        now,
      ],
    );
    // Owner-only My Thoughts index — never the shared search_index (APP07-F024 private by default).
    if (input.kind === 'my_thought') indexThought({ id, ownerId: input.ownerId, meetingId: input.meetingId ?? null, title, body });
  });
  return getOwnedNote(id, input.ownerId);
}

/** APP07-F024 My Thoughts: typed or dictated, standalone or linked to a meeting with a timestamp. */
export function createThought(input: {
  ownerId: string;
  body: string;
  title?: string | null;
  meetingId?: string | null;
  tMs?: number | null;
  source?: NoteSource;
  category?: string | null;
}) {
  const meetingId = validateMeetingLink(input.ownerId, input.meetingId, input.tMs);
  return createPersonalNote({ ...input, kind: 'my_thought', meetingId, tMs: meetingId ? (input.tMs ?? null) : null });
}

export interface ThoughtPatch {
  title?: string | null;
  body?: string;
  category?: string | null;
  favorite?: boolean;
  meetingId?: string | null;
  tMs?: number | null;
}

export function updateThought(id: string, ownerId: string, patch: ThoughtPatch) {
  const cur = getOwnedNote(id, ownerId, { kind: 'my_thought' });
  const next = {
    title: patch.title !== undefined ? clean(patch.title, LIMITS.title) : cur.title,
    body: patch.body !== undefined ? (clean(patch.body, LIMITS.body) ?? '') : cur.body,
    category: patch.category !== undefined ? cleanCategory(patch.category) : cur.category,
    favorite: patch.favorite !== undefined ? (patch.favorite ? 1 : 0) : cur.favorite,
    meetingId: patch.meetingId !== undefined ? patch.meetingId : cur.meeting_id,
    tMs: patch.tMs !== undefined ? patch.tMs : cur.t_ms,
  };
  if (patch.meetingId === null) next.tMs = null;
  if (!next.body && !next.title) throw badRequest('A thought cannot be empty. Delete it instead.');
  if (patch.meetingId !== undefined || patch.tMs !== undefined) next.meetingId = validateMeetingLink(ownerId, next.meetingId, next.tMs);
  db().tx(() => {
    db().run(
      'UPDATE personal_notes SET title = ?, body = ?, category = ?, favorite = ?, meeting_id = ?, t_ms = ?, updated_at = ? WHERE id = ? AND owner_id = ?',
      [next.title, next.body, next.category, next.favorite, next.meetingId, next.tMs, Date.now(), id, ownerId],
    );
    indexThought({ id, ownerId, meetingId: next.meetingId, title: next.title, body: next.body });
  });
  return getOwnedNote(id, ownerId);
}

/** Delete removes the note from the owner index and cancels its pending reminders. */
export function deleteThought(id: string, ownerId: string, cancelReminders: (noteId: string, ownerId: string) => void) {
  getOwnedNote(id, ownerId, { kind: 'my_thought' });
  db().tx(() => {
    // Content is cleared on delete (secure_delete is on) — the row stays only as a tombstone for lineage.
    db().run("UPDATE personal_notes SET deleted_at = ?, body = '', title = NULL, updated_at = ? WHERE id = ? AND owner_id = ?", [Date.now(), Date.now(), id, ownerId]);
    removeThought(id);
    cancelReminders(id, ownerId);
  });
}

export interface ThoughtFilters {
  meetingId?: string;
  category?: string;
  favorite?: boolean;
  linked?: 'linked' | 'standalone';
  source?: NoteSource;
  limit?: number;
  offset?: number;
}

export function listThoughts(ownerId: string, f: ThoughtFilters = {}): PersonalNoteRow[] {
  const where = ["owner_id = ?", "kind = 'my_thought'", 'deleted_at IS NULL'];
  const params: (string | number)[] = [ownerId];
  if (f.meetingId) {
    where.push('meeting_id = ?');
    params.push(f.meetingId);
  }
  if (f.category) {
    where.push('category = ? COLLATE NOCASE');
    params.push(f.category);
  }
  if (f.favorite) where.push('favorite = 1');
  if (f.linked === 'linked') where.push('meeting_id IS NOT NULL');
  if (f.linked === 'standalone') where.push('meeting_id IS NULL');
  if (f.source) {
    where.push('source = ?');
    params.push(f.source);
  }
  const order = f.meetingId ? 'ORDER BY (t_ms IS NULL), t_ms, created_at' : 'ORDER BY favorite DESC, updated_at DESC';
  params.push(Math.min(500, Math.max(1, Math.floor(f.limit ?? 200))), Math.max(0, Math.floor(f.offset ?? 0)));
  return db().all<PersonalNoteRow>(`SELECT * FROM personal_notes WHERE ${where.join(' AND ')} ${order} LIMIT ? OFFSET ?`, params);
}

export function thoughtCategories(ownerId: string): { name: string; count: number }[] {
  return db().all<{ name: string; count: number }>(
    `SELECT category AS name, COUNT(*) AS count FROM personal_notes
      WHERE owner_id = ? AND kind = 'my_thought' AND deleted_at IS NULL AND category IS NOT NULL
      GROUP BY category COLLATE NOCASE ORDER BY count DESC, name LIMIT 50`,
    [ownerId],
  );
}

/** Other personal note kinds, read-only in the diary, grouped by type (X-04 proposed R1 scope). */
export function listOtherPersonalNotes(ownerId: string, limitPerKind = 50) {
  const out: Record<string, PersonalNoteRow[]> = {};
  for (const kind of READ_ONLY_KINDS) {
    out[kind] = db().all<PersonalNoteRow>(
      'SELECT * FROM personal_notes WHERE owner_id = ? AND kind = ? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT ?',
      [ownerId, kind, limitPerKind],
    );
  }
  return out as Record<(typeof READ_ONLY_KINDS)[number], PersonalNoteRow[]>;
}

/**
 * Account closure / data deletion hook (APP02-F036): removes every personal note of the owner and its
 * owner-only index rows (FTS rows have no foreign key, so they must be removed explicitly).
 * Pending reminders go with the notes (FK cascade) — their schedules are removed here too.
 */
export function purgeAllPersonalNotes(ownerId: string) {
  db().tx(() => {
    db().run("DELETE FROM schedules WHERE user_id = ? AND kind = 'reminder.fire'", [ownerId]);
    db().run('DELETE FROM thoughts_index WHERE owner_id = ?', [ownerId]);
    db().run('DELETE FROM personal_notes WHERE owner_id = ?', [ownerId]);
  });
}

/** Turn free text into a safe FTS5 query: every token quoted, prefix-matched, AND-ed. */
export function ftsQuery(q: string): string | null {
  const tokens = q
    .normalize('NFKC')
    .split(/[^\p{L}\p{N}_]+/u)
    .filter(Boolean)
    .slice(0, 12);
  if (!tokens.length) return null;
  return tokens.map((t) => `"${t.replace(/"/g, '""')}"*`).join(' ');
}

export const SNIPPET_OPEN = '\u0002';
export const SNIPPET_CLOSE = '\u0003';

/**
 * Diary search (APP07-F024 search). My Thoughts use the owner-only `thoughts_index` (FTS5);
 * the read-only kinds are matched by keyword within the owner's own rows. Free — no AI credits.
 */
export function searchDiary(ownerId: string, q: string, limit = 50) {
  const match = ftsQuery(q);
  if (!match) return { thoughts: [] as (PersonalNoteRow & { snippet: string })[], other: [] as PersonalNoteRow[] };
  const hits = db().all<{ note_id: string; snippet: string }>(
    `SELECT note_id, snippet(thoughts_index, -1, '${SNIPPET_OPEN}', '${SNIPPET_CLOSE}', '…', 14) AS snippet
       FROM thoughts_index WHERE thoughts_index MATCH ? AND owner_id = ? ORDER BY bm25(thoughts_index) LIMIT ?`,
    [match, ownerId, limit],
  );
  const thoughts: (PersonalNoteRow & { snippet: string })[] = [];
  for (const h of hits) {
    // Defence in depth: re-check ownership and deletion against the store itself.
    const row = db().get<PersonalNoteRow>("SELECT * FROM personal_notes WHERE id = ? AND owner_id = ? AND kind = 'my_thought' AND deleted_at IS NULL", [h.note_id, ownerId]);
    if (row) thoughts.push({ ...row, snippet: h.snippet });
  }
  const like = `%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const other = db().all<PersonalNoteRow>(
    `SELECT * FROM personal_notes WHERE owner_id = ? AND kind != 'my_thought' AND deleted_at IS NULL
        AND (body LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\') ORDER BY updated_at DESC LIMIT ?`,
    [ownerId, like, like, limit],
  );
  return { thoughts, other };
}
