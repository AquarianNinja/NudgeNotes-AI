-- ───────────── CS-17 Office Diary & Personal Notes (APP07-F024, X-07, X-04) ─────────────
-- Notes themselves live in the one personal-notes store (`personal_notes`, 0001_core.sql).
-- Personal reminders and follow-ups converted from a note. Firing goes through the one
-- scheduler (X-03, `schedules` kind 'reminder.fire'); this table keeps the user-facing state.
CREATE TABLE diary_reminders (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_id TEXT NOT NULL REFERENCES personal_notes(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('reminder','follow_up')),
  -- Short text the owner wrote for the reminder; it is the only note text a notification may show.
  label TEXT,
  remind_at INTEGER NOT NULL,
  schedule_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','fired','done','cancelled')),
  fired_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_diary_reminders_owner ON diary_reminders(owner_id, status, remind_at);
CREATE INDEX idx_diary_reminders_note ON diary_reminders(note_id);

-- ───────────── CS-18 Team Chat (UF-02 R1; NanoBots dropped by product-owner decision) ─────────────
-- Email-based connections. One row per pair; user_a < user_b keeps the pair unique.
CREATE TABLE chat_connections (
  user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitation_id TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_a, user_b),
  CHECK (user_a < user_b)
);
CREATE INDEX idx_chat_connections_b ON chat_connections(user_b);

-- Invitations by email (tokenised link; people without accounts register first — APP07-F033 / OQ-45).
CREATE TABLE chat_invitations (
  id TEXT PRIMARY KEY,
  inviter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL COLLATE NOCASE,
  invitee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','revoked','expired')),
  expires_at INTEGER NOT NULL,
  responded_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_chat_inv_email ON chat_invitations(email, status);
CREATE INDEX idx_chat_inv_inviter ON chat_invitations(inviter_id, status);

-- Block / report basics (OQ-53 open: placeholder safety rules).
CREATE TABLE chat_blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE INDEX idx_chat_blocks_blocked ON chat_blocks(blocked_id);

-- Reports are stored for operator review only; no automated moderation in R1 (OQ-53).
CREATE TABLE chat_reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conversation_id TEXT,
  message_id TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('spam','harassment','inappropriate','other')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed')),
  created_at INTEGER NOT NULL
);

-- Direct messages, group chats and Meeting Rooms. No workspaces or channels in R1 (T-13.3).
CREATE TABLE chat_conversations (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('direct','group','room')),
  title TEXT,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL,
  -- "<userA>:<userB>" (sorted) so a pair has exactly one direct conversation.
  direct_key TEXT UNIQUE,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  last_message_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
-- One Meeting Room per meeting.
CREATE UNIQUE INDEX uq_chat_room_meeting ON chat_conversations(meeting_id) WHERE kind = 'room' AND meeting_id IS NOT NULL;

CREATE TABLE chat_members (
  conversation_id TEXT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  added_by TEXT,
  joined_at INTEGER NOT NULL,
  last_read_at INTEGER NOT NULL DEFAULT 0,
  left_at INTEGER,
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX idx_chat_members_user ON chat_members(user_id, left_at);

-- Messages. Not end-to-end encrypted (OQ-52 open): the server stores and can read them.
CREATE TABLE chat_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  -- Client-generated id: offline retries reuse it, so a message is never stored twice.
  client_msg_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('text','file','share','system')),
  body TEXT NOT NULL DEFAULT '',
  data_json TEXT,
  created_at INTEGER NOT NULL,
  edited_at INTEGER,
  deleted_at INTEGER
);
CREATE UNIQUE INDEX uq_chat_messages_client ON chat_messages(sender_id, client_msg_id);
CREATE INDEX idx_chat_messages_conv ON chat_messages(conversation_id, created_at);
CREATE INDEX idx_chat_messages_sender ON chat_messages(sender_id, created_at);

-- Files (small-file upload ≤ 25 MB; bytes live in media_assets role 'attachment').
CREATE TABLE chat_files (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  message_id TEXT,
  asset_id TEXT NOT NULL,
  uploader_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_chat_files_conv ON chat_files(conversation_id, created_at);

-- Meeting content shared into chat. Access itself is granted by the CS-15 policy (grant ids kept here).
CREATE TABLE chat_shares (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  message_id TEXT,
  meeting_id TEXT NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parts_json TEXT NOT NULL,
  grant_ids_json TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL CHECK (source IN ('chat','room')),
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_chat_shares_conv ON chat_shares(conversation_id);

-- Activity Center: mentions, invitations, connections, shares, being added to groups/rooms.
CREATE TABLE chat_activity (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('mention','invitation','connection','share','room_added','group_added')),
  actor_id TEXT,
  conversation_id TEXT,
  message_id TEXT,
  invitation_id TEXT,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE INDEX idx_chat_activity_user ON chat_activity(user_id, created_at);

-- Chat search (keyword, free). Visibility is enforced at query time by joining current membership.
CREATE VIRTUAL TABLE chat_search USING fts5(
  body,
  message_id UNINDEXED, conversation_id UNINDEXED,
  tokenize = 'porter unicode61'
);
