import 'server-only';
import { DatabaseSync, type StatementSync, type SQLInputValue } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { dataDir } from '@/server/config/env';
import { runMigrations } from './migrate';

/**
 * Single SQLite connection (node:sqlite, built into Node 24 — no native modules).
 * Stored on globalThis so Turbopack route/page bundles and hot reloads share one handle.
 */
type DbGlobal = { __nudgeDb?: Db };
const g = globalThis as unknown as DbGlobal;

export type Params = Record<string, SQLInputValue> | SQLInputValue[];

export class Db {
  readonly raw: DatabaseSync;
  private cache = new Map<string, StatementSync>();
  private depth = 0;

  constructor(file: string) {
    this.raw = new DatabaseSync(file);
    this.raw.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
      PRAGMA secure_delete = ON;
    `);
  }

  stmt(sql: string): StatementSync {
    let s = this.cache.get(sql);
    if (!s) {
      s = this.raw.prepare(sql);
      this.cache.set(sql, s);
    }
    return s;
  }

  run(sql: string, params: Params = []) {
    const s = this.stmt(sql);
    return Array.isArray(params) ? s.run(...params) : s.run(params);
  }

  get<T = Record<string, unknown>>(sql: string, params: Params = []): T | undefined {
    const s = this.stmt(sql);
    return (Array.isArray(params) ? s.get(...params) : s.get(params)) as T | undefined;
  }

  all<T = Record<string, unknown>>(sql: string, params: Params = []): T[] {
    const s = this.stmt(sql);
    return (Array.isArray(params) ? s.all(...params) : s.all(params)) as T[];
  }

  exec(sql: string) {
    this.raw.exec(sql);
  }

  /** Transaction with savepoint nesting. BEGIN IMMEDIATE avoids writer upgrade deadlocks. */
  tx<T>(fn: () => T): T {
    const sp = `sp_${this.depth}`;
    if (this.depth === 0) this.raw.exec('BEGIN IMMEDIATE');
    else this.raw.exec(`SAVEPOINT ${sp}`);
    this.depth++;
    try {
      const result = fn();
      this.depth--;
      if (this.depth === 0) this.raw.exec('COMMIT');
      else this.raw.exec(`RELEASE ${sp}`);
      return result;
    } catch (err) {
      this.depth--;
      if (this.depth === 0) this.raw.exec('ROLLBACK');
      else this.raw.exec(`ROLLBACK TO ${sp}; RELEASE ${sp}`);
      throw err;
    }
  }
}

export function openDb(file: string): Db {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Db(file);
  runMigrations(db);
  return db;
}

export function db(): Db {
  if (!g.__nudgeDb) {
    const file = process.env.NUDGE_DB_FILE ?? path.join(dataDir(), 'db', 'nudge.sqlite');
    g.__nudgeDb = openDb(file);
  }
  return g.__nudgeDb;
}

/** Test helper: replace the global connection (e.g. with an in-memory db). */
export function __setDbForTests(instance: Db | undefined) {
  g.__nudgeDb = instance;
}

export const now = () => Date.now();
