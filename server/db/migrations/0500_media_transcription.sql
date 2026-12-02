-- CS-06 Media Pipeline & Import + CS-07 Transcription Orchestrator.
-- Conventions: TEXT ids, epoch-ms timestamps, *_json TEXT columns, 0/1 booleans.

-- ───────────── Imports (APP01-F014, APP01-F015, APP02-F033) ─────────────
-- One row per imported file. One recording in, one meeting out: meeting_id is set once and never split.
CREATE TABLE media_import_batches (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_count INTEGER NOT NULL DEFAULT 0,
  total_bytes INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE media_imports (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch_id TEXT REFERENCES media_import_batches(id) ON DELETE SET NULL,
  upload_id TEXT,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL,
  job_id TEXT,
  filename TEXT NOT NULL,
  title TEXT,
  mime TEXT,
  ext TEXT NOT NULL,
  total_bytes INTEGER NOT NULL,
  advanced INTEGER NOT NULL DEFAULT 0,
  split_channels INTEGER NOT NULL DEFAULT 0,
  engine TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  state TEXT NOT NULL DEFAULT 'preview',
  preview_json TEXT,
  probe_json TEXT,
  error_code TEXT,
  error_hint TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_media_imports_owner ON media_imports(owner_id, created_at);
CREATE INDEX idx_media_imports_meeting ON media_imports(meeting_id);

-- Natural-pause sections of a canonical channel asset. Sections are internal processing units and are
-- never shown as separate meetings (APP02-F033).
CREATE TABLE media_sections (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL,
  channel_id TEXT,
  idx INTEGER NOT NULL,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  cut_reason TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (asset_id, idx)
);
CREATE INDEX idx_media_sections_meeting ON media_sections(meeting_id);

-- ───────────── Cloud transcription work units (CS-07) ─────────────
-- A run is one engine pass over a meeting. Parts are (channel, section) units. Finished parts keep their
-- mapped result, so a re-leased job skips them and never charges twice (APP01-F007.4, X-15).
CREATE TABLE stt_runs (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  job_id TEXT,
  engine TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','needs_approval','completed','failed')),
  partial_approved INTEGER NOT NULL DEFAULT 0,
  version_id TEXT,
  audio_seconds REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_stt_runs_meeting ON stt_runs(meeting_id);

CREATE TABLE stt_parts (
  run_id TEXT NOT NULL REFERENCES stt_runs(id) ON DELETE CASCADE,
  channel_key TEXT NOT NULL,
  part_idx INTEGER NOT NULL,
  asset_id TEXT NOT NULL,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','failed')),
  result_json TEXT,
  audio_seconds REAL,
  error_code TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (run_id, channel_key, part_idx)
);

-- Live streaming sessions (APP01-F006 cloud live). Usage is reconciled once on stop.
CREATE TABLE live_stt_sessions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  engine TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  settled_at INTEGER,
  audio_seconds REAL
);

-- ───────────── Audio health and enhancement (APP09-F001 Part A) ─────────────
CREATE TABLE audio_assessments (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('good','fair','poor')),
  findings_json TEXT NOT NULL,
  recommendation_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_audio_assessments_asset ON audio_assessments(asset_id, created_at);

CREATE TABLE audio_enhancements (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  source_asset_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  resolved_mode TEXT,
  state TEXT NOT NULL,
  result_asset_id TEXT,
  chain_json TEXT,
  report_json TEXT,
  job_id TEXT,
  error_code TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_audio_enhancements_meeting ON audio_enhancements(meeting_id, created_at);

-- Per-meeting media choices: enhancement machine state and which audio feeds transcription.
CREATE TABLE meeting_media_prefs (
  meeting_id TEXT PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  enhancement_state TEXT NOT NULL DEFAULT 'not_assessed',
  transcription_source TEXT NOT NULL DEFAULT 'auto' CHECK (transcription_source IN ('auto','original','enhanced')),
  updated_at INTEGER NOT NULL
);

-- ───────────── Migration Studio (APP07-F051) ─────────────
CREATE TABLE migration_batches (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'previewed' CHECK (status IN ('previewed','importing','completed','partial')),
  job_id TEXT,
  total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE migration_items (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES migration_batches(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  source_app TEXT NOT NULL CHECK (source_app IN ('otter','granola')),
  format TEXT NOT NULL CHECK (format IN ('txt','docx','srt','md')),
  filename TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  parsed_json TEXT NOT NULL,
  selected INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('ready','duplicate','imported','failed','skipped')),
  meeting_id TEXT,
  project TEXT,
  client TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_migration_items_batch ON migration_items(batch_id);

-- Fingerprint registry: one meeting per source document per owner, across all batches (duplicate-safe).
CREATE TABLE migration_fingerprints (
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fingerprint TEXT NOT NULL,
  meeting_id TEXT NOT NULL,
  source_app TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, fingerprint)
);
