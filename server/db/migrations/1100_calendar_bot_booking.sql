-- CS-13 Calendar, Bot & Scheduling + CS-19 Integrations (APP07-F017*, APP02-F002..F012, APP07-F052, APP10-F003, C-11).
-- Conventions: TEXT ids, epoch-ms timestamps, *_json columns, 0/1 booleans. OAuth tokens are sealed (AES-256-GCM).

-- ───────────── OAuth connections: Google, Microsoft (calendar + Docs), Zoom (meeting links) ─────────────
CREATE TABLE integration_connections (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google','microsoft','zoom')),
  -- Account email shown to the owner only (never logged, never shown on public pages).
  account_label TEXT,
  -- Scopes actually granted (incremental consent: write / Docs scopes are added only when first enabled).
  scopes_json TEXT NOT NULL DEFAULT '[]',
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  tag TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  access_expires_at INTEGER,
  -- APP02-F011: banner states. 'expired' = Calendar disconnected; 'blocked' = blocked by organisation policy.
  status TEXT NOT NULL DEFAULT 'connected' CHECK (status IN ('connected','expired','blocked','error')),
  status_code TEXT,
  sync_token TEXT,
  last_synced_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, provider)
);

-- Single-use OAuth state (CSRF) + PKCE verifier. Expires after 10 minutes.
CREATE TABLE oauth_states (
  state_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  purpose TEXT NOT NULL,
  scopes_json TEXT NOT NULL,
  code_verifier TEXT NOT NULL,
  return_to TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- ───────────── Synced calendar events (APP07-F017, F017.1, F017.2) ─────────────
CREATE TABLE calendar_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  connection_id TEXT NOT NULL REFERENCES integration_connections(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  external_id TEXT NOT NULL,
  series_id TEXT,
  title TEXT NOT NULL DEFAULT '',
  description TEXT,
  location TEXT,
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  all_day INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'confirmed',
  self_response TEXT NOT NULL DEFAULT 'none',
  is_organizer INTEGER NOT NULL DEFAULT 0,
  organizer_email TEXT,
  attendees_json TEXT NOT NULL DEFAULT '[]',
  conference_json TEXT,
  busy INTEGER NOT NULL DEFAULT 1,
  -- User-owned fields (sync never overwrites these). APP02-F002 per-meeting override, APP02-F004 link override,
  -- APP07-F017.2 delegation instructions, APP07-F052 invite notice.
  bot_mode TEXT NOT NULL DEFAULT 'default' CHECK (bot_mode IN ('default','send','skip')),
  link_override TEXT,
  delegation_instructions TEXT,
  notice_added_at INTEGER,
  synced_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, provider, external_id)
);
CREATE INDEX idx_calendar_events_user_time ON calendar_events(user_id, starts_at);

-- ───────────── Meeting bots (APP07-F017.2 Bot Center, APP02-F002..F012) ─────────────
CREATE TABLE bot_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- APP02-F012: one bot per meeting per account. Calendar event id, or the normalised meeting link.
  meeting_key TEXT NOT NULL,
  calendar_event_id TEXT,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  meeting_url TEXT NOT NULL,
  platform TEXT NOT NULL,
  passcode TEXT,
  bot_name TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('manual','paste','auto','booking')),
  state TEXT NOT NULL DEFAULT 'scheduled',
  consent_state TEXT NOT NULL CHECK (consent_state IN ('confirmed','needs_confirmation','standing')),
  consent_record_id TEXT,
  instructions TEXT,
  join_at INTEGER NOT NULL,
  expected_end_at INTEGER NOT NULL,
  expected_minutes INTEGER NOT NULL,
  vendor TEXT,
  vendor_bot_id TEXT,
  dispatched_at INTEGER,
  leave_config_json TEXT,
  -- APP02-F009 credit hold made through authorize() (ticket id, wallet, unit) — no secrets.
  reservation_id TEXT,
  reserved_minutes INTEGER,
  hold_json TEXT,
  pending_charge_id TEXT,
  joined_at INTEGER,
  recording_started_at INTEGER,
  ended_at INTEGER,
  recorded_ms INTEGER,
  vendor_code TEXT,
  vendor_sub_code TEXT,
  exit_reason TEXT,
  failure_cause TEXT,
  audio_asset_id TEXT,
  briefing_note_id TEXT,
  briefing_status TEXT,
  last_polled_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX uq_bot_one_per_meeting ON bot_sessions(user_id, meeting_key) WHERE state NOT IN ('completed','failed','cancelled');
CREATE UNIQUE INDEX uq_bot_vendor_id ON bot_sessions(vendor, vendor_bot_id) WHERE vendor_bot_id IS NOT NULL;
CREATE INDEX idx_bot_sessions_user ON bot_sessions(user_id, state, join_at);

-- Vendor status history (codes only — privacy-safe).
CREATE TABLE bot_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bot_id TEXT NOT NULL REFERENCES bot_sessions(id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  source TEXT NOT NULL,
  code TEXT NOT NULL,
  sub_code TEXT
);
CREATE INDEX idx_bot_events_bot ON bot_events(bot_id, at);

-- Webhook replay protection (message ids seen).
CREATE TABLE webhook_receipts (
  vendor TEXT NOT NULL,
  message_id TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  PRIMARY KEY (vendor, message_id)
);

-- ───────────── Booking scheduler (APP10-F003) ─────────────
CREATE TABLE booking_pages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  title TEXT NOT NULL,
  description TEXT,
  host_display_name TEXT NOT NULL,
  timezone TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  working_hours_json TEXT NOT NULL,
  min_notice_minutes INTEGER NOT NULL DEFAULT 240,
  buffer_before_minutes INTEGER NOT NULL DEFAULT 0,
  buffer_after_minutes INTEGER NOT NULL DEFAULT 0,
  daily_limit INTEGER,
  horizon_days INTEGER NOT NULL DEFAULT 30,
  slot_step_minutes INTEGER NOT NULL DEFAULT 30,
  video_mode TEXT NOT NULL DEFAULT 'personal' CHECK (video_mode IN ('personal','zoom','google_meet','teams','none')),
  personal_link TEXT,
  recording_notice INTEGER NOT NULL DEFAULT 0,
  mark_for_bot INTEGER NOT NULL DEFAULT 0,
  add_to_calendar INTEGER NOT NULL DEFAULT 0,
  reminder_minutes_json TEXT NOT NULL DEFAULT '[1440,60]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE booking_types (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES booking_pages(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL,
  requires_approval INTEGER NOT NULL DEFAULT 0,
  questions_json TEXT NOT NULL DEFAULT '[]',
  -- Payment step hook: flag booking_payments is OFF until the provider is chosen (OQ-55).
  price_json TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (page_id, slug)
);

CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES booking_pages(id) ON DELETE CASCADE,
  type_id TEXT NOT NULL REFERENCES booking_types(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending_approval','confirmed','declined','cancelled')),
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  invitee_timezone TEXT NOT NULL,
  invitee_name TEXT NOT NULL,
  invitee_email TEXT NOT NULL COLLATE NOCASE,
  answers_json TEXT NOT NULL DEFAULT '{}',
  manage_token_hash TEXT NOT NULL UNIQUE,
  video_url TEXT,
  video_provider TEXT,
  external_event_id TEXT,
  external_provider TEXT,
  recording_notice INTEGER NOT NULL DEFAULT 0,
  mark_for_bot INTEGER NOT NULL DEFAULT 0,
  bot_session_id TEXT,
  reschedule_count INTEGER NOT NULL DEFAULT 0,
  cancelled_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_bookings_owner_time ON bookings(owner_id, starts_at);
CREATE INDEX idx_bookings_page_time ON bookings(page_id, starts_at);

-- ───────────── C-11 document export destinations (Notion, Google Docs) ─────────────
CREATE TABLE integration_exports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT REFERENCES meetings(id) ON DELETE CASCADE,
  destination TEXT NOT NULL CHECK (destination IN ('notion','google_docs')),
  status TEXT NOT NULL CHECK (status IN ('completed','failed')),
  external_id TEXT,
  external_url TEXT,
  error_code TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_integration_exports_meeting ON integration_exports(meeting_id);
