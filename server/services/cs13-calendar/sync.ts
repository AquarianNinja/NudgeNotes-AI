import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { ConnectionError, getConnection, hasScope, markStatus, providerFetch, type ConnectionRow } from './connections';
import { GOOGLE_SCOPES, MICROSOFT_SCOPES } from './providers';
import { markCancelled, pruneUnseen, upsertEvent, type Attendee, type NormalizedEvent, type SelfResponse } from './events';

/**
 * Calendar sync (APP07-F017). Google: events.list with singleEvents=true and incremental sync
 * tokens (410 Gone → full resync). Microsoft: /me/calendarView over the sync window (UTC).
 * Errors set the connection status that drives the APP02-F011 banner — no proactive health check.
 */
export const SYNC_PAST_MS = 24 * 3600_000;
export const SYNC_AHEAD_MS = 45 * 24 * 3600_000;

export interface SyncResult {
  ok: boolean;
  events: number;
  code: string;
}

// ───────────── Google ─────────────
interface GoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { email?: string; displayName?: string; responseStatus?: string; self?: boolean; organizer?: boolean; resource?: boolean }[];
  organizer?: { email?: string; self?: boolean };
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string; passcode?: string; password?: string; pin?: string; accessCode?: string; meetingCode?: string }[] };
  recurringEventId?: string;
  transparency?: string;
  eventType?: string;
}

const GOOGLE_RESPONSE: Record<string, SelfResponse> = { accepted: 'accepted', declined: 'declined', tentative: 'tentative', needsAction: 'needs_action' };

function parseGoogleTime(t: { dateTime?: string; date?: string } | undefined): { at: number; allDay: boolean } | null {
  if (!t) return null;
  if (t.dateTime) {
    const at = Date.parse(t.dateTime);
    return Number.isFinite(at) ? { at, allDay: false } : null;
  }
  if (t.date) {
    const at = Date.parse(`${t.date}T00:00:00Z`);
    return Number.isFinite(at) ? { at, allDay: true } : null;
  }
  return null;
}

export function fromGoogle(ev: GoogleEvent): NormalizedEvent | null {
  if (ev.eventType === 'workingLocation') return null;
  const start = parseGoogleTime(ev.start);
  const end = parseGoogleTime(ev.end);
  if (!start || !end) return null;
  const self = (ev.attendees ?? []).find((a) => a.self);
  const isOrganizer = !!ev.organizer?.self;
  const attendees: Attendee[] = (ev.attendees ?? [])
    .filter((a) => a.email && !a.resource)
    .map((a) => ({ email: a.email!, name: a.displayName ?? null, response: a.responseStatus ?? null, organizer: !!a.organizer, self: !!a.self }));
  const conference: { uri: string; passcode?: string | null }[] = (ev.conferenceData?.entryPoints ?? [])
    .filter((e) => e.entryPointType === 'video' && e.uri)
    .map((e) => ({ uri: e.uri!, passcode: e.passcode ?? e.password ?? e.accessCode ?? e.pin ?? null }));
  if (ev.hangoutLink && !conference.some((c) => c.uri === ev.hangoutLink)) conference.push({ uri: ev.hangoutLink });
  return {
    externalId: ev.id,
    seriesId: ev.recurringEventId ?? null,
    title: ev.summary ?? '',
    description: ev.description ?? null,
    location: ev.location ?? null,
    startsAt: start.at,
    endsAt: Math.max(end.at, start.at),
    allDay: start.allDay,
    status: ev.status === 'cancelled' ? 'cancelled' : ev.status === 'tentative' ? 'tentative' : 'confirmed',
    selfResponse: self ? (GOOGLE_RESPONSE[self.responseStatus ?? ''] ?? 'none') : isOrganizer ? 'accepted' : 'none',
    isOrganizer,
    organizerEmail: ev.organizer?.email ?? null,
    attendees,
    conference,
    busy: ev.transparency !== 'transparent',
  };
}

async function syncGoogle(conn: ConnectionRow, now: number): Promise<SyncResult> {
  if (!hasScope(conn, GOOGLE_SCOPES.calendarRead) && !hasScope(conn, GOOGLE_SCOPES.calendarWrite)) return { ok: true, events: 0, code: 'no_calendar_scope' };
  const base = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const stamp = Date.now();
  let syncToken = conn.sync_token;
  const full = !syncToken;
  let pageToken: string | null = null;
  let count = 0;
  let nextSync: string | null = null;
  const from = now - SYNC_PAST_MS;
  const to = now + SYNC_AHEAD_MS;
  for (let page = 0; page < 40; page++) {
    const u = new URL(base);
    u.searchParams.set('singleEvents', 'true');
    u.searchParams.set('maxResults', '250');
    if (syncToken) u.searchParams.set('syncToken', syncToken);
    else {
      u.searchParams.set('timeMin', new Date(from).toISOString());
      u.searchParams.set('timeMax', new Date(to).toISOString());
    }
    if (pageToken) u.searchParams.set('pageToken', pageToken);
    const res = await providerFetch(conn, u.toString());
    if (res.status === 410) {
      // Sync token expired → full resync (user-owned fields survive the upsert).
      db().run('UPDATE integration_connections SET sync_token = NULL WHERE id = ?', [conn.id]);
      return syncGoogle({ ...conn, sync_token: null }, now);
    }
    if (!res.ok) return { ok: false, events: count, code: `google_http_${res.status}` };
    const data = (await res.json()) as { items?: GoogleEvent[]; nextPageToken?: string; nextSyncToken?: string };
    for (const item of data.items ?? []) {
      if (item.status === 'cancelled' && !item.start) {
        markCancelled(conn, item.id, stamp);
        continue;
      }
      const ev = fromGoogle(item);
      if (!ev) continue;
      if (ev.endsAt < from || ev.startsAt > to) continue;
      upsertEvent({ id: conn.id, user_id: conn.user_id, provider: 'google' }, ev, stamp);
      count++;
    }
    pageToken = data.nextPageToken ?? null;
    if (data.nextSyncToken) nextSync = data.nextSyncToken;
    if (!pageToken) break;
    syncToken = syncToken ?? null;
  }
  if (full) pruneUnseen(conn.id, from, to, stamp);
  db().run("UPDATE integration_connections SET sync_token = ?, last_synced_at = ?, status = 'connected', status_code = NULL WHERE id = ?", [
    nextSync ?? conn.sync_token,
    stamp,
    conn.id,
  ]);
  return { ok: true, events: count, code: full ? 'full' : 'incremental' };
}

// ───────────── Microsoft Graph ─────────────
interface GraphEvent {
  id: string;
  subject?: string;
  body?: { content?: string };
  start?: { dateTime?: string };
  end?: { dateTime?: string };
  isAllDay?: boolean;
  isCancelled?: boolean;
  isOrganizer?: boolean;
  responseStatus?: { response?: string };
  organizer?: { emailAddress?: { address?: string } };
  attendees?: { emailAddress?: { address?: string; name?: string }; status?: { response?: string }; type?: string }[];
  location?: { displayName?: string };
  onlineMeeting?: { joinUrl?: string } | null;
  onlineMeetingUrl?: string | null;
  showAs?: string;
  seriesMasterId?: string | null;
}

const GRAPH_RESPONSE: Record<string, SelfResponse> = {
  organizer: 'accepted',
  accepted: 'accepted',
  tentativelyAccepted: 'tentative',
  declined: 'declined',
  notResponded: 'needs_action',
  none: 'none',
};

const graphTime = (t: string | undefined) => (t ? Date.parse(/[zZ]|[+-]\d{2}:\d{2}$/.test(t) ? t : `${t}Z`) : NaN);

export function fromMicrosoft(ev: GraphEvent): NormalizedEvent | null {
  const start = graphTime(ev.start?.dateTime);
  const end = graphTime(ev.end?.dateTime);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const join = ev.onlineMeeting?.joinUrl ?? ev.onlineMeetingUrl ?? null;
  return {
    externalId: ev.id,
    seriesId: ev.seriesMasterId ?? null,
    title: ev.subject ?? '',
    description: ev.body?.content ?? null,
    location: ev.location?.displayName ?? null,
    startsAt: start,
    endsAt: Math.max(end, start),
    allDay: !!ev.isAllDay,
    status: ev.isCancelled ? 'cancelled' : 'confirmed',
    selfResponse: ev.isOrganizer ? 'accepted' : (GRAPH_RESPONSE[ev.responseStatus?.response ?? 'none'] ?? 'none'),
    isOrganizer: !!ev.isOrganizer,
    organizerEmail: ev.organizer?.emailAddress?.address ?? null,
    attendees: (ev.attendees ?? [])
      .filter((a) => a.emailAddress?.address && a.type !== 'resource')
      .map((a) => ({ email: a.emailAddress!.address!, name: a.emailAddress?.name ?? null, response: a.status?.response ?? null })),
    conference: join ? [{ uri: join }] : [],
    busy: ev.showAs !== 'free',
  };
}

async function syncMicrosoft(conn: ConnectionRow, now: number): Promise<SyncResult> {
  if (!hasScope(conn, MICROSOFT_SCOPES.calendarRead) && !hasScope(conn, MICROSOFT_SCOPES.calendarWrite)) return { ok: true, events: 0, code: 'no_calendar_scope' };
  const stamp = Date.now();
  const from = now - SYNC_PAST_MS;
  const to = now + SYNC_AHEAD_MS;
  const select = 'id,subject,body,start,end,isAllDay,isCancelled,isOrganizer,responseStatus,organizer,attendees,location,onlineMeeting,onlineMeetingUrl,showAs,seriesMasterId';
  let url: string | null =
    `https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=${encodeURIComponent(new Date(from).toISOString())}` +
    `&endDateTime=${encodeURIComponent(new Date(to).toISOString())}&$top=100&$select=${select}`;
  let count = 0;
  for (let page = 0; url && page < 40; page++) {
    const res = await providerFetch(conn, url, { headers: { Prefer: 'outlook.timezone="UTC", outlook.body-content-type="text"' } });
    if (!res.ok) return { ok: false, events: count, code: `graph_http_${res.status}` };
    const data = (await res.json()) as { value?: GraphEvent[]; '@odata.nextLink'?: string };
    for (const item of data.value ?? []) {
      const ev = fromMicrosoft(item);
      if (!ev) continue;
      upsertEvent({ id: conn.id, user_id: conn.user_id, provider: 'microsoft' }, ev, stamp);
      count++;
    }
    url = data['@odata.nextLink'] ?? null;
  }
  pruneUnseen(conn.id, from, to, stamp);
  db().run("UPDATE integration_connections SET last_synced_at = ?, status = 'connected', status_code = NULL WHERE id = ?", [stamp, conn.id]);
  return { ok: true, events: count, code: 'window' };
}

export async function syncConnection(conn: ConnectionRow, now = Date.now()): Promise<SyncResult> {
  if (conn.provider === 'zoom') return { ok: true, events: 0, code: 'not_a_calendar' };
  if (conn.status === 'blocked' || conn.status === 'expired') return { ok: false, events: 0, code: conn.status };
  try {
    return conn.provider === 'google' ? await syncGoogle(conn, now) : await syncMicrosoft(conn, now);
  } catch (err) {
    if (err instanceof ConnectionError) return { ok: false, events: 0, code: err.kind };
    log.errorOf('calendar.sync_failed', err, { connectionId: conn.id });
    markStatus(conn.id, 'error', 'sync_failed');
    return { ok: false, events: 0, code: 'sync_failed' };
  }
}

export async function syncUserCalendars(userId: string, now = Date.now()) {
  const results: Record<string, SyncResult> = {};
  for (const provider of ['google', 'microsoft'] as const) {
    const conn = getConnection(userId, provider);
    if (conn) results[provider] = await syncConnection(conn, now);
  }
  return results;
}
