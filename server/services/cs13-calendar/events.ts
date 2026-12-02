import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { detectMeetingLink, type DetectionResult } from './links';
import type { CalendarEventLite } from './now';

/** Synced calendar events (APP07-F017). Invite text is stored locally for link detection only. */
export interface Attendee {
  email: string;
  name?: string | null;
  response?: string | null;
  organizer?: boolean;
  self?: boolean;
}

export type SelfResponse = 'accepted' | 'declined' | 'tentative' | 'needs_action' | 'none';

export interface NormalizedEvent {
  externalId: string;
  seriesId: string | null;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: number;
  endsAt: number;
  allDay: boolean;
  status: 'confirmed' | 'tentative' | 'cancelled';
  selfResponse: SelfResponse;
  isOrganizer: boolean;
  organizerEmail: string | null;
  attendees: Attendee[];
  conference: { uri: string; passcode?: string | null }[];
  busy: boolean;
}

export interface CalendarEventRow {
  id: string;
  user_id: string;
  connection_id: string;
  provider: 'google' | 'microsoft';
  external_id: string;
  series_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: number;
  ends_at: number;
  all_day: number;
  status: string;
  self_response: SelfResponse;
  is_organizer: number;
  organizer_email: string | null;
  attendees_json: string;
  conference_json: string | null;
  busy: number;
  bot_mode: 'default' | 'send' | 'skip';
  link_override: string | null;
  delegation_instructions: string | null;
  notice_added_at: number | null;
  synced_at: number;
  created_at: number;
  updated_at: number;
}

export function attendeesOf(row: Pick<CalendarEventRow, 'attendees_json'>): Attendee[] {
  try {
    return JSON.parse(row.attendees_json) as Attendee[];
  } catch {
    return [];
  }
}

export function conferenceOf(row: Pick<CalendarEventRow, 'conference_json'>): { uri: string; passcode?: string | null }[] {
  if (!row.conference_json) return [];
  try {
    return JSON.parse(row.conference_json);
  } catch {
    return [];
  }
}

/** APP02-F004 detection for a stored event (user override wins). */
export function eventLink(row: CalendarEventRow): DetectionResult {
  return detectMeetingLink({ overrideUrl: row.link_override, location: row.location, description: row.description, conference: conferenceOf(row) });
}

export function toLite(row: CalendarEventRow): CalendarEventLite {
  return {
    id: row.id,
    title: row.title || 'Untitled event',
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    attendees: attendeesOf(row).map((a) => ({ email: a.email, name: a.name ?? null })),
    meetingUrl: eventLink(row).chosen?.url ?? null,
    isOrganizer: row.is_organizer === 1,
    provider: row.provider,
  };
}

export function getEvent(userId: string, id: string) {
  return db().get<CalendarEventRow>('SELECT * FROM calendar_events WHERE id = ? AND user_id = ?', [id, userId]);
}

export function getEventById(id: string) {
  return db().get<CalendarEventRow>('SELECT * FROM calendar_events WHERE id = ?', [id]);
}

export function listEventsBetween(userId: string, from: number, to: number, opts: { includeCancelled?: boolean; includeAllDay?: boolean } = {}) {
  const where = ['user_id = ?', 'ends_at > ?', 'starts_at < ?'];
  if (!opts.includeCancelled) where.push("status != 'cancelled'");
  if (!opts.includeAllDay) where.push('all_day = 0');
  return db().all<CalendarEventRow>(`SELECT * FROM calendar_events WHERE ${where.join(' AND ')} ORDER BY starts_at, id`, [userId, from, to]);
}

/** Upsert a provider event. User-owned columns (bot_mode, link_override, instructions, notice) are never overwritten. */
export function upsertEvent(conn: { id: string; user_id: string; provider: 'google' | 'microsoft' }, ev: NormalizedEvent, stamp: number) {
  const now = Date.now();
  db().run(
    `INSERT INTO calendar_events (id, user_id, connection_id, provider, external_id, series_id, title, description, location, starts_at, ends_at, all_day,
                                  status, self_response, is_organizer, organizer_email, attendees_json, conference_json, busy, synced_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, provider, external_id) DO UPDATE SET
       connection_id = excluded.connection_id, series_id = excluded.series_id, title = excluded.title, description = excluded.description,
       location = excluded.location, starts_at = excluded.starts_at, ends_at = excluded.ends_at, all_day = excluded.all_day, status = excluded.status,
       self_response = excluded.self_response, is_organizer = excluded.is_organizer, organizer_email = excluded.organizer_email,
       attendees_json = excluded.attendees_json, conference_json = excluded.conference_json, busy = excluded.busy,
       synced_at = excluded.synced_at, updated_at = excluded.updated_at`,
    [
      newId(),
      conn.user_id,
      conn.id,
      conn.provider,
      ev.externalId,
      ev.seriesId,
      ev.title.slice(0, 500),
      ev.description ? ev.description.slice(0, 20_000) : null,
      ev.location ? ev.location.slice(0, 2000) : null,
      ev.startsAt,
      ev.endsAt,
      ev.allDay ? 1 : 0,
      ev.status,
      ev.selfResponse,
      ev.isOrganizer ? 1 : 0,
      ev.organizerEmail,
      JSON.stringify(ev.attendees.slice(0, 300)),
      ev.conference.length ? JSON.stringify(ev.conference) : null,
      ev.busy ? 1 : 0,
      stamp,
      now,
      now,
    ],
  );
}

/** Incremental sync delivers cancellations as bare ids (Google "status: cancelled"). */
export function markCancelled(conn: { user_id: string; provider: string }, externalId: string, stamp: number) {
  db().run("UPDATE calendar_events SET status = 'cancelled', synced_at = ?, updated_at = ? WHERE user_id = ? AND provider = ? AND external_id = ?", [
    stamp,
    Date.now(),
    conn.user_id,
    conn.provider,
    externalId,
  ]);
}

/** After a full window sync, events in the window that the provider no longer returns are gone. */
export function pruneUnseen(connectionId: string, from: number, to: number, stamp: number) {
  db().run('DELETE FROM calendar_events WHERE connection_id = ? AND synced_at < ? AND starts_at >= ? AND starts_at < ?', [connectionId, stamp, from, to]);
}

/** APP02-F002 "only internal": every attendee shares the owner's email domain. */
export function isInternal(row: CalendarEventRow, ownerDomain: string): boolean {
  const attendees = attendeesOf(row);
  if (!ownerDomain) return false;
  return attendees.every((a) => (a.email.split('@')[1] ?? '').toLowerCase() === ownerDomain.toLowerCase());
}

export function updateEventPrefs(
  userId: string,
  id: string,
  patch: Partial<Pick<CalendarEventRow, 'bot_mode' | 'link_override' | 'delegation_instructions' | 'notice_added_at'>>,
) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (!keys.length) return getEvent(userId, id);
  db().run(`UPDATE calendar_events SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ? AND user_id = ?`, [
    ...keys.map((k) => (patch[k] ?? null) as string | number | null),
    Date.now(),
    id,
    userId,
  ]);
  return getEvent(userId, id);
}
