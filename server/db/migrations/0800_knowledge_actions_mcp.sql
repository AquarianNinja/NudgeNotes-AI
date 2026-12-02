-- CS-11 Knowledge Index & Search (APP07-F047, APP02-F020), CS-12 Actions & Follow-ups (APP01-F052),
-- MCP / OAuth / CLI developer access (APP01-F076, APP01-F077, APP01-F077.1).
-- Privacy: audit and access tables hold ids, codes and timestamps only — never meeting content or secrets.

-- ───────────── CS-11 search metadata (FTS5 tables live in 0001_core.sql) ─────────────
-- Side table for FTS docs: speaker filter, audience (owner vs recipient-visible published content),
-- share part (X-11) and segment end. Docs indexed by other modules without a row here are owner-only.
CREATE TABLE search_doc_meta (
  doc_kind TEXT NOT NULL,
  doc_id TEXT NOT NULL,
  meeting_id TEXT,
  owner_id TEXT NOT NULL,
  speaker_id TEXT,
  version_id TEXT,
  seg_key TEXT,
  end_ms INTEGER,
  audience TEXT NOT NULL DEFAULT 'owner' CHECK (audience IN ('owner','all','recipient')),
  part TEXT,
  PRIMARY KEY (doc_kind, doc_id)
);
CREATE INDEX idx_search_meta_meeting ON search_doc_meta(meeting_id);

-- What was last indexed for each meeting (honest "index updating" state + stale sweep).
CREATE TABLE search_index_state (
  meeting_id TEXT PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  transcript_version_id TEXT,
  notes_version_id TEXT,
  anchors_at INTEGER,
  actions_at INTEGER,
  doc_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'indexed' CHECK (status IN ('indexed','skipped_local_only','skipped_inactive')),
  indexed_at INTEGER NOT NULL
);
CREATE INDEX idx_search_state_owner ON search_index_state(owner_id);

-- ───────────── CS-12 Action Center (APP01-F052, APP01-F017.2) ─────────────
ALTER TABLE action_items ADD COLUMN origin TEXT NOT NULL DEFAULT 'ai';
ALTER TABLE action_items ADD COLUMN owner_is_me INTEGER NOT NULL DEFAULT 0;
ALTER TABLE action_items ADD COLUMN draft_artifact_id TEXT;
ALTER TABLE action_items ADD COLUMN status_changed_at INTEGER;
CREATE INDEX idx_actions_meeting ON action_items(meeting_id);

-- Audit trail per action (status changes, acceptance, edits, drafts used, reassignment).
CREATE TABLE action_events (
  id TEXT PRIMARY KEY,
  action_id TEXT NOT NULL REFERENCES action_items(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  actor_id TEXT,
  kind TEXT NOT NULL,
  data_json TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX idx_action_events_action ON action_events(action_id, at);

-- User-authorised owner reassignment workflow (APP01-F017.2 / APP01-F039): request → explicit confirm.
CREATE TABLE action_reassignments (
  id TEXT PRIMARY KEY,
  action_id TEXT NOT NULL REFERENCES action_items(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  from_speaker_id TEXT,
  from_display TEXT,
  from_is_me INTEGER NOT NULL DEFAULT 0,
  to_speaker_id TEXT,
  to_display TEXT,
  to_is_me INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','superseded')),
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  decided_by TEXT
);
CREATE INDEX idx_action_reassign_action ON action_reassignments(action_id, status);

-- ───────────── MCP OAuth 2.1 authorization server (APP01-F077) ─────────────
CREATE TABLE oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_secret_hash TEXT,
  client_name TEXT NOT NULL,
  redirect_uris_json TEXT NOT NULL,
  token_endpoint_auth_method TEXT NOT NULL DEFAULT 'none',
  grant_types_json TEXT NOT NULL DEFAULT '["authorization_code","refresh_token"]',
  client_uri TEXT,
  logo_uri TEXT,
  registration_type TEXT NOT NULL CHECK (registration_type IN ('dynamic','metadata_document')),
  metadata_fetched_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE oauth_auth_requests (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  scopes TEXT NOT NULL,
  state TEXT,
  code_challenge TEXT NOT NULL,
  resource TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  decided_at INTEGER
);

-- One grant per user + client = one "connected AI tool" (one-tap disconnect revokes it).
CREATE TABLE oauth_grants (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  scopes TEXT NOT NULL,
  resource TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX idx_oauth_grants_user ON oauth_grants(user_id, revoked_at);

CREATE TABLE oauth_codes (
  code_hash TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES oauth_grants(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  scopes TEXT NOT NULL,
  resource TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

-- Access + refresh tokens: only SHA-256 hashes are stored; audience-bound via `resource`.
CREATE TABLE oauth_tokens (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('access','refresh')),
  grant_id TEXT NOT NULL REFERENCES oauth_grants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  scopes TEXT NOT NULL,
  resource TEXT NOT NULL,
  family_id TEXT NOT NULL,
  code_hash TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  revoked_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_oauth_tokens_grant ON oauth_tokens(grant_id);
CREATE INDEX idx_oauth_tokens_family ON oauth_tokens(family_id);

-- Personal access tokens for local AI tools (MCP) — hashed, scoped, revocable.
CREATE TABLE mcp_personal_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  scopes TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX idx_mcp_pat_user ON mcp_personal_tokens(user_id);

-- Access history (APP01-F077): who (credential), what (operation/target), which meeting, outcome.
CREATE TABLE mcp_access_log (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_kind TEXT NOT NULL CHECK (credential_kind IN ('oauth','personal_token','self_test')),
  credential_id TEXT,
  client_id TEXT,
  operation TEXT NOT NULL,
  target TEXT,
  meeting_id TEXT,
  outcome TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX idx_mcp_log_user ON mcp_access_log(user_id, at);

-- ───────────── CLI personal tokens (APP01-F076) ─────────────
CREATE TABLE cli_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  scopes TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX idx_cli_tokens_user ON cli_tokens(user_id);
