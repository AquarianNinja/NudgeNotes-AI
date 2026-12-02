-- CS-08 Speaker Identity Resolution + CS-09 Text Processing Pipeline (R1).
-- Conventions: TEXT ids, epoch-ms timestamps, *_json TEXT columns, 0/1 booleans.

-- ───────────── CS-08 Identity Resolution: naming claims (X-14) ─────────────
-- One row per naming source candidate for a speaker. The effective label is resolved by precedence
-- (Manual > consented recognition > meeting-window names > high-confidence clues > Speaker N) and
-- denormalised onto speakers.display_label. Unconfirmed suggestions never resolve (APP07-F004).
CREATE TABLE speaker_name_claims (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  speaker_id TEXT NOT NULL REFERENCES speakers(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('manual','summary','contact','recognition','meeting_window','clue')),
  label TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('suggested','confirmed','auto_applied','rejected','superseded')),
  visibility TEXT NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared','owner_only')),
  confidence REAL,
  basis TEXT,
  ambiguous INTEGER NOT NULL DEFAULT 0,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  contact_id TEXT,
  profile_id TEXT,
  transcript_version_id TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_name_claims_speaker ON speaker_name_claims(speaker_id, status);
CREATE INDEX idx_name_claims_meeting ON speaker_name_claims(meeting_id, source, status);
CREATE INDEX idx_name_claims_contact ON speaker_name_claims(contact_id);

-- Conversation-clue runs (APP07-F008): people mentioned (not speaking) are kept separately.
CREATE TABLE speaker_clue_runs (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  transcript_version_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed','skipped')),
  reason TEXT,
  suggestions INTEGER NOT NULL DEFAULT 0,
  rejected_outputs INTEGER NOT NULL DEFAULT 0,
  mentioned_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_clue_runs_meeting ON speaker_clue_runs(meeting_id, created_at);

-- ───────────── CS-08 Private contacts (APP07-F003.1, APP07-F010) ─────────────
-- Owner-maintained, never shared. Only the name (and optional aliases) is stored: data minimisation.
CREATE TABLE speaker_contacts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','contact_picker')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_speaker_contacts_owner ON speaker_contacts(owner_id);

-- ───────────── CS-08 Local diarization runs (APP01-F018) ─────────────
-- Records that a run happened. Within-meeting embeddings are never stored (APP07-F012 is flag-gated).
CREATE TABLE diarization_runs (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  engine TEXT NOT NULL,
  input_version_id TEXT NOT NULL,
  output_version_id TEXT,
  speakers_found INTEGER NOT NULL DEFAULT 0,
  turns INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

-- ───────────── CS-08 Cross-meeting recognition (APP07-F012) — behind flag biometric_recognition (RG-02) ─────────────
CREATE TABLE speaker_profiles (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  consent_record_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled','withdrawn')),
  current_version_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_speaker_profiles_owner ON speaker_profiles(owner_id, status);

-- Versioned, encrypted centroids built from VERIFIED examples only; rollback = point current_version_id back.
CREATE TABLE speaker_profile_versions (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES speaker_profiles(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  centroid_ciphertext TEXT NOT NULL,
  centroid_iv TEXT NOT NULL,
  centroid_tag TEXT NOT NULL,
  dims INTEGER NOT NULL,
  example_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  UNIQUE (profile_id, version_no)
);

CREATE TABLE speaker_profile_examples (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES speaker_profiles(id) ON DELETE CASCADE,
  meeting_id TEXT,
  speaker_id TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

-- ───────────── CS-09 Vocabulary (APP01-F011, F026, F027, F033) ─────────────
-- owner_id NULL = built-in category (seeded). pending_confirmation = placeholder pending product list.
CREATE TABLE vocab_categories (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  builtin_key TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  pending_confirmation INTEGER NOT NULL DEFAULT 0,
  data_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_vocab_categories_owner ON vocab_categories(owner_id);

CREATE TABLE vocab_terms (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES vocab_categories(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  term_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (category_id, term_key)
);

CREATE TABLE vocab_category_prefs (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES vocab_categories(id) ON DELETE CASCADE,
  enabled INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, category_id)
);

CREATE TABLE vocab_term_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  term_key TEXT NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0,
  last_used_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, term_key)
);

-- Personal learning from corrections (APP01-F011). Approval per setting learnedWordsApproval (OQ-08).
CREATE TABLE learned_words (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  word_key TEXT NOT NULL,
  heard_as TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
  occurrences INTEGER NOT NULL DEFAULT 1,
  source_meeting_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, word_key)
);

-- Live-mode limit indicator (APP01-F027): what did not fit, per provider call.
CREATE TABLE vocab_provider_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meeting_id TEXT,
  provider TEXT NOT NULL,
  requested_limit INTEGER NOT NULL,
  total INTEGER NOT NULL,
  used INTEGER NOT NULL,
  dropped_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_vocab_runs_user ON vocab_provider_runs(user_id, created_at);

-- ───────────── CS-09 Word replacements (APP01-F028..F031) ─────────────
CREATE TABLE replacement_rules (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('simple','regex')),
  variants_json TEXT NOT NULL,
  replacement TEXT NOT NULL,
  case_sensitive INTEGER NOT NULL DEFAULT 0,
  whole_word INTEGER NOT NULL DEFAULT 1,
  preserve_case INTEGER NOT NULL DEFAULT 0,
  priority INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1,
  stage TEXT NOT NULL DEFAULT 'before_ai' CHECK (stage IN ('before_ai','after_ai','both')),
  factual_ack INTEGER NOT NULL DEFAULT 0,
  disabled_reason TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE INDEX idx_rules_owner ON replacement_rules(owner_id, deleted_at);

-- Each replacement / clean-up application (originals preserved as earlier versions).
CREATE TABLE text_runs (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('post_transcription','replacement','cleanup','after_ai','reprocess','undo')),
  stage TEXT,
  status TEXT NOT NULL CHECK (status IN ('completed','failed','undone')),
  input_version_id TEXT NOT NULL,
  output_version_id TEXT,
  final_version_id TEXT,
  artifact_kind TEXT NOT NULL DEFAULT 'transcript',
  rule_ids_json TEXT NOT NULL DEFAULT '[]',
  changes INTEGER NOT NULL DEFAULT 0,
  skipped_json TEXT NOT NULL DEFAULT '[]',
  mode TEXT,
  error_code TEXT,
  created_by TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_text_runs_meeting ON text_runs(meeting_id, created_at);
CREATE INDEX idx_text_runs_input ON text_runs(input_version_id, kind);

-- Correction history (APP01-F031): which rule changed which segment, before → after.
CREATE TABLE text_corrections (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES text_runs(id) ON DELETE CASCADE,
  meeting_id TEXT NOT NULL,
  seg_key TEXT,
  location TEXT,
  rule_id TEXT,
  before_text TEXT NOT NULL,
  after_text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_text_corrections_run ON text_corrections(run_id);

-- Per-meeting clean-up override (APP01-F034 global default + per-meeting override).
CREATE TABLE text_meeting_prefs (
  meeting_id TEXT PRIMARY KEY REFERENCES meetings(id) ON DELETE CASCADE,
  cleanup_mode TEXT CHECK (cleanup_mode IN ('verbatim','standard','professional')),
  cleanup_tone TEXT CHECK (cleanup_tone IN ('neutral','formal','friendly','concise')),
  updated_at INTEGER NOT NULL
);
