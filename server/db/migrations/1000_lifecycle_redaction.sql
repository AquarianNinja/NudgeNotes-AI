-- CS-16 Lifecycle, Deletion, Export & Archive + CS-14 Redaction Studio + account closure.
-- APP01-F023 (export), APP01-F023.3 (archive), APP01-F060 / F060.2 (deletion), APP05-F003 (redaction),
-- APP02-F036 (account closure). Every table here stores ids, counts, ranges and codes only — never
-- meeting content (privacy-safe audit, APP05-F003).

-- Meeting lifecycle record (deletion machine, X-05). Survives the purge as a tombstone without content.
CREATE TABLE lifecycle_records (
  meeting_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  state TEXT NOT NULL,
  include_thoughts INTEGER NOT NULL DEFAULT 0,
  discarded_at INTEGER,
  purge_after INTEGER,
  restored_at INTEGER,
  purge_requested_at INTEGER,
  purged_at INTEGER,
  revoked_json TEXT,
  summary_json TEXT,
  restriction TEXT,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_lifecycle_owner ON lifecycle_records(owner_id, state);

-- Action Center: items of discarded meetings are hidden, and shown again on restore (APP01-F060.2).
-- Action Center queries should filter `lifecycle_hidden_at IS NULL`.
ALTER TABLE action_items ADD COLUMN lifecycle_hidden_at INTEGER;

-- Exports already made (external copies). Used by deletion inventory and the redaction
-- "External Copy Not Recalled" status. Formats/parts only — never the exported content.
CREATE TABLE exports (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  kind TEXT NOT NULL,
  formats_json TEXT NOT NULL DEFAULT '[]',
  parts_json TEXT NOT NULL DEFAULT '[]',
  audience TEXT NOT NULL DEFAULT 'me',
  bytes INTEGER NOT NULL DEFAULT 0,
  options_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_exports_meeting ON exports(meeting_id, created_at);
CREATE INDEX idx_exports_owner ON exports(owner_id, created_at);

-- Saved export preferences (APP01-F023: "saved preferences").
CREATE TABLE export_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  prefs_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);

-- Full account data archive (APP01-F023.3), built by job `archive.build`.
CREATE TABLE account_archives (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','building','ready','failed','expired')),
  job_id TEXT,
  include_private INTEGER NOT NULL DEFAULT 1,
  path TEXT,
  bytes INTEGER,
  manifest_json TEXT,
  error_code TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  expires_at INTEGER
);
CREATE INDEX idx_archives_owner ON account_archives(owner_id, created_at);

-- Redaction Studio (APP05-F003). `sealed_json` holds the removal targets AES-GCM sealed (bound to the
-- redaction id) only while the job runs; it is cleared once verification succeeds. Everything else is
-- ranges, counts and codes.
CREATE TABLE redactions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  meeting_id TEXT NOT NULL,
  status TEXT NOT NULL,
  reason TEXT NOT NULL,
  ranges_json TEXT NOT NULL DEFAULT '[]',
  item_count INTEGER NOT NULL DEFAULT 0,
  sealed_json TEXT,
  impact_json TEXT,
  verification_json TEXT,
  job_id TEXT,
  authorised_by TEXT,
  auth_method TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX idx_redactions_meeting ON redactions(meeting_id, created_at);

-- Account closure (APP02-F036). Tombstone without email or content.
CREATE TABLE account_closures (
  user_id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  requested_at INTEGER NOT NULL,
  grace_until INTEGER NOT NULL,
  restored_at INTEGER,
  purged_at INTEGER,
  revoked_json TEXT,
  summary_json TEXT,
  updated_at INTEGER NOT NULL
);
