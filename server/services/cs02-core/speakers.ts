import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';

/**
 * Core speaker records (stable IDs — APP01-F017.2). Transcription creates speakers through
 * ensureSpeaker(); CS-08 (cs08-speakers) owns renaming, merging, naming sources and recognition.
 * Unresolved speakers are always "Speaker N" (APP07-F004: never guess).
 */
export interface SpeakerRow {
  id: string;
  meeting_id: string;
  auto_label: string;
  display_label: string;
  label_source: string;
  label_visibility: 'shared' | 'owner_only';
  color_index: number;
  channel_id: string | null;
  merged_into: string | null;
  created_at: number;
  updated_at: number;
}

export function listSpeakers(meetingId: string, opts: { includeMerged?: boolean } = {}) {
  return db().all<SpeakerRow>(
    `SELECT * FROM speakers WHERE meeting_id = ? ${opts.includeMerged ? '' : 'AND merged_into IS NULL'} ORDER BY created_at`,
    [meetingId],
  );
}

/**
 * Find or create a speaker for an engine/provider label within a meeting.
 * `providerKey` is the engine's own label (e.g. "A", "speaker_0", channel id) — stored as auto_label mapping.
 */
export function ensureSpeaker(meetingId: string, providerKey: string, opts: { channelId?: string | null } = {}): SpeakerRow {
  const existing = db().get<SpeakerRow>(
    `SELECT s.* FROM speakers s JOIN speaker_keys k ON k.speaker_id = s.id WHERE k.meeting_id = ? AND k.provider_key = ?`,
    [meetingId, providerKey],
  );
  if (existing) return resolveMerged(existing);
  const count = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speakers WHERE meeting_id = ?', [meetingId])?.n ?? 0;
  const id = newId();
  const now = Date.now();
  const label = `Speaker ${count + 1}`;
  db().run(
    `INSERT INTO speakers (id, meeting_id, auto_label, display_label, label_source, color_index, channel_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'auto', ?, ?, ?, ?)`,
    [id, meetingId, label, label, count % 8, opts.channelId ?? null, now, now],
  );
  db().run('INSERT INTO speaker_keys (meeting_id, provider_key, speaker_id) VALUES (?, ?, ?)', [meetingId, providerKey, id]);
  return db().get<SpeakerRow>('SELECT * FROM speakers WHERE id = ?', [id])!;
}

function resolveMerged(s: SpeakerRow): SpeakerRow {
  let cur = s;
  for (let i = 0; i < 10 && cur.merged_into; i++) {
    const next = db().get<SpeakerRow>('SELECT * FROM speakers WHERE id = ?', [cur.merged_into]);
    if (!next) break;
    cur = next;
  }
  return cur;
}

/** Display label for an audience: owner sees owner-only (contact) labels; others see the auto label (APP07-F010). */
export function speakerLabelFor(s: SpeakerRow, audience: 'owner' | 'recipient'): string {
  if (audience === 'recipient' && s.label_visibility === 'owner_only') return s.auto_label;
  return s.display_label;
}

export function speakerMap(meetingId: string, audience: 'owner' | 'recipient') {
  const map = new Map<string, { label: string; color: number }>();
  for (const s of listSpeakers(meetingId, { includeMerged: true })) {
    const target = resolveMerged(s);
    map.set(s.id, { label: speakerLabelFor(target, audience), color: target.color_index });
  }
  return map;
}
