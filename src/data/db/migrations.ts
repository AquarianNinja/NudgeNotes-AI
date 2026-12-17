export const MIGRATIONS: string[] = [
  // 001 — initial schema
  `
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meetings (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    state TEXT NOT NULL DEFAULT 'processing',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS recordings (
    id TEXT PRIMARY KEY NOT NULL,
    meeting_id TEXT NOT NULL REFERENCES meetings(id),
    file_uri TEXT NOT NULL,
    format TEXT NOT NULL,
    bytes INTEGER NOT NULL DEFAULT 0,
    sha256 TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transcript_versions (
    id TEXT PRIMARY KEY NOT NULL,
    meeting_id TEXT NOT NULL REFERENCES meetings(id),
    engine_id TEXT NOT NULL,
    engine_model_id TEXT NOT NULL,
    speaker_attributed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS speakers (
    id TEXT PRIMARY KEY NOT NULL,
    transcript_id TEXT NOT NULL REFERENCES transcript_versions(id),
    label TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS segments (
    id TEXT PRIMARY KEY NOT NULL,
    transcript_id TEXT NOT NULL REFERENCES transcript_versions(id),
    speaker_id TEXT NOT NULL,
    text TEXT NOT NULL,
    start_ms INTEGER NOT NULL,
    end_ms INTEGER NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS consents (
    id TEXT PRIMARY KEY NOT NULL,
    meeting_id TEXT NOT NULL,
    vendor TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'cloud-send',
    granted INTEGER NOT NULL,
    purpose TEXT NOT NULL,
    retention_note TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS engines (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    lane TEXT NOT NULL,
    languages TEXT NOT NULL,
    price_label TEXT NOT NULL,
    price_date TEXT,
    band TEXT NOT NULL,
    band_reason TEXT,
    evidence_chip TEXT NOT NULL,
    size_label TEXT,
    sort INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS outbox (
    id TEXT PRIMARY KEY NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error_class TEXT,
    next_attempt_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS flows (
    id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL,
    meeting_id TEXT,
    state TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_segments_transcript ON segments(transcript_id, sort);
  CREATE INDEX IF NOT EXISTS idx_outbox_status ON outbox(status, next_attempt_at);
  CREATE INDEX IF NOT EXISTS idx_consents_meeting ON consents(meeting_id);
  `,
];

export type MigratableDb = {
  execAsync: (sql: string) => Promise<void>;
  getFirstAsync: (sql: string, params?: unknown[]) => Promise<{ value: string } | null>;
  runAsync: (sql: string, params?: unknown[]) => Promise<unknown>;
};

export async function migrate(db: MigratableDb): Promise<number> {
  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
  );
  const row = await db.getFirstAsync(
    "SELECT value FROM meta WHERE key = 'schema_version'",
  );
  const current = row ? Number(row.value) : 0;
  for (let version = current; version < MIGRATIONS.length; version += 1) {
    await db.execAsync('BEGIN');
    try {
      await db.execAsync(MIGRATIONS[version]);
      await db.runAsync(
        'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        ['schema_version', String(version + 1)],
      );
      await db.execAsync('COMMIT');
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  }
  return MIGRATIONS.length;
}
