-- CS-10 AI Generation Engine (APP01-F022, APP01-F039/.1/.2, APP07-F042/F043/F045, UF-01, APP12-F001, APP13-F002).
-- library_items / library_item_versions (X-08) live in 0001_core.sql; this file adds CS-10 bookkeeping only.

-- One row per AI generation job: pins the template version the run started with (APP01-F039.1),
-- records the estimate shown/used (APP07-F022) and the resulting artifact version. Ids and numbers only.
CREATE TABLE ai_runs (
  id TEXT PRIMARY KEY,
  job_id TEXT UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('notes','notes_section','mindnote','infographic','scorecard','report','personal_summary')),
  template_item_id TEXT,
  template_version_id TEXT,
  transcript_version_id TEXT,
  section_key TEXT,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','waiting','completed','failed','skipped')),
  estimate_json TEXT,
  result_version_id TEXT,
  suspicious_count INTEGER NOT NULL DEFAULT 0,
  removed_links INTEGER NOT NULL DEFAULT 0,
  dropped_evidence INTEGER NOT NULL DEFAULT 0,
  error_code TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_ai_runs_meeting ON ai_runs(meeting_id, kind, created_at);

-- Default-template history so a new default applies to NEW meetings only (APP01-F039.1).
CREATE TABLE template_default_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  set_at INTEGER NOT NULL
);
CREATE INDEX idx_template_default_history ON template_default_history(user_id, type, set_at);

CREATE INDEX idx_library_items_owner ON library_items(owner_id, type, deleted_at);

-- Multi-meeting and recurring reports (APP12-F001). Private by default; owner-only in R1.
CREATE TABLE report_definitions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  template_item_id TEXT,
  filters_json TEXT NOT NULL DEFAULT '{}',
  schedule_rule TEXT,
  schedule_id TEXT,
  deliver_email INTEGER NOT NULL DEFAULT 0,
  artifact_id TEXT,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_report_definitions_owner ON report_definitions(owner_id, deleted_at);

CREATE TABLE report_runs (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES report_definitions(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id TEXT,
  trigger TEXT NOT NULL CHECK (trigger IN ('manual','schedule')),
  status TEXT NOT NULL CHECK (status IN ('running','waiting','completed','failed','skipped')),
  meeting_ids_json TEXT NOT NULL DEFAULT '[]',
  version_id TEXT,
  error_code TEXT,
  error_hint TEXT,
  created_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX idx_report_runs_report ON report_runs(report_id, created_at);
