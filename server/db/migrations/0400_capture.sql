-- CS-04 Capture & Recording Sessions + CS-05 recording uploads.
-- Core tables are used as-is: recording_sessions, channels, recording_gaps, upload_sessions,
-- upload_chunks, anchors, media_assets. These tables only add capture-specific metadata.

-- Per-session capture metadata (X-12: one RecordingSession model; host session or joined mic channel).
CREATE TABLE capture_session_meta (
  session_id TEXT PRIMARY KEY REFERENCES recording_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('host','channel')),
  host_session_id TEXT,
  -- APP01-F055.1: a retried start with the same request id never creates a second session.
  client_request_id TEXT UNIQUE,
  -- 1 when this session created its meeting (an empty draft is removed if the start is cancelled).
  created_meeting INTEGER NOT NULL DEFAULT 0,
  -- Meeting-timeline sample index (16 kHz) where this session's audio starts (APP07-F023 resume).
  base_sample INTEGER NOT NULL DEFAULT 0,
  join_code_expires_at INTEGER,
  calendar_ends_at INTEGER,
  -- Live timeline anchor for multi-device alignment (risk R-05): meeting position tl_t_ms at server time tl_server_ms.
  tl_t_ms INTEGER,
  tl_server_ms INTEGER,
  tl_running INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_capture_meta_host ON capture_session_meta(host_session_id);

-- One upload per (session, channel), linking upload_sessions to the capture model (APP01-F007.3).
CREATE TABLE capture_uploads (
  upload_id TEXT PRIMARY KEY REFERENCES upload_sessions(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES recording_sessions(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  sample_rate INTEGER NOT NULL DEFAULT 16000,
  -- Declared by the recording device when it stops (or by "save uploaded audio" recovery).
  expected_chunks INTEGER,
  expected_samples INTEGER,
  declared_at INTEGER,
  -- 1 when the owner chose "save what was uploaded" for a device that never came back (APP01-F007.4).
  accept_partial INTEGER NOT NULL DEFAULT 0,
  assembled_asset_id TEXT,
  verified_at INTEGER,
  -- Segment-level discard for a resumed segment (APP01-F060.1 with APP07-F023).
  discarded_at INTEGER,
  files_purged_at INTEGER,
  UNIQUE (session_id, channel_id)
);
CREATE INDEX idx_capture_uploads_meeting ON capture_uploads(meeting_id);

-- Timeline + level metadata per uploaded chunk (seq/bytes/sha256 live in upload_chunks).
CREATE TABLE capture_chunks (
  upload_id TEXT NOT NULL REFERENCES upload_sessions(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  start_sample INTEGER NOT NULL,
  samples INTEGER NOT NULL,
  peak INTEGER NOT NULL DEFAULT 0,
  rms REAL NOT NULL DEFAULT 0,
  zero_ratio REAL NOT NULL DEFAULT 0,
  rel_path TEXT NOT NULL,
  PRIMARY KEY (upload_id, seq)
);

-- Idempotency for offline-queued client operations (bookmarks, thoughts, photo moments).
CREATE TABLE capture_client_ops (
  user_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  result_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, client_id)
);

CREATE INDEX idx_rec_sessions_owner_state ON recording_sessions(owner_id, state);
