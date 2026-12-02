import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Db } from './index';

/**
 * Numbered SQL migrations in server/db/migrations (NNNN_name.sql).
 * Module owners add their own file (e.g. 0300_transcription.sql) — never edit an applied one.
 */
export function migrationsDir() {
  return process.env.NUDGE_MIGRATIONS_DIR ?? path.join(process.cwd(), 'server', 'db', 'migrations');
}

export function runMigrations(db: Db) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    applied_at INTEGER NOT NULL
  )`);
  const dir = migrationsDir();
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
  const applied = new Map(
    db.all<{ name: string; checksum: string }>('SELECT name, checksum FROM schema_migrations').map((r) => [r.name, r.checksum]),
  );
  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const checksum = crypto.createHash('sha256').update(sql).digest('hex');
    const prev = applied.get(file);
    if (prev) {
      if (prev !== checksum && process.env.NODE_ENV !== 'production') {
        console.warn(`[migrate] ${file} changed after being applied; create a new migration instead.`);
      }
      continue;
    }
    db.tx(() => {
      db.exec(sql);
      db.run('INSERT INTO schema_migrations (name, checksum, applied_at) VALUES (?, ?, ?)', [file, checksum, Date.now()]);
    });
  }
}
