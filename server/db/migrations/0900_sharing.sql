-- ───────────── CS-15 Access Policy & Sharing ─────────────
-- One Access Policy engine for every sharing path (X-11): invitations, public links, chat shares, Meeting Rooms.
-- C-10 private by default · APP07-F031 default link visibility · APP07-F032/F032.1 per-part + identity detail ·
-- APP07-F033/F033.1/F033.2 invitations, access review, share sheet · APP07-F035/F035.1 viewer + recipient notes ·
-- APP08-F002 password-protected recaps · APP02-F022 owner AI chats never shared (no 'ai_chat' part exists here).
-- Tokens are stored only as sha256 hashes; public-link tokens are additionally sealed (AES-GCM) so the owner can copy them again.

-- Per-recipient grants. parts_json ⊆ ["summary","notes","actions","transcript","audio"] (validated in code).
CREATE TABLE share_grants (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('invitation','chat','room')),
  source_ref TEXT,
  batch_id TEXT NOT NULL,
  recipient_email TEXT NOT NULL COLLATE NOCASE,
  recipient_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  is_external INTEGER NOT NULL DEFAULT 0,
  parts_json TEXT NOT NULL,
  can_download INTEGER NOT NULL DEFAULT 0,
  can_copy INTEGER NOT NULL DEFAULT 1,
  online_only INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','accepted','revoked','expired')),
  token_hash TEXT UNIQUE,
  token_issued_at INTEGER,
  password_hash TEXT,
  password_failed INTEGER NOT NULL DEFAULT 0,
  password_locked_until INTEGER,
  expires_at INTEGER,
  accepted_at INTEGER,
  revoked_at INTEGER,
  revoke_reason TEXT,
  notes_purged_at INTEGER,
  recipient_ack_at INTEGER,
  last_viewed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_share_grants_meeting ON share_grants(meeting_id, state);
CREATE INDEX idx_share_grants_owner ON share_grants(owner_id, state);
CREATE INDEX idx_share_grants_recipient ON share_grants(recipient_user_id, state);
CREATE INDEX idx_share_grants_email ON share_grants(recipient_email, state);
CREATE INDEX idx_share_grants_batch ON share_grants(batch_id);
-- One live grant per meeting × path × recipient; re-sharing after revocation creates a NEW grant and link.
CREATE UNIQUE INDEX uq_share_grants_live ON share_grants(meeting_id, source, COALESCE(source_ref, ''), recipient_email)
  WHERE state IN ('pending','accepted');

-- Public links (APP07-F031): opt-in, anonymous, SUMMARY ONLY. There is deliberately no parts column,
-- so a public link can never be widened beyond the summary (APP07-F032, APP08-F002).
CREATE TABLE share_links (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  token_ciphertext TEXT NOT NULL,
  token_iv TEXT NOT NULL,
  token_tag TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active','revoked')),
  password_hash TEXT,
  password_version INTEGER NOT NULL DEFAULT 0,
  password_failed INTEGER NOT NULL DEFAULT 0,
  password_locked_until INTEGER,
  expires_at INTEGER,
  rotation_count INTEGER NOT NULL DEFAULT 0,
  rotated_at INTEGER,
  view_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at INTEGER,
  revoked_at INTEGER,
  revoke_reason TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_share_links_meeting ON share_links(meeting_id, state);
CREATE UNIQUE INDEX uq_share_links_active ON share_links(meeting_id) WHERE state = 'active';

-- Share preferences prepared while processing, and parts deferred because they were not ready (APP07-F033.2, OQ-46).
-- Nothing in this table is ever sent; the owner must confirm again.
CREATE TABLE share_drafts (
  meeting_id TEXT PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('prepared','deferred')),
  data_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 'Ask After Each Meeting' prompt outcome per meeting (C-10, APP02-F013 merged).
CREATE TABLE share_prompts (
  meeting_id TEXT PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('dismissed','shared')),
  at INTEGER NOT NULL
);
