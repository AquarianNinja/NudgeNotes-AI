import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { conflict, notFound } from '@/server/lib/http';
import { publish } from '@/server/lib/events';

/** Canonical meeting record (CS-02). Source values follow APP02-F020 (+ 'browser', flagged GR-01). */
export type MeetingSource = 'browser' | 'desktop' | 'phone' | 'bot' | 'watch' | 'imported' | 'migrated';

export interface MeetingRow {
  id: string;
  owner_id: string;
  title: string;
  title_source: 'user' | 'calendar' | 'ai' | 'fallback';
  language: string;
  source: MeetingSource;
  source_detail: string | null;
  processing_mode: 'on_device' | 'cloud';
  local_only: number;
  lifecycle_state: string;
  status: string;
  started_at: number | null;
  ended_at: number | null;
  duration_ms: number;
  calendar_event_id: string | null;
  series_key: string | null;
  template_id: string | null;
  template_version_id: string | null;
  transcription_engine: string | null;
  primary_transcript_version_id: string | null;
  published_notes_version_id: string | null;
  tags_json: string;
  project: string | null;
  client: string | null;
  discarded_at: number | null;
  purge_after: number | null;
  legal_hold: number;
  row_version: number;
  created_at: number;
  updated_at: number;
}

/** Date/time fallback title (APP07-F045 priority: user > calendar > AI > date/time). */
export function fallbackTitle(at: number, tz?: string) {
  const d = new Date(at);
  const fmt = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: tz,
  });
  return `Meeting · ${fmt.format(d)}`;
}

export function createMeeting(input: {
  ownerId: string;
  source: MeetingSource;
  title?: string;
  titleSource?: MeetingRow['title_source'];
  sourceDetail?: string;
  processingMode?: 'on_device' | 'cloud';
  calendarEventId?: string | null;
  templateId?: string | null;
  templateVersionId?: string | null;
  startedAt?: number;
  status?: string;
  language?: string;
}): MeetingRow {
  const id = newId();
  const now = Date.now();
  const startedAt = input.startedAt ?? now;
  const title = input.title?.trim() || fallbackTitle(startedAt);
  const titleSource = input.title?.trim() ? (input.titleSource ?? 'user') : 'fallback';
  db().run(
    `INSERT INTO meetings (id, owner_id, title, title_source, language, source, source_detail, processing_mode, status, started_at,
                           calendar_event_id, template_id, template_version_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.ownerId,
      title,
      titleSource,
      input.language ?? 'en',
      input.source,
      input.sourceDetail ?? null,
      input.processingMode ?? 'on_device',
      input.status ?? 'draft',
      startedAt,
      input.calendarEventId ?? null,
      input.templateId ?? null,
      input.templateVersionId ?? null,
      now,
      now,
    ],
  );
  return getMeeting(id)!;
}

export function getMeeting(id: string) {
  return db().get<MeetingRow>('SELECT * FROM meetings WHERE id = ?', [id]);
}

/** Owner-scoped fetch; non-owners must go through the CS-15 access policy instead. */
export function getOwnedMeeting(id: string, ownerId: string, opts: { includeDiscarded?: boolean } = {}) {
  const m = getMeeting(id);
  if (!m || m.owner_id !== ownerId) throw notFound('Meeting not found');
  if (!opts.includeDiscarded && m.lifecycle_state !== 'active') throw notFound('Meeting not found');
  return m;
}

export interface MeetingFilters {
  q?: string;
  source?: MeetingSource[];
  from?: number;
  to?: number;
  lifecycle?: string;
  limit?: number;
  offset?: number;
}

export function listMeetings(ownerId: string, f: MeetingFilters = {}) {
  const where = ['owner_id = ?', 'lifecycle_state = ?'];
  const params: (string | number)[] = [ownerId, f.lifecycle ?? 'active'];
  if (f.source?.length) {
    where.push(`source IN (${f.source.map(() => '?').join(',')})`);
    params.push(...f.source);
  }
  if (f.from) {
    where.push('COALESCE(started_at, created_at) >= ?');
    params.push(f.from);
  }
  if (f.to) {
    where.push('COALESCE(started_at, created_at) <= ?');
    params.push(f.to);
  }
  if (f.q) {
    where.push('title LIKE ?');
    params.push(`%${f.q}%`);
  }
  params.push(f.limit ?? 100, f.offset ?? 0);
  return db().all<MeetingRow>(
    `SELECT * FROM meetings WHERE ${where.join(' AND ')} ORDER BY COALESCE(started_at, created_at) DESC LIMIT ? OFFSET ?`,
    params,
  );
}

type Patch = Partial<
  Pick<
    MeetingRow,
    | 'title'
    | 'title_source'
    | 'status'
    | 'ended_at'
    | 'duration_ms'
    | 'processing_mode'
    | 'transcription_engine'
    | 'primary_transcript_version_id'
    | 'published_notes_version_id'
    | 'template_id'
    | 'template_version_id'
    | 'calendar_event_id'
    | 'tags_json'
    | 'project'
    | 'client'
    | 'lifecycle_state'
    | 'discarded_at'
    | 'purge_after'
    | 'language'
    | 'series_key'
  >
>;

/** Update with optimistic concurrency when expectedRowVersion is given (no silent overwrites). */
export function updateMeeting(id: string, patch: Patch, expectedRowVersion?: number) {
  const keys = Object.keys(patch) as (keyof Patch)[];
  if (!keys.length) return getMeeting(id)!;
  const sets = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => (patch[k] ?? null) as string | number | null);
  const params: (string | number | null)[] = [...values, Date.now(), id];
  let sql = `UPDATE meetings SET ${sets}, updated_at = ?, row_version = row_version + 1 WHERE id = ?`;
  if (expectedRowVersion !== undefined) {
    sql += ' AND row_version = ?';
    params.push(expectedRowVersion);
  }
  const res = db().run(sql, params);
  if (expectedRowVersion !== undefined && Number(res.changes) === 0) {
    throw conflict('This meeting changed elsewhere. Reload to see the latest.');
  }
  const m = getMeeting(id)!;
  publish(m.owner_id, 'meeting.updated', { meetingId: id, fields: keys });
  return m;
}

export function parseTags(m: Pick<MeetingRow, 'tags_json'>): string[] {
  try {
    return JSON.parse(m.tags_json) as string[];
  } catch {
    return [];
  }
}
