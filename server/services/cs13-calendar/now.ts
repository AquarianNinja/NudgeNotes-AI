import 'server-only';
import { db } from '@/server/db';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { zonedParts, zonedToEpoch } from '@/server/services/cs13-booking/tz';
import { toLite, type CalendarEventRow } from './events';

/**
 * INTERFACE (owned by CS-13): calendar lookups used by capture, sharing and Home.
 * APP07-F017.1: pick from meetings starting within 5 minutes or in progress.
 */
export interface CalendarEventLite {
  id: string;
  title: string;
  startsAt: number;
  endsAt: number;
  attendees: { email: string; name?: string | null }[];
  meetingUrl?: string | null;
  isOrganizer: boolean;
  provider: 'google' | 'microsoft';
}

/** APP07-F017.1 window: starting within 5 minutes. */
export const STARTING_SOON_MS = 5 * 60_000;

function rows(sql: string, params: (string | number)[]) {
  return db().all<CalendarEventRow>(sql, params);
}

const lite = (row: CalendarEventRow): CalendarEventLite => toLite(row);

/** Events starting within 5 minutes or in progress (declined and cancelled excluded). */
export function eventsStartingSoon(userId: string, now = Date.now()): CalendarEventLite[] {
  return rows(
    `SELECT * FROM calendar_events
      WHERE user_id = ? AND status != 'cancelled' AND self_response != 'declined' AND all_day = 0
        AND ((starts_at >= ? AND starts_at <= ?) OR (starts_at <= ? AND ends_at > ?))
      ORDER BY starts_at, id`,
    [userId, now, now + STARTING_SOON_MS, now, now],
  ).map(lite);
}

/** Upcoming list window: today (in the user's time zone) + the following days (APP07-F017.2: today + 4 days). */
export function upcomingWindow(userId: string, days = 5, now = Date.now()) {
  const tz = getSettings(userId).timezone || 'UTC';
  let start: number;
  try {
    const p = zonedParts(now, tz);
    start = zonedToEpoch(p.y, p.m, p.d, 0, 0, tz);
  } catch {
    start = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
  }
  return { from: start, to: start + days * 24 * 3600_000, timezone: tz };
}

export function upcomingEvents(userId: string, days = 5): CalendarEventLite[] {
  const { from, to } = upcomingWindow(userId, days);
  return rows(
    `SELECT * FROM calendar_events
      WHERE user_id = ? AND status != 'cancelled' AND self_response != 'declined' AND all_day = 0 AND ends_at > ? AND starts_at < ?
      ORDER BY starts_at, id`,
    [userId, Math.max(from, Date.now() - 12 * 3600_000), to],
  )
    .filter((r) => r.ends_at > Date.now())
    .map(lite);
}

export function eventForMeeting(meetingId: string): CalendarEventLite | null {
  const row = db().get<CalendarEventRow>(
    'SELECT e.* FROM meetings m JOIN calendar_events e ON e.id = m.calendar_event_id AND e.user_id = m.owner_id WHERE m.id = ?',
    [meetingId],
  );
  return row ? lite(row) : null;
}
