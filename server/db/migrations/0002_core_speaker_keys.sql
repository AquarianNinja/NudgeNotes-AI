-- Mapping from engine/provider speaker labels to stable speaker ids (APP01-F017.2, APP01-F018).
CREATE TABLE speaker_keys (
  meeting_id TEXT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  provider_key TEXT NOT NULL,
  speaker_id TEXT NOT NULL REFERENCES speakers(id) ON DELETE CASCADE,
  PRIMARY KEY (meeting_id, provider_key)
);
