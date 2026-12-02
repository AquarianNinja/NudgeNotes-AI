import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';

/**
 * Defensive schema helpers (CS-16). Lifecycle work (deletion APP01-F060.2, redaction APP05-F003,
 * archive APP01-F023.3, closure APP02-F036) must reach tables owned by modules that are built in
 * parallel and may not exist yet. Everything here inspects `sqlite_master` / `PRAGMA table_info`
 * first and skips (with a reported note) what is missing — never guessing column semantics beyond
 * the conventions in docs/CONVENTIONS.md (`meeting_id`, `owner_id`/`user_id`, `*_json`).
 */
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

export interface ColumnInfo {
  name: string;
  type: string;
  notnull: number;
  pk: number;
}

function assertIdent(name: string) {
  if (!IDENT.test(name)) throw new Error('unsafe_identifier');
}

export function tableExists(name: string): boolean {
  return !!db().get("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", [name]);
}

// Schema lookups are cached per schema version (any migration / ALTER bumps it).
type SchemaCache = { version: number; cols: Map<string, ColumnInfo[]>; tables: string[] | null };
const g = globalThis as unknown as { __nudgeSchemaCache?: SchemaCache };

function cache(): SchemaCache {
  const version = db().get<{ schema_version: number }>('PRAGMA schema_version')?.schema_version ?? 0;
  if (!g.__nudgeSchemaCache || g.__nudgeSchemaCache.version !== version) g.__nudgeSchemaCache = { version, cols: new Map(), tables: null };
  return g.__nudgeSchemaCache;
}

export function columnsOf(table: string): ColumnInfo[] {
  assertIdent(table);
  const c = cache();
  let cols = c.cols.get(table);
  if (!cols) {
    cols = db().all<ColumnInfo>(`PRAGMA table_info(${table})`);
    c.cols.set(table, cols);
  }
  return cols;
}

export function hasColumn(table: string, column: string) {
  return columnsOf(table).some((c) => c.name === column);
}

/** Ordinary (non-virtual, non-shadow, non-internal) tables. */
export function userTables(): string[] {
  const c = cache();
  if (c.tables) return c.tables;
  c.tables = listUserTables();
  return c.tables;
}

function listUserTables(): string[] {
  const rows = db().all<{ name: string; sql: string | null }>("SELECT name, sql FROM sqlite_master WHERE type = 'table'");
  const virtuals = rows.filter((r) => /^\s*CREATE\s+VIRTUAL/i.test(r.sql ?? '')).map((r) => r.name);
  return rows
    .filter((r) => !/^\s*CREATE\s+VIRTUAL/i.test(r.sql ?? ''))
    .map((r) => r.name)
    .filter((n) => !n.startsWith('sqlite_') && n !== 'schema_migrations' && IDENT.test(n))
    .filter((n) => !virtuals.some((v) => n.startsWith(`${v}_`)));
}

export function tablesWithColumn(column: string, nameFilter?: RegExp): string[] {
  return userTables().filter((t) => (!nameFilter || nameFilter.test(t)) && hasColumn(t, column));
}

/** The column naming the owning user, by convention. */
export function ownerColumn(table: string): string | null {
  const cols = columnsOf(table).map((c) => c.name);
  for (const c of ['owner_id', 'user_id', 'created_by', 'sender_id', 'author_id']) if (cols.includes(c)) return c;
  return null;
}

// ───────────── Share revocation (APP01-F060.2 / APP02-F036) ─────────────
/** Tables that hold access grants: invitations, public links, chat/room shares (CS-15, CS-18). */
export const SHARE_TABLE_RE = /(share|public_link|invitation|invite|access_grant|^grants$|link_token|room_item)/i;
/** Share-related tables that are NOT grants (prepared drafts, prompt outcomes, chat share cards). */
const NON_GRANT_RE = /(draft|prompt|^chat_shares$|^chat_invitations$)/i;
/** Grant tables the CS-15 policy revokes itself (via `revokeAllForMeeting` / `revokeAllForOwner`). */
export const POLICY_SHARE_TABLES = new Set(['share_grants', 'share_links']);

export interface RevokeReport {
  table: string;
  rows: number;
  mode: 'revoked' | 'deleted';
}

const STATE_COLS = ['state', 'status'];

function activeCondition(cols: string[]) {
  const sc = STATE_COLS.find((c) => cols.includes(c));
  if (sc) return `${sc} NOT IN ('revoked','expired','declined','cancelled')`;
  if (cols.includes('revoked_at')) return 'revoked_at IS NULL';
  return '1 = 1';
}

function revokeWhere(table: string, where: string, params: (string | number)[], now: number): RevokeReport | null {
  const cols = columnsOf(table).map((c) => c.name);
  const sets: string[] = [];
  const vals: (string | number)[] = [];
  if (cols.includes('revoked_at')) {
    sets.push('revoked_at = ?');
    vals.push(now);
  }
  for (const c of STATE_COLS) if (cols.includes(c)) sets.push(`${c} = 'revoked'`);
  if (cols.includes('revoke_reason')) {
    sets.push('revoke_reason = ?');
    vals.push('lifecycle');
  }
  try {
    if (sets.length) {
      try {
        const r = db().run(`UPDATE ${table} SET ${sets.join(', ')} WHERE (${where}) AND ${activeCondition(cols)}`, [...vals, ...params]);
        return { table, rows: Number(r.changes), mode: 'revoked' };
      } catch {
        /* CHECK constraint without 'revoked' → delete instead */
      }
    }
    const r = db().run(`DELETE FROM ${table} WHERE ${where}`, params);
    return { table, rows: Number(r.changes), mode: 'deleted' };
  } catch (err) {
    log.errorOf('lifecycle.revoke_failed', err, { table });
    return null;
  }
}

function grantTables(opts: { skipPolicyTables: boolean }) {
  return userTables().filter((t) => SHARE_TABLE_RE.test(t) && !NON_GRANT_RE.test(t) && !(opts.skipPolicyTables && POLICY_SHARE_TABLES.has(t)));
}

/**
 * Revoke every access grant for one meeting in grant tables the CS-15 policy does not cover
 * (or in all of them when the policy is unavailable). Never reinstated.
 */
export function revokeShareRowsForMeeting(meetingId: string, now = Date.now(), opts: { skipPolicyTables?: boolean } = {}): RevokeReport[] {
  const out: RevokeReport[] = [];
  for (const t of grantTables({ skipPolicyTables: !!opts.skipPolicyTables })) {
    if (!hasColumn(t, 'meeting_id')) continue;
    const r = revokeWhere(t, 'meeting_id = ?', [meetingId], now);
    if (r) out.push(r);
  }
  return out;
}

/** Revoke every access grant an owner created (account closure). */
export function revokeShareRowsForOwner(userId: string, now = Date.now(), opts: { skipPolicyTables?: boolean } = {}): RevokeReport[] {
  const out: RevokeReport[] = [];
  for (const t of grantTables({ skipPolicyTables: !!opts.skipPolicyTables })) {
    const col = ownerColumn(t);
    if (col) {
      const r = revokeWhere(t, `${col} = ?`, [userId], now);
      if (r) out.push(r);
    } else if (hasColumn(t, 'meeting_id')) {
      const r = revokeWhere(t, 'meeting_id IN (SELECT id FROM meetings WHERE owner_id = ?)', [userId], now);
      if (r) out.push(r);
    }
  }
  return out;
}

/** People and links that currently have access (live grants only). */
export function countShareRowsForMeeting(meetingId: string): number {
  let n = 0;
  for (const t of grantTables({ skipPolicyTables: false })) {
    if (!hasColumn(t, 'meeting_id')) continue;
    const cols = columnsOf(t).map((c) => c.name);
    n += db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t} WHERE meeting_id = ? AND ${activeCondition(cols)}`, [meetingId])?.n ?? 0;
  }
  return n;
}

// ───────────── Generic deletion sweep (APP01-F060.2 purge) ─────────────
/**
 * Before the meeting row is deleted: rows that cannot exist without the meeting (NOT NULL meeting_id)
 * are deleted; optional references (nullable meeting_id) are unlinked. Tables with FK CASCADE are
 * handled by SQLite afterwards. Multiple passes resolve FK ordering between unknown tables.
 */
export function sweepMeetingReferences(meetingId: string, exclude: Set<string>): { table: string; rows: number; mode: 'deleted' | 'unlinked' }[] {
  const report: { table: string; rows: number; mode: 'deleted' | 'unlinked' }[] = [];
  let pending = userTables().filter((t) => !exclude.has(t) && hasColumn(t, 'meeting_id'));
  for (let pass = 0; pass < 4 && pending.length; pass++) {
    const failed: string[] = [];
    for (const t of pending) {
      const col = columnsOf(t).find((c) => c.name === 'meeting_id')!;
      try {
        if (col.notnull) {
          const r = db().run(`DELETE FROM ${t} WHERE meeting_id = ?`, [meetingId]);
          if (Number(r.changes)) report.push({ table: t, rows: Number(r.changes), mode: 'deleted' });
        } else {
          const r = db().run(`UPDATE ${t} SET meeting_id = NULL WHERE meeting_id = ?`, [meetingId]);
          if (Number(r.changes)) report.push({ table: t, rows: Number(r.changes), mode: 'unlinked' });
        }
      } catch {
        failed.push(t);
      }
    }
    pending = failed;
  }
  for (const t of pending) log.warn('lifecycle.sweep_table_failed', { table: t });
  return report;
}

/** Delete rows owned by a user in every table that has an owner column (account purge). */
export function sweepOwnerRows(userId: string, exclude: Set<string>): { table: string; rows: number }[] {
  const report: { table: string; rows: number }[] = [];
  let pending = userTables().filter((t) => !exclude.has(t) && ownerColumn(t));
  for (let pass = 0; pass < 4 && pending.length; pass++) {
    const failed: string[] = [];
    for (const t of pending) {
      const col = ownerColumn(t)!;
      try {
        const r = db().run(`DELETE FROM ${t} WHERE ${col} = ?`, [userId]);
        if (Number(r.changes)) report.push({ table: t, rows: Number(r.changes) });
      } catch {
        failed.push(t);
      }
    }
    pending = failed;
  }
  return report;
}

// ───────────── Text scrubbing (APP05-F003) ─────────────
const TEXTISH = /^(TEXT|VARCHAR|CHAR|CLOB|NVARCHAR|)$/i;

/** Text columns of a table, excluding ids/keys (which never carry content). */
export function textColumns(table: string): string[] {
  return columnsOf(table)
    .filter((c) => TEXTISH.test(c.type.replace(/\(.*\)/, '').trim()) && c.pk === 0)
    .map((c) => c.name)
    .filter((n) => n !== 'id' && !/(_id|_kind|_hash|^kind|^status|^role|^mime|^type)$/.test(n));
}

/**
 * Apply `replace` to every text column of matching rows. Returns the number of rows changed.
 * `where` is trusted SQL written by this module; values go through params.
 */
export function scrubRows(table: string, where: string, params: (string | number)[], replace: (s: string, column: string) => string): number {
  const cols = textColumns(table);
  if (!cols.length) return 0;
  let rows: Record<string, unknown>[];
  try {
    rows = db().all<Record<string, unknown>>(`SELECT rowid AS __rid, ${cols.join(', ')} FROM ${table} WHERE ${where}`, params);
  } catch {
    return 0;
  }
  let changed = 0;
  for (const row of rows) {
    const sets: string[] = [];
    const vals: (string | number)[] = [];
    for (const c of cols) {
      const v = row[c];
      if (typeof v !== 'string' || !v) continue;
      const next = replace(v, c);
      if (next !== v) {
        sets.push(`${c} = ?`);
        vals.push(next);
      }
    }
    if (sets.length) {
      db().run(`UPDATE ${table} SET ${sets.join(', ')} WHERE rowid = ?`, [...vals, row.__rid as number]);
      changed++;
    }
  }
  return changed;
}

/** Count rows whose text columns still contain `needle` (case-insensitive). */
export function countContaining(table: string, where: string, params: (string | number)[], needle: string): number {
  const cols = textColumns(table);
  if (!cols.length || !needle) return 0;
  const like = `%${needle.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const cond = cols.map((c) => `${c} LIKE ? ESCAPE '\\'`).join(' OR ');
  try {
    return db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table} WHERE (${where}) AND (${cond})`, [...params, ...cols.map(() => like)])?.n ?? 0;
  } catch {
    return 0;
  }
}

/** Ask FTS5 to merge segments so deleted documents' tokens are physically dropped. */
export function optimiseFts(tables = ['search_index', 'search_exact', 'thoughts_index']) {
  for (const t of tables) {
    if (!IDENT.test(t)) continue;
    try {
      db().run(`INSERT INTO ${t}(${t}) VALUES ('optimize')`);
    } catch {
      /* table missing */
    }
  }
}

/** Enable FTS5 secure-delete where supported (SQLite ≥ 3.42), so deletes overwrite index entries. */
export function enableFtsSecureDelete(tables = ['search_index', 'search_exact', 'thoughts_index']) {
  for (const t of tables) {
    if (!IDENT.test(t)) continue;
    try {
      db().run(`INSERT INTO ${t}(${t}, rank) VALUES ('secure-delete', 1)`);
    } catch {
      /* older SQLite: optimise() still merges segments */
    }
  }
}

// ───────────── Foreign keys from other modules' tables ─────────────
interface FkRow {
  table: string;
  from: string;
  to: string | null;
  on_delete: string;
}

/**
 * Before deleting parent rows (artifacts, media assets, anchors...), release child rows in other
 * modules' tables whose FK has no ON DELETE action — otherwise SQLite refuses the delete.
 * Nullable child columns are unlinked; required ones are deleted (they cannot outlive the parent).
 */
export function releaseForeignKeys(parentTable: string, ids: string[]): number {
  if (!ids.length) return 0;
  assertIdent(parentTable);
  let changed = 0;
  for (const t of userTables()) {
    if (t === parentTable) continue;
    let fks: FkRow[] = [];
    try {
      fks = db().all<FkRow>(`PRAGMA foreign_key_list(${t})`);
    } catch {
      continue;
    }
    for (const fk of fks) {
      if (fk.table !== parentTable || /CASCADE|SET NULL/i.test(fk.on_delete)) continue;
      if (!IDENT.test(fk.from)) continue;
      const col = columnsOf(t).find((c) => c.name === fk.from);
      for (let i = 0; i < ids.length; i += 400) {
        const chunk = ids.slice(i, i + 400);
        const ph = chunk.map(() => '?').join(',');
        try {
          const r = col?.notnull
            ? db().run(`DELETE FROM ${t} WHERE ${fk.from} IN (${ph})`, chunk)
            : db().run(`UPDATE ${t} SET ${fk.from} = NULL WHERE ${fk.from} IN (${ph})`, chunk);
          changed += Number(r.changes);
        } catch (err) {
          log.errorOf('lifecycle.fk_release_failed', err, { table: t });
        }
      }
    }
  }
  return changed;
}
