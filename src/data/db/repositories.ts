import type { SQLiteDatabase } from 'expo-sqlite';
import type { ConsentRecord, Engine, Meeting, Segment, TranscriptVersion } from '@/data/types';
import type { FlowSnapshot, FlowStore } from '@/data/flows/machine';
import type { OutboxItem, OutboxStore } from '@/data/outbox/outbox';

export function meetingsRepository(db: SQLiteDatabase) {
  return {
    async list(): Promise<Meeting[]> {
      const meetingRows = await db.getAllAsync<{
        id: string;
        title: string;
        recorded_at: string;
        duration_ms: number;
        state: string;
      }>('SELECT id, title, recorded_at, duration_ms, state FROM meetings ORDER BY recorded_at DESC');
      const meetings: Meeting[] = [];
      for (const row of meetingRows) {
        const transcript = await latestTranscript(db, row.id);
        meetings.push({
          id: row.id,
          title: row.title,
          recordedAt: row.recorded_at,
          durationMs: row.duration_ms,
          state: row.state as Meeting['state'],
          transcript,
        });
      }
      return meetings;
    },
    async get(id: string): Promise<Meeting | null> {
      const all = await meetingsRepository(db).list();
      return all.find((meeting) => meeting.id === id) ?? null;
    },
    async insert(meeting: Meeting): Promise<void> {
      await db.runAsync(
        'INSERT OR REPLACE INTO meetings (id, title, recorded_at, duration_ms, state, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [meeting.id, meeting.title, meeting.recordedAt, meeting.durationMs, meeting.state ?? 'processing', new Date().toISOString()],
      );
    },
    async setState(id: string, state: string): Promise<void> {
      await db.runAsync('UPDATE meetings SET state = ?, updated_at = ? WHERE id = ?', [state, new Date().toISOString(), id]);
    },
    async remove(id: string): Promise<void> {
      const transcripts = await db.getAllAsync<{ id: string }>(
        'SELECT id FROM transcript_versions WHERE meeting_id = ?',
        [id],
      );
      for (const transcript of transcripts) {
        await db.runAsync('DELETE FROM segments WHERE transcript_id = ?', [transcript.id]);
        await db.runAsync('DELETE FROM speakers WHERE transcript_id = ?', [transcript.id]);
      }
      await db.runAsync('DELETE FROM transcript_versions WHERE meeting_id = ?', [id]);
      await db.runAsync('DELETE FROM recordings WHERE meeting_id = ?', [id]);
      await db.runAsync('DELETE FROM meetings WHERE id = ?', [id]);
    },
  };
}

export async function latestTranscript(db: SQLiteDatabase, meetingId: string): Promise<TranscriptVersion | null> {
  const version = await db.getFirstAsync<{
    id: string;
    engine_id: string;
    engine_model_id: string;
    speaker_attributed: number;
  }>(
    'SELECT id, engine_id, engine_model_id, speaker_attributed FROM transcript_versions WHERE meeting_id = ? ORDER BY created_at DESC LIMIT 1',
    [meetingId],
  );
  if (!version) return null;
  const speakerRows = await db.getAllAsync<{ id: string; label: string }>(
    'SELECT id, label FROM speakers WHERE transcript_id = ?',
    [version.id],
  );
  const segmentRows = await db.getAllAsync<{
    id: string;
    speaker_id: string;
    text: string;
    start_ms: number;
    end_ms: number;
  }>('SELECT id, speaker_id, text, start_ms, end_ms FROM segments WHERE transcript_id = ? ORDER BY sort', [
    version.id,
  ]);
  const segments: Segment[] = segmentRows.map((row) => ({
    id: row.id,
    speakerId: row.speaker_id,
    text: row.text,
    startMs: row.start_ms,
    endMs: row.end_ms,
  }));
  return {
    id: version.id,
    engineId: version.engine_id,
    engineModelId: version.engine_model_id,
    speakerAttributed: version.speaker_attributed === 1,
    speakers: speakerRows.map((row) => ({ id: row.id, label: row.label })),
    segments,
  };
}

export async function saveTranscript(db: SQLiteDatabase, meetingId: string, transcript: TranscriptVersion): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO transcript_versions (id, meeting_id, engine_id, engine_model_id, speaker_attributed, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [transcript.id, meetingId, transcript.engineId, transcript.engineModelId, transcript.speakerAttributed ? 1 : 0, new Date().toISOString()],
  );
  for (const speaker of transcript.speakers ?? []) {
    await db.runAsync('INSERT OR REPLACE INTO speakers (id, transcript_id, label) VALUES (?, ?, ?)', [
      speaker.id,
      transcript.id,
      speaker.label,
    ]);
  }
  for (const [index, segment] of transcript.segments.entries()) {
    await db.runAsync(
      'INSERT OR REPLACE INTO segments (id, transcript_id, speaker_id, text, start_ms, end_ms, sort) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [segment.id, transcript.id, segment.speakerId, segment.text, segment.startMs, segment.endMs, index],
    );
  }
}

export async function insertRecording(
  db: SQLiteDatabase,
  recording: { id: string; meetingId: string; fileUri: string; format: string; bytes: number; sha256?: string },
): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO recordings (id, meeting_id, file_uri, format, bytes, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [recording.id, recording.meetingId, recording.fileUri, recording.format, recording.bytes, recording.sha256 ?? null, new Date().toISOString()],
  );
}

export function enginesRepository(db: SQLiteDatabase) {
  return {
    async list(): Promise<Engine[]> {
      const rows = await db.getAllAsync<Record<string, string | number>>(
        'SELECT id, name, provider, lane, languages, price_label, price_date, band, band_reason, evidence_chip, size_label FROM engines ORDER BY sort',
      );
      return rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        provider: String(row.provider),
        lane: String(row.lane) as Engine['lane'],
        languages: String(row.languages),
        priceLabel: String(row.price_label),
        priceDate: row.price_date === null || row.price_date === undefined ? undefined : String(row.price_date),
        band: String(row.band) as Engine['band'],
        bandReason: row.band_reason === null || row.band_reason === undefined ? undefined : String(row.band_reason),
        evidenceChip: String(row.evidence_chip),
        sizeLabel: row.size_label === null || row.size_label === undefined ? undefined : String(row.size_label),
      }));
    },
    async seed(engines: Engine[]): Promise<void> {
      const existing = await db.getFirstAsync('SELECT id FROM engines LIMIT 1');
      if (existing) return;
      for (const [index, engine] of engines.entries()) {
        await db.runAsync(
          'INSERT INTO engines (id, name, provider, lane, languages, price_label, price_date, band, band_reason, evidence_chip, size_label, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [engine.id, engine.name, engine.provider, engine.lane, engine.languages, engine.priceLabel, engine.priceDate ?? null, engine.band, engine.bandReason ?? null, engine.evidenceChip, engine.sizeLabel ?? null, index],
        );
      }
    },
  };
}

export function consentsRepository(db: SQLiteDatabase) {
  return {
    async list(): Promise<ConsentRecord[]> {
      const rows = await db.getAllAsync<{
        meeting_id: string;
        vendor: string;
        created_at: string;
        purpose: string;
        retention_note: string;
      }>('SELECT meeting_id, vendor, created_at, purpose, retention_note FROM consents WHERE granted = 1 ORDER BY created_at DESC');
      return rows.map((row) => ({
        meetingId: row.meeting_id,
        vendor: row.vendor,
        grantedAt: row.created_at,
        purpose: row.purpose,
        retentionNote: row.retention_note,
      }));
    },
    async grant(record: ConsentRecord): Promise<void> {
      await db.runAsync(
        'INSERT OR REPLACE INTO consents (id, meeting_id, vendor, kind, granted, purpose, retention_note, created_at) VALUES (?, ?, ?, ?, 1, ?, ?, ?)',
        [`${record.meetingId}:${record.vendor}`, record.meetingId, record.vendor, 'cloud-send', record.purpose, record.retentionNote, record.grantedAt],
      );
    },
    async revokeForMeeting(meetingId: string): Promise<void> {
      await db.runAsync('DELETE FROM consents WHERE meeting_id = ?', [meetingId]);
    },
    async hasConsent(meetingId: string, vendor: string): Promise<boolean> {
      return hasConsentRow(db, meetingId, vendor);
    },
  };
}

async function hasConsentRow(db: SQLiteDatabase, meetingId: string, vendor: string): Promise<boolean> {
  const row = await db.getFirstAsync(
    'SELECT id FROM consents WHERE meeting_id = ? AND vendor = ? AND granted = 1',
    [meetingId, vendor],
  );
  return Boolean(row);
}
export { hasConsentRow };

export function settingsRepository(db: SQLiteDatabase) {
  return {
    async get(key: string): Promise<string | null> {
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      return row?.value ?? null;
    },
    async set(key: string, value: string): Promise<void> {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value],
      );
    },
    async remove(key: string): Promise<void> {
      await db.runAsync('DELETE FROM settings WHERE key = ?', [key]);
    },
  };
}

export function flowsRepository<S extends string>(db: SQLiteDatabase, kind: string): FlowStore<S> {
  return {
    async load(id: string): Promise<FlowSnapshot<S> | null> {
      const row = await db.getFirstAsync<{ kind: string; meeting_id: string | null; state: string; updated_at: string }>(
        'SELECT kind, meeting_id, state, updated_at FROM flows WHERE id = ?',
        [id],
      );
      if (!row) return null;
      return {
        id,
        kind: row.kind,
        meetingId: row.meeting_id ?? undefined,
        state: row.state as S,
        updatedAt: row.updated_at,
      };
    },
    async save(snapshot: FlowSnapshot<S>): Promise<void> {
      await db.runAsync(
        'INSERT INTO flows (id, kind, meeting_id, state, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, meeting_id = excluded.meeting_id, state = excluded.state, updated_at = excluded.updated_at',
        [snapshot.id, snapshot.kind, snapshot.meetingId ?? null, snapshot.state, snapshot.updatedAt],
      );
    },
    async list(): Promise<FlowSnapshot<S>[]> {
      const rows = await db.getAllAsync<{ id: string; kind: string; meeting_id: string | null; state: string; updated_at: string }>(
        'SELECT id, kind, meeting_id, state, updated_at FROM flows WHERE kind = ?',
        [kind],
      );
      return rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        meetingId: row.meeting_id ?? undefined,
        state: row.state as S,
        updatedAt: row.updated_at,
      }));
    },
    async remove(id: string): Promise<void> {
      await db.runAsync('DELETE FROM flows WHERE id = ?', [id]);
    },
  };
}

export function outboxRepository(db: SQLiteDatabase): OutboxStore {
  return {
    async enqueue(item: OutboxItem): Promise<OutboxItem> {
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM outbox WHERE idempotency_key = ?',
        [item.idempotencyKey],
      );
      if (existing) {
        const row = await db.getFirstAsync<OutboxRow>('SELECT * FROM outbox WHERE id = ?', [existing.id]);
        return rowToItem(row as OutboxRow);
      }
      await db.runAsync(
        'INSERT INTO outbox (id, idempotency_key, kind, payload, status, attempts, next_attempt_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [item.id, item.idempotencyKey, item.kind, JSON.stringify(item.payload), item.status, item.attempts, item.nextAttemptAt ?? null, item.createdAt],
      );
      return item;
    },
    async due(now: string): Promise<OutboxItem[]> {
      const rows = await db.getAllAsync<OutboxRow>(
        "SELECT * FROM outbox WHERE status = 'pending' AND (next_attempt_at IS NULL OR next_attempt_at <= ?) ORDER BY created_at",
        [now],
      );
      return rows.map(rowToItem);
    },
    async markSent(id: string, now: string): Promise<void> {
      await db.runAsync("UPDATE outbox SET status = 'sent', next_attempt_at = NULL, updated_at = ? WHERE id = ?", [now, id]);
    },
    async markFailed(id: string, errorClass: string, now: string, nextAttemptAt?: string): Promise<void> {
      await db.runAsync(
        'UPDATE outbox SET attempts = attempts + 1, last_error_class = ?, next_attempt_at = ?, status = ?, updated_at = ? WHERE id = ?',
        [errorClass, nextAttemptAt ?? null, nextAttemptAt ? 'pending' : 'failed', now, id],
      );
    },
  };
}

type OutboxRow = {
  id: string;
  idempotency_key: string;
  kind: string;
  payload: string;
  status: OutboxItem['status'];
  attempts: number;
  last_error_class: string | null;
  next_attempt_at: string | null;
  created_at: string;
  updated_at: string | null;
};

function rowToItem(row: OutboxRow): OutboxItem {
  return {
    id: row.id,
    idempotencyKey: row.idempotency_key,
    kind: row.kind,
    payload: JSON.parse(row.payload) as unknown,
    status: row.status,
    attempts: row.attempts,
    lastErrorClass: (row.last_error_class ?? undefined) as OutboxItem['lastErrorClass'],
    nextAttemptAt: row.next_attempt_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? undefined,
  };
}
