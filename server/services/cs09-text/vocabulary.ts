import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, forbidden, notFound } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { eventForMeeting } from '@/server/services/cs13-calendar/now';
import { log } from '@/server/lib/log';
import { BUILTIN_CATEGORIES } from './categories-data';

/**
 * INTERFACE (owned by CS-09 text module).
 * APP01-F026/F027: provider vocabulary hints ranked (attendee names first, then most used); never drop silently.
 * APP01-F011: corrections feed personal learning.
 *
 * Also: Settings → Dictionary vocabulary categories with toggles (APP01-F011), built-in industry
 * categories + user categories (APP01-F033), learned words with approval (OQ-08 placeholder setting
 * `learnedWordsApproval`, default 'ask_me'). R1 learning is personal; team-wide learning arrives
 * with team sharing (F067).
 */
export interface ProviderVocabulary {
  terms: string[];
  /** Terms that did not fit the provider limit (shown as an indicator; full list used in post-meeting pass). */
  dropped: string[];
}

/** Generic constraints every cloud STT keyword list accepts; longer terms are reported as dropped, never silently removed. */
export const VOCAB_TERM_LIMITS = { maxChars: 60, maxWords: 6 } as const;

export const termKey = (t: string) => t.normalize('NFKC').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();

// ───────────── Seeder (APP01-F033) ─────────────
export function seedVocabularyCategories() {
  const now = Date.now();
  db().tx(() => {
    for (const c of BUILTIN_CATEGORIES) {
      const existing = db().get<{ id: string; data_version: number }>('SELECT id, data_version FROM vocab_categories WHERE builtin_key = ?', [c.key]);
      let id = existing?.id;
      if (!id) {
        id = newId();
        db().run(
          `INSERT INTO vocab_categories (id, owner_id, builtin_key, name, description, pending_confirmation, data_version, created_at, updated_at)
           VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
          [id, c.key, c.name, c.description, c.pendingConfirmation ? 1 : 0, c.dataVersion, now, now],
        );
      } else if (existing && existing.data_version >= c.dataVersion) {
        continue;
      } else {
        db().run('UPDATE vocab_categories SET name = ?, description = ?, pending_confirmation = ?, data_version = ?, updated_at = ? WHERE id = ?', [
          c.name,
          c.description,
          c.pendingConfirmation ? 1 : 0,
          c.dataVersion,
          now,
          id,
        ]);
        db().run('DELETE FROM vocab_terms WHERE category_id = ?', [id]);
      }
      for (const t of c.terms) {
        db().run('INSERT OR IGNORE INTO vocab_terms (id, category_id, term, term_key, created_at) VALUES (?, ?, ?, ?, ?)', [newId(), id, t, termKey(t), now]);
      }
    }
  });
}

// ───────────── Categories and terms (APP01-F011, F033) ─────────────
interface CategoryRow {
  id: string;
  owner_id: string | null;
  builtin_key: string | null;
  name: string;
  description: string | null;
  pending_confirmation: number;
  created_at: number;
}

export interface CategoryDto {
  id: string;
  name: string;
  description: string | null;
  builtin: boolean;
  pendingConfirmation: boolean;
  enabled: boolean;
  termCount: number;
}

function ensureSeeded() {
  const n = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM vocab_categories WHERE owner_id IS NULL')?.n ?? 0;
  if (n < BUILTIN_CATEGORIES.length) seedVocabularyCategories();
}

function visibleCategory(userId: string, categoryId: string): CategoryRow {
  const c = db().get<CategoryRow>('SELECT * FROM vocab_categories WHERE id = ? AND deleted_at IS NULL', [categoryId]);
  if (!c || (c.owner_id !== null && c.owner_id !== userId)) throw notFound('Category not found');
  return c;
}

export function listCategories(userId: string): CategoryDto[] {
  ensureSeeded();
  const rows = db().all<CategoryRow & { enabled: number | null; term_count: number }>(
    `SELECT c.*, p.enabled AS enabled, (SELECT COUNT(*) FROM vocab_terms t WHERE t.category_id = c.id) AS term_count
       FROM vocab_categories c LEFT JOIN vocab_category_prefs p ON p.category_id = c.id AND p.user_id = ?
      WHERE c.deleted_at IS NULL AND (c.owner_id IS NULL OR c.owner_id = ?)
      ORDER BY c.owner_id IS NULL, c.pending_confirmation, c.name`,
    [userId, userId],
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    builtin: r.owner_id === null,
    pendingConfirmation: !!r.pending_confirmation,
    // Built-in categories start off; your own categories start on.
    enabled: r.enabled === null ? r.owner_id !== null : r.enabled === 1,
    termCount: r.term_count,
  }));
}

export function categoryTerms(userId: string, categoryId: string) {
  visibleCategory(userId, categoryId);
  return db().all<{ id: string; term: string }>('SELECT id, term FROM vocab_terms WHERE category_id = ? ORDER BY term COLLATE NOCASE', [categoryId]);
}

export function setCategoryEnabled(userId: string, categoryId: string, enabled: boolean) {
  visibleCategory(userId, categoryId);
  db().run(
    `INSERT INTO vocab_category_prefs (user_id, category_id, enabled, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, category_id) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at`,
    [userId, categoryId, enabled ? 1 : 0, Date.now()],
  );
}

const cleanName = (s: string, max: number) => s.replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

export function createCategory(userId: string, input: { name: string; description?: string | null }) {
  const name = cleanName(input.name, 60);
  if (!name) throw badRequest('Give the category a name.');
  const n = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM vocab_categories WHERE owner_id = ? AND deleted_at IS NULL', [userId])?.n ?? 0;
  if (n >= 100) throw badRequest('You can have up to 100 categories.');
  const id = newId();
  const now = Date.now();
  db().run('INSERT INTO vocab_categories (id, owner_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [
    id,
    userId,
    name,
    input.description ? cleanName(input.description, 200) : null,
    now,
    now,
  ]);
  return id;
}

function ownCategory(userId: string, categoryId: string) {
  const c = visibleCategory(userId, categoryId);
  if (c.owner_id === null) throw forbidden('Built-in categories can only be switched on or off. Create your own category to add words.');
  return c;
}

export function renameCategory(userId: string, categoryId: string, input: { name?: string; description?: string | null }) {
  ownCategory(userId, categoryId);
  const name = input.name !== undefined ? cleanName(input.name, 60) : undefined;
  if (name === '') throw badRequest('Give the category a name.');
  db().run('UPDATE vocab_categories SET name = COALESCE(?, name), description = COALESCE(?, description), updated_at = ? WHERE id = ?', [
    name ?? null,
    input.description !== undefined ? cleanName(input.description ?? '', 200) : null,
    Date.now(),
    categoryId,
  ]);
}

export function deleteCategory(userId: string, categoryId: string) {
  ownCategory(userId, categoryId);
  db().run('UPDATE vocab_categories SET deleted_at = ?, updated_at = ? WHERE id = ?', [Date.now(), Date.now(), categoryId]);
}

export function addTerms(userId: string, categoryId: string, terms: string[]) {
  ownCategory(userId, categoryId);
  const now = Date.now();
  let added = 0;
  const rejected: string[] = [];
  for (const raw of terms.slice(0, 500)) {
    const t = cleanName(raw, 120);
    if (!t) continue;
    if (t.length > VOCAB_TERM_LIMITS.maxChars) {
      rejected.push(t);
      continue;
    }
    const res = db().run('INSERT OR IGNORE INTO vocab_terms (id, category_id, term, term_key, created_at) VALUES (?, ?, ?, ?, ?)', [newId(), categoryId, t, termKey(t), now]);
    added += Number(res.changes);
  }
  return { added, rejected };
}

export function removeTerm(userId: string, categoryId: string, termId: string) {
  ownCategory(userId, categoryId);
  db().run('DELETE FROM vocab_terms WHERE id = ? AND category_id = ?', [termId, categoryId]);
}

// ───────────── Active dictionary + usage ─────────────
export interface ActiveTerm {
  term: string;
  key: string;
  source: 'user' | 'learned' | 'builtin';
  uses: number;
}

/** Every term feeding the dictionary: enabled categories (yours + built-in) and approved learned words (APP01-F026). */
export function activeTerms(userId: string): ActiveTerm[] {
  ensureSeeded();
  const rows = db().all<{ term: string; term_key: string; owner_id: string | null; uses: number | null }>(
    `SELECT t.term, t.term_key, c.owner_id, u.uses
       FROM vocab_terms t
       JOIN vocab_categories c ON c.id = t.category_id AND c.deleted_at IS NULL AND (c.owner_id IS NULL OR c.owner_id = ?)
       LEFT JOIN vocab_category_prefs p ON p.category_id = c.id AND p.user_id = ?
       LEFT JOIN vocab_term_usage u ON u.user_id = ? AND u.term_key = t.term_key
      WHERE COALESCE(p.enabled, CASE WHEN c.owner_id IS NULL THEN 0 ELSE 1 END) = 1`,
    [userId, userId, userId],
  );
  const learned = db().all<{ word: string; word_key: string; uses: number | null }>(
    `SELECT l.word, l.word_key, u.uses FROM learned_words l LEFT JOIN vocab_term_usage u ON u.user_id = l.user_id AND u.term_key = l.word_key
      WHERE l.user_id = ? AND l.status = 'approved'`,
    [userId],
  );
  const out = new Map<string, ActiveTerm>();
  for (const r of learned) out.set(r.word_key, { term: r.word, key: r.word_key, source: 'learned', uses: r.uses ?? 0 });
  for (const r of rows) {
    const source = r.owner_id ? 'user' : 'builtin';
    const prev = out.get(r.term_key);
    if (!prev || (prev.source === 'builtin' && source === 'user')) out.set(r.term_key, { term: r.term, key: r.term_key, source, uses: r.uses ?? 0 });
  }
  return [...out.values()];
}

function bumpUsage(userId: string, key: string, by = 1) {
  db().run(
    `INSERT INTO vocab_term_usage (user_id, term_key, uses, last_used_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, term_key) DO UPDATE SET uses = uses + excluded.uses, last_used_at = excluded.last_used_at`,
    [userId, key, by, Date.now()],
  );
}

/** Count how often dictionary terms occur in a final transcript ("most used" ranking — APP01-F027). */
export function countTermUsage(userId: string, texts: string[]) {
  const terms = activeTerms(userId);
  if (!terms.length) return 0;
  const grams = new Map<string, number>();
  for (const t of texts) {
    const words = termKey(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-./+&]*/gu) ?? [];
    for (let i = 0; i < words.length; i++) {
      let g = '';
      for (let n = 0; n < VOCAB_TERM_LIMITS.maxWords && i + n < words.length; n++) {
        g = n === 0 ? words[i] : `${g} ${words[i + n]}`;
        grams.set(g, (grams.get(g) ?? 0) + 1);
      }
    }
  }
  let hits = 0;
  db().tx(() => {
    for (const t of terms) {
      const n = grams.get(t.key);
      if (n) {
        bumpUsage(userId, t.key, n);
        hits++;
      }
    }
  });
  return hits;
}

// ───────────── Provider vocabulary (APP01-F026 / F027) ─────────────
export function getProviderVocabulary(userId: string, meetingId: string | null, provider: string, limit: number): ProviderVocabulary {
  const seen = new Set<string>();
  const ranked: string[] = [];
  const invalid: string[] = [];
  const push = (term: string) => {
    const t = term.replace(/\s+/g, ' ').trim();
    if (!t) return;
    const key = termKey(t);
    if (seen.has(key)) return;
    seen.add(key);
    if (t.length > VOCAB_TERM_LIMITS.maxChars || t.split(' ').length > VOCAB_TERM_LIMITS.maxWords) invalid.push(t);
    else ranked.push(t);
  };
  // 1. Attendee names first (calendar module, CS-13).
  if (meetingId) {
    try {
      const ev = eventForMeeting(meetingId);
      for (const a of ev?.attendees ?? []) if (a.name) push(a.name);
    } catch (err) {
      log.errorOf('text.vocab_calendar_failed', err, { meetingId });
    }
  }
  // 2. Then most used; ties: your words, then learned, then built-in; then alphabetical.
  const srcRank = { user: 0, learned: 1, builtin: 2 } as const;
  const terms = activeTerms(userId).sort((a, b) => b.uses - a.uses || srcRank[a.source] - srcRank[b.source] || a.term.localeCompare(b.term));
  for (const t of terms) push(t.term);

  const cap = Math.max(0, Math.floor(Number.isFinite(limit) ? limit : 0));
  const used = ranked.slice(0, cap);
  const dropped = [...ranked.slice(cap), ...invalid];
  recordProviderRun(userId, meetingId, provider, cap, ranked.length + invalid.length, used.length, dropped);
  return { terms: used, dropped };
}

function recordProviderRun(userId: string, meetingId: string | null, provider: string, limit: number, total: number, used: number, dropped: string[]) {
  try {
    db().run(
      `INSERT INTO vocab_provider_runs (id, user_id, meeting_id, provider, requested_limit, total, used, dropped_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), userId, meetingId, provider.slice(0, 40), limit, total, used, JSON.stringify(dropped.slice(0, 2000)), Date.now()],
    );
    db().run(
      `DELETE FROM vocab_provider_runs WHERE user_id = ? AND id NOT IN (SELECT id FROM vocab_provider_runs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50)`,
      [userId, userId],
    );
  } catch (err) {
    log.errorOf('text.vocab_run_record_failed', err);
  }
}

/** Indicator data: the latest provider calls and which terms did not fit (APP01-F027). */
export function vocabularyIndicator(userId: string, meetingId?: string | null) {
  const rows = db().all<{ id: string; meeting_id: string | null; provider: string; requested_limit: number; total: number; used: number; dropped_json: string; created_at: number }>(
    `SELECT * FROM vocab_provider_runs WHERE user_id = ? ${meetingId ? 'AND meeting_id = ?' : ''} ORDER BY created_at DESC LIMIT 10`,
    meetingId ? [userId, meetingId] : [userId],
  );
  return {
    activeTermCount: activeTerms(userId).length,
    runs: rows.map((r) => ({
      id: r.id,
      meetingId: r.meeting_id,
      provider: r.provider,
      limit: r.requested_limit,
      total: r.total,
      used: r.used,
      dropped: JSON.parse(r.dropped_json) as string[],
      at: r.created_at,
    })),
  };
}

// ───────────── Learned words (APP01-F011 personal learning) ─────────────
const COMMON = new Set(
  'a an the and or but if then so to of in on at by for with from as is are was were be been being have has had do does did will would can could should may might must shall i you he she it we they me him her us them my your his its our their this that these those there here what which who whom when where why how not no yes all any some more most other such only own same than too very just also now well okay ok yeah one two three about into over after before again further once up down out off under because while during until both each few nor'.split(
    ' ',
  ),
);

const WORD_TOKEN = /[\p{L}\p{N}][\p{L}\p{N}'’\-.&+]*/gu;

function tokens(s: string) {
  return (s.match(WORD_TOKEN) ?? []).map((w) => w.replace(/[.]+$/, ''));
}

/** Word-level LCS diff → substitutions [removed phrase, added phrase]. */
function substitutions(before: string[], after: string[]): [string[], string[]][] {
  const n = before.length;
  const m = after.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = before[i] === after[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: [string[], string[]][] = [];
  let i = 0;
  let j = 0;
  let rem: string[] = [];
  let add: string[] = [];
  const flush = () => {
    if (add.length) out.push([rem, add]);
    rem = [];
    add = [];
  };
  while (i < n || j < m) {
    if (i < n && j < m && before[i] === after[j]) {
      flush();
      i++;
      j++;
    } else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) add.push(after[j++]);
    else rem.push(before[i++]);
  }
  flush();
  return out;
}

function isVocabularyLike(added: string[], removed: string[]): boolean {
  const phrase = added.join(' ');
  if (!phrase || phrase.length > 40 || added.length > 3) return false;
  if (added.every((w) => /^[\d.,:%/-]+$/.test(w))) return false; // figures are not vocabulary
  if (removed.join(' ').toLowerCase() === phrase.toLowerCase()) {
    // Capitalisation-only edit: learn only distinctive casing (GitHub, iPhone, NASA).
    return added.some((w) => /\p{Lu}/u.test(w.slice(1)) || /^\p{Ll}+\p{Lu}/u.test(w));
  }
  return added.some((w) => /\p{Lu}/u.test(w) || /\d/.test(w) || !COMMON.has(w.toLowerCase()));
}

export function recordCorrection(userId: string, meetingId: string, before: string, after: string) {
  if (!before || !after || before === after || before.length > 4000 || after.length > 4000) return;
  const b = tokens(before);
  const a = tokens(after);
  if (b.length > 400 || a.length > 400) return;
  const approval = getSettings(userId).learnedWordsApproval; // OQ-08 placeholder: 'ask_me' by default
  const now = Date.now();
  const active = new Set(activeTerms(userId).map((t) => t.key));
  db().tx(() => {
    for (const [removed, added] of substitutions(b, a)) {
      if (!isVocabularyLike(added, removed)) continue;
      const word = added.join(' ');
      const key = termKey(word);
      bumpUsage(userId, key);
      if (active.has(key)) continue;
      const res = db().run('UPDATE learned_words SET occurrences = occurrences + 1, updated_at = ? WHERE user_id = ? AND word_key = ?', [now, userId, key]);
      if (Number(res.changes) > 0) continue;
      db().run(
        `INSERT INTO learned_words (id, user_id, word, word_key, heard_as, status, occurrences, source_meeting_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        [newId(), userId, word, key, removed.join(' ').slice(0, 60) || null, approval === 'automatic' ? 'approved' : 'pending', meetingId, now, now],
      );
    }
  });
}

export interface LearnedWordDto {
  id: string;
  word: string;
  heardAs: string | null;
  status: 'pending' | 'approved' | 'rejected';
  occurrences: number;
  sourceMeetingId: string | null;
  updatedAt: number;
}

export function listLearnedWords(userId: string, status?: LearnedWordDto['status']): LearnedWordDto[] {
  return db()
    .all<{ id: string; word: string; heard_as: string | null; status: LearnedWordDto['status']; occurrences: number; source_meeting_id: string | null; updated_at: number }>(
      `SELECT * FROM learned_words WHERE user_id = ? ${status ? 'AND status = ?' : ''} ORDER BY status = 'pending' DESC, updated_at DESC LIMIT 500`,
      status ? [userId, status] : [userId],
    )
    .map((r) => ({ id: r.id, word: r.word, heardAs: r.heard_as, status: r.status, occurrences: r.occurrences, sourceMeetingId: r.source_meeting_id, updatedAt: r.updated_at }));
}

export function reviewLearnedWord(userId: string, id: string, decision: 'approve' | 'reject' | 'remove') {
  const row = db().get<{ id: string }>('SELECT id FROM learned_words WHERE id = ? AND user_id = ?', [id, userId]);
  if (!row) throw notFound('Word not found');
  if (decision === 'remove') db().run('DELETE FROM learned_words WHERE id = ?', [id]);
  else db().run('UPDATE learned_words SET status = ?, updated_at = ? WHERE id = ?', [decision === 'approve' ? 'approved' : 'rejected', Date.now(), id]);
}
