-- Core schema shared by all canonical services.
-- Conventions: TEXT ids (uuid), INTEGER epoch-ms timestamps, *_json TEXT columns, 0/1 booleans.
-- Module-owned tables live in their own numbered migration files (see docs/CONVENTIONS.md).

-- ───────────── CS-01 Identity, accounts, entitlement (APP01-F070, F071, F068, APP07-F022) ─────────────
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email_domain TEXT NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified_at INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','closing','closed')),
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro')),
  closure_requested_at INTEGER,
  grace_until INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  user_agent TEXT
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE email_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  email TEXT,
  purpose TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  data_json TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE user_settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);

-- Encrypted server-side key vault (APP01-F068 web exception, risk R-12). user_id NULL = operator key.
CREATE TABLE provider_credentials (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  label TEXT,
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  tag TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  last4 TEXT,
  last_tested_at INTEGER,
  last_test_ok INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, provider)
);

-- Metering (CS-01 / X-15). Units are never interchangeable (APP07-F022).
CREATE TABLE credit_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wallet TEXT NOT NULL CHECK (wallet IN ('pro','byok')),
  unit TEXT NOT NULL CHECK (unit IN ('credits','tokens','audio_seconds')),
  amount REAL NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('grant','reserve','capture','release','refund','adjust')),
  activity TEXT,
  provider TEXT,
  model TEXT,
  meeting_id TEXT,
  job_id TEXT,
  reservation_id TEXT,
  idempotency_key TEXT UNIQUE,
  usage_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_ledger_user ON credit_ledger(user_id, wallet, unit);

CREATE TABLE credit_reservations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wallet TEXT NOT NULL,
  unit TEXT NOT NULL,
  amount REAL NOT NULL,
  purpose TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('held','captured','released','pending_approval')),
  meeting_id TEXT,
  job_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE budgets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('global','meeting','template')),
  scope_id TEXT,
  wallet TEXT NOT NULL CHECK (wallet IN ('pro','byok')),
  unit TEXT NOT NULL,
  limit_amount REAL NOT NULL,
  period TEXT NOT NULL DEFAULT 'month' CHECK (period IN ('none','month')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE usage_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT,
  wallet TEXT NOT NULL,
  input_tokens INTEGER,
  output_tokens INTEGER,
  audio_seconds REAL,
  credits REAL,
  meeting_id TEXT,
  job_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE pending_charges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reservation_id TEXT,
  amount REAL NOT NULL,
  unit TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_approval' CHECK (status IN ('awaiting_approval','approved','declined','processed_on_device')),
  meeting_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- ───────────── Platform: jobs, events, notifications, email, flags, audit ─────────────
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  lane TEXT NOT NULL DEFAULT 'default',
  priority INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','paused','waiting','completed','failed','cancelled')),
  user_id TEXT,
  meeting_id TEXT,
  payload_json TEXT NOT NULL DEFAULT '{}',
  result_json TEXT,
  progress REAL,
  stage TEXT,
  eta_ms INTEGER,
  wait_reason TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  run_after INTEGER NOT NULL DEFAULT 0,
  lease_until INTEGER,
  leased_by TEXT,
  idempotency_key TEXT UNIQUE,
  last_error_code TEXT,
  last_error_hint TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
CREATE INDEX idx_jobs_ready ON jobs(status, run_after, priority);
CREATE INDEX idx_jobs_meeting ON jobs(meeting_id);

CREATE TABLE job_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id TEXT NOT NULL,
  at INTEGER NOT NULL,
  type TEXT NOT NULL,
  data_json TEXT
);

CREATE TABLE worker_leases (
  name TEXT PRIMARY KEY,
  holder TEXT NOT NULL,
  until INTEGER NOT NULL
);

-- SSE event log (resumable with Last-Event-ID).
CREATE TABLE event_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX idx_event_log_user ON event_log(user_id, id);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  dedupe_key TEXT,
  read_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at);
CREATE INDEX idx_notifications_dedupe ON notifications(user_id, dedupe_key, created_at);

CREATE TABLE push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  keys_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE email_outbox (
  id TEXT PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  text_body TEXT NOT NULL,
  html_body TEXT,
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','not_configured','failed')),
  error TEXT,
  related_user_id TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER
);

CREATE TABLE feature_flags (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL,
  note TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE release_gates (
  key TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('blocked','passed')),
  evidence TEXT,
  updated_at INTEGER NOT NULL
);
INSERT INTO release_gates (key, status, evidence, updated_at) VALUES
  ('RG-01', 'blocked', 'Prompt-injection security acceptance not yet signed off (APP01-F048).', 0),
  ('RG-02', 'blocked', 'Biometric legal and privacy approval pending (APP07-F012).', 0);

-- Privacy-safe audit trail: ids and codes only, never content.
CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  actor_id TEXT,
  action TEXT NOT NULL,
  target_kind TEXT,
  target_id TEXT,
  data_json TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX idx_audit_target ON audit_log(target_kind, target_id);

-- ───────────── CS-02/03/04 Meetings, capture, media, artifacts ─────────────
CREATE TABLE meetings (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_source TEXT NOT NULL DEFAULT 'fallback' CHECK (title_source IN ('user','calendar','ai','fallback')),
  language TEXT NOT NULL DEFAULT 'en',
  source TEXT NOT NULL CHECK (source IN ('browser','desktop','phone','bot','watch','imported','migrated')),
  source_detail TEXT,
  processing_mode TEXT NOT NULL DEFAULT 'on_device' CHECK (processing_mode IN ('on_device','cloud')),
  local_only INTEGER NOT NULL DEFAULT 0,
  lifecycle_state TEXT NOT NULL DEFAULT 'active',
  status TEXT NOT NULL DEFAULT 'draft',
  started_at INTEGER,
  ended_at INTEGER,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  calendar_event_id TEXT,
  series_key TEXT,
  template_id TEXT,
  template_version_id TEXT,
  transcription_engine TEXT,
  primary_transcript_version_id TEXT,
  published_notes_version_id TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  project TEXT,
  client TEXT,
  discarded_at INTEGER,
  purge_after INTEGER,
  legal_hold INTEGER NOT NULL DEFAULT 0,
  workspace_id TEXT,
  row_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_meetings_owner ON meetings(owner_id, lifecycle_state, started_at);

CREATE TABLE recording_sessions (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  source_type TEXT NOT NULL,
  device_label TEXT,
  state TEXT NOT NULL,
  consent_record_id TEXT,
  resumed_from TEXT,
  join_code TEXT UNIQUE,
  started_at INTEGER,
  ended_at INTEGER,
  last_heartbeat INTEGER,
  context_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_rec_sessions_meeting ON recording_sessions(meeting_id);

CREATE TABLE channels (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  session_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('mic','phone_mic','bot_mixed','participant','import')),
  device_label TEXT,
  owner_user_id TEXT,
  clock_offset_ms INTEGER NOT NULL DEFAULT 0,
  global_start_ms INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  sample_rate INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL
);

CREATE TABLE recording_gaps (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  channel_id TEXT,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  channel_id TEXT,
  role TEXT NOT NULL CHECK (role IN ('original','canonical','enhanced','redacted','extracted','section','photo','attachment','export')),
  mime TEXT NOT NULL,
  path TEXT NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  sample_rate INTEGER,
  channels_count INTEGER,
  sha256 TEXT,
  peaks_path TEXT,
  label TEXT,
  parent_asset_id TEXT,
  data_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_media_meeting ON media_assets(meeting_id, role);

CREATE TABLE upload_sessions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  channel_id TEXT,
  purpose TEXT NOT NULL CHECK (purpose IN ('recording','import','photo','attachment')),
  filename TEXT,
  mime TEXT,
  total_bytes INTEGER,
  received_bytes INTEGER NOT NULL DEFAULT 0,
  chunk_size INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  sha256 TEXT,
  asset_id TEXT,
  error_code TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE upload_chunks (
  upload_id TEXT NOT NULL REFERENCES upload_sessions(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  PRIMARY KEY (upload_id, seq)
);

-- One versioning service for every artifact kind (X-09, APP01-F008, APP07-F043).
CREATE TABLE artifacts (
  id TEXT PRIMARY KEY,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT,
  current_version_id TEXT,
  published_version_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_artifacts_meeting ON artifacts(meeting_id, kind);

CREATE TABLE artifact_versions (
  id TEXT PRIMARY KEY,
  artifact_id TEXT NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  parent_version_id TEXT,
  origin TEXT NOT NULL,
  engine TEXT,
  template_version_id TEXT,
  is_draft INTEGER NOT NULL DEFAULT 0,
  label TEXT,
  content_json TEXT,
  content_path TEXT,
  content_hash TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (artifact_id, version_no)
);

CREATE TABLE transcript_segments (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES artifact_versions(id) ON DELETE CASCADE,
  seg_key TEXT NOT NULL,
  channel_id TEXT,
  speaker_id TEXT,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  text TEXT NOT NULL,
  words_json TEXT,
  confidence REAL,
  flags_json TEXT
);
CREATE INDEX idx_segments_version ON transcript_segments(version_id, start_ms);

-- Artifact lineage graph (X-13): deletion, redaction, revocation and closure walk this graph.
CREATE TABLE lineage_edges (
  id TEXT PRIMARY KEY,
  from_kind TEXT NOT NULL,
  from_id TEXT NOT NULL,
  to_kind TEXT NOT NULL,
  to_id TEXT NOT NULL,
  relation TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_lineage_from ON lineage_edges(from_kind, from_id);
CREATE INDEX idx_lineage_to ON lineage_edges(to_kind, to_id);

-- One Anchor entity for Bookmarks, Saved passages, Pins, Photo moments, gaps (X-06).
CREATE TABLE anchors (
  id TEXT PRIMARY KEY,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('bookmark','saved_passage','pin','photo_moment','gap')),
  t_ms INTEGER,
  end_ms INTEGER,
  target_kind TEXT,
  target_id TEXT,
  label TEXT,
  category TEXT,
  note TEXT,
  visibility TEXT NOT NULL DEFAULT 'owner' CHECK (visibility IN ('owner','shared')),
  media_asset_id TEXT,
  ocr_text TEXT,
  data_json TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_anchors_meeting ON anchors(meeting_id, type);

CREATE TABLE state_transitions (
  id TEXT PRIMARY KEY,
  machine TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  from_state TEXT,
  to_state TEXT NOT NULL,
  actor TEXT,
  reason TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX idx_transitions_entity ON state_transitions(machine, entity_id);

-- ───────────── CS-08 Speakers (stable IDs, display-label-only renames — APP01-F017.2) ─────────────
CREATE TABLE speakers (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  auto_label TEXT NOT NULL,
  display_label TEXT NOT NULL,
  label_source TEXT NOT NULL DEFAULT 'auto',
  label_visibility TEXT NOT NULL DEFAULT 'shared' CHECK (label_visibility IN ('shared','owner_only')),
  color_index INTEGER NOT NULL DEFAULT 0,
  channel_id TEXT,
  merged_into TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_speakers_meeting ON speakers(meeting_id);

CREATE TABLE speaker_label_events (
  id TEXT PRIMARY KEY,
  speaker_id TEXT NOT NULL,
  meeting_id TEXT NOT NULL,
  actor_id TEXT,
  old_label TEXT,
  new_label TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('line','everywhere')),
  segment_id TEXT,
  source TEXT NOT NULL,
  at INTEGER NOT NULL
);

-- ───────────── CS-14 Consent (APP07-F016) ─────────────
CREATE TABLE consent_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  session_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('recording','biometric','standing')),
  wording_version TEXT NOT NULL,
  method TEXT NOT NULL,
  subject TEXT,
  created_at INTEGER NOT NULL
);

-- ───────────── CS-17 Personal notes store — Office Diary (X-07, APP07-F024) ─────────────
CREATE TABLE personal_notes (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('my_thought','personal_summary','recipient_note','action_note','mindnote_annotation','pin_note')),
  meeting_id TEXT,
  linked_kind TEXT,
  linked_id TEXT,
  t_ms INTEGER,
  title TEXT,
  body TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'typed' CHECK (source IN ('typed','dictated','ai')),
  category TEXT,
  favorite INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_personal_notes_owner ON personal_notes(owner_id, kind, updated_at);
CREATE INDEX idx_personal_notes_meeting ON personal_notes(meeting_id);

-- ───────────── CS-10 Template and Prompt Library (X-08) ─────────────
CREATE TABLE library_items (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  type TEXT NOT NULL CHECK (type IN ('note','mindnote','report','scorecard_section')),
  builtin_key TEXT,
  name TEXT NOT NULL,
  description TEXT,
  folder TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  current_version_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE TABLE library_item_versions (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES library_items(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  config_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (item_id, version_no)
);

-- ───────────── CS-12 Action items (APP01-F052) — created by notes generation ─────────────
CREATE TABLE action_items (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT,
  owner_speaker_id TEXT,
  owner_display TEXT,
  due_text TEXT,
  due_at INTEGER,
  status TEXT NOT NULL DEFAULT 'needs_review',
  stated_urgency TEXT,
  ai_priority TEXT,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  source_version_id TEXT,
  accepted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_actions_owner ON action_items(owner_id, status);

-- ───────────── CS-11 Knowledge index (APP07-F047) ─────────────
-- Approximate (stemmed) and exact (unstemmed) matching.
CREATE VIRTUAL TABLE search_index USING fts5(
  title, body,
  doc_kind UNINDEXED, doc_id UNINDEXED, meeting_id UNINDEXED, owner_id UNINDEXED, t_ms UNINDEXED,
  tokenize = 'porter unicode61'
);
CREATE VIRTUAL TABLE search_exact USING fts5(
  title, body,
  doc_kind UNINDEXED, doc_id UNINDEXED, meeting_id UNINDEXED, owner_id UNINDEXED, t_ms UNINDEXED,
  tokenize = 'unicode61'
);
-- Owner-only My Thoughts index (kept separate by design).
CREATE VIRTUAL TABLE thoughts_index USING fts5(
  title, body,
  note_id UNINDEXED, owner_id UNINDEXED, meeting_id UNINDEXED,
  tokenize = 'porter unicode61'
);
