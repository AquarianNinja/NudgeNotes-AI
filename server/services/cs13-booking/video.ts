import 'server-only';
import { log } from '@/server/lib/log';
import { getConnection, hasScope, providerFetch } from '@/server/services/cs13-calendar/connections';
import { canWrite } from '@/server/services/cs13-calendar/invite-notice';
import { GOOGLE_SCOPES } from '@/server/services/cs13-calendar/providers';

/**
 * APP10-F003 video links: the user's personal link by default, plus automatic Zoom / Google Meet /
 * Teams link creation where connected. Booked meetings can be written to the owner's calendar
 * (calendar write requested only when the scheduler needs it — OQ-27). All calls are best-effort:
 * failures fall back to the personal link and are reported honestly to the owner.
 */
export type VideoMode = 'personal' | 'zoom' | 'google_meet' | 'teams' | 'none';

export interface VideoInput {
  ownerId: string;
  bookingId: string;
  mode: VideoMode;
  personalLink: string | null;
  addToCalendar: boolean;
  title: string;
  description: string;
  startsAt: number;
  endsAt: number;
  invitee: { name: string; email: string };
}

export interface VideoResult {
  videoUrl: string | null;
  videoProvider: string | null;
  externalEventId: string | null;
  externalProvider: 'google' | 'microsoft' | null;
  /** Honest note for the owner when automatic creation was not possible. */
  note: string | null;
}

const iso = (t: number) => new Date(t).toISOString();

async function createZoom(input: VideoInput): Promise<string | null> {
  const conn = getConnection(input.ownerId, 'zoom');
  if (!conn || conn.status !== 'connected') return null;
  const res = await providerFetch(conn, 'https://api.zoom.us/v2/users/me/meetings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic: input.title.slice(0, 200), type: 2, start_time: iso(input.startsAt), duration: Math.round((input.endsAt - input.startsAt) / 60_000), timezone: 'UTC', agenda: input.description.slice(0, 2000) }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { join_url?: string };
  return data.join_url ?? null;
}

async function createGoogleEvent(input: VideoInput, withMeet: boolean, location: string | null) {
  const conn = getConnection(input.ownerId, 'google');
  if (!conn || conn.status !== 'connected' || !hasScope(conn, GOOGLE_SCOPES.calendarWrite)) return null;
  const body: Record<string, unknown> = {
    summary: input.title,
    description: input.description,
    start: { dateTime: iso(input.startsAt), timeZone: 'UTC' },
    end: { dateTime: iso(input.endsAt), timeZone: 'UTC' },
    attendees: [{ email: input.invitee.email, displayName: input.invitee.name }],
  };
  if (location) body.location = location;
  if (withMeet) body.conferenceData = { createRequest: { requestId: `nudge-${input.bookingId}`, conferenceSolutionKey: { type: 'hangoutsMeet' } } };
  const res = await providerFetch(conn, `https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { id?: string; hangoutLink?: string; conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string }[] } };
  const meet = data.hangoutLink ?? data.conferenceData?.entryPoints?.find((e) => e.entryPointType === 'video')?.uri ?? null;
  return { id: data.id ?? null, meet };
}

async function createOutlookEvent(input: VideoInput, withTeams: boolean, location: string | null) {
  const conn = getConnection(input.ownerId, 'microsoft');
  if (!conn || conn.status !== 'connected' || !canWrite(conn)) return null;
  const body: Record<string, unknown> = {
    subject: input.title,
    body: { contentType: 'text', content: input.description },
    start: { dateTime: iso(input.startsAt).replace('Z', ''), timeZone: 'UTC' },
    end: { dateTime: iso(input.endsAt).replace('Z', ''), timeZone: 'UTC' },
    attendees: [{ emailAddress: { address: input.invitee.email, name: input.invitee.name }, type: 'required' }],
  };
  if (location) body.location = { displayName: location };
  if (withTeams) {
    body.isOnlineMeeting = true;
    body.onlineMeetingProvider = 'teamsForBusiness';
  }
  const res = await providerFetch(conn, 'https://graph.microsoft.com/v1.0/me/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) return null;
  const data = (await res.json()) as { id?: string; onlineMeeting?: { joinUrl?: string } | null };
  return { id: data.id ?? null, teams: data.onlineMeeting?.joinUrl ?? null };
}

export async function createVideoAndCalendar(input: VideoInput): Promise<VideoResult> {
  const out: VideoResult = { videoUrl: input.personalLink, videoProvider: input.personalLink ? 'personal' : null, externalEventId: null, externalProvider: null, note: null };
  try {
    if (input.mode === 'none') {
      out.videoUrl = null;
      out.videoProvider = null;
    } else if (input.mode === 'zoom') {
      const url = await createZoom(input);
      if (url) Object.assign(out, { videoUrl: url, videoProvider: 'zoom' });
      else out.note = 'Zoom link could not be created (Zoom not connected or it refused). Your personal link was used.';
    } else if (input.mode === 'google_meet') {
      const g = await createGoogleEvent(input, true, null);
      if (g?.meet) Object.assign(out, { videoUrl: g.meet, videoProvider: 'google_meet', externalEventId: g.id, externalProvider: 'google' });
      else out.note = 'Google Meet link could not be created (needs Google Calendar edit access). Your personal link was used.';
      if (g && !g.meet) Object.assign(out, { externalEventId: g.id, externalProvider: 'google' });
    } else if (input.mode === 'teams') {
      const t = await createOutlookEvent(input, true, null);
      if (t?.teams) Object.assign(out, { videoUrl: t.teams, videoProvider: 'microsoft_teams', externalEventId: t.id, externalProvider: 'microsoft' });
      else out.note = 'Teams link could not be created (needs Outlook calendar edit access and a work account). Your personal link was used.';
      if (t && !t.teams) Object.assign(out, { externalEventId: t.id, externalProvider: 'microsoft' });
    }
    if (input.addToCalendar && !out.externalEventId) {
      const g = await createGoogleEvent(input, false, out.videoUrl);
      if (g?.id) Object.assign(out, { externalEventId: g.id, externalProvider: 'google' });
      else {
        const t = await createOutlookEvent(input, false, out.videoUrl);
        if (t?.id) Object.assign(out, { externalEventId: t.id, externalProvider: 'microsoft' });
        else out.note = [out.note, 'The booking could not be added to your calendar (calendar edit access is needed).'].filter(Boolean).join(' ');
      }
    }
  } catch (err) {
    log.errorOf('booking.video_failed', err, { bookingId: input.bookingId });
    out.note = 'A calendar or video service did not respond. Your personal link was used.';
  }
  return out;
}

/** Best-effort update/removal of the external event and Zoom meeting when a booking moves or is cancelled. */
export async function updateExternal(
  ownerId: string,
  b: { external_event_id: string | null; external_provider: string | null; video_provider: string | null; video_url: string | null },
  change: { cancel: true } | { startsAt: number; endsAt: number },
) {
  try {
    if (b.external_event_id && b.external_provider === 'google') {
      const conn = getConnection(ownerId, 'google');
      if (conn) {
        const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(b.external_event_id)}?sendUpdates=all`;
        if ('cancel' in change) await providerFetch(conn, url, { method: 'DELETE' });
        else
          await providerFetch(conn, url, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ start: { dateTime: iso(change.startsAt), timeZone: 'UTC' }, end: { dateTime: iso(change.endsAt), timeZone: 'UTC' } }),
          });
      }
    }
    if (b.external_event_id && b.external_provider === 'microsoft') {
      const conn = getConnection(ownerId, 'microsoft');
      if (conn) {
        const base = `https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(b.external_event_id)}`;
        if ('cancel' in change) await providerFetch(conn, `${base}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comment: 'This booking was cancelled.' }) });
        else
          await providerFetch(conn, base, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ start: { dateTime: iso(change.startsAt).replace('Z', ''), timeZone: 'UTC' }, end: { dateTime: iso(change.endsAt).replace('Z', ''), timeZone: 'UTC' } }),
          });
      }
    }
    if (b.video_provider === 'zoom' && b.video_url) {
      const id = /\/j\/(\d+)/.exec(b.video_url)?.[1];
      const conn = getConnection(ownerId, 'zoom');
      if (id && conn) {
        const url = `https://api.zoom.us/v2/meetings/${id}`;
        if ('cancel' in change) await providerFetch(conn, url, { method: 'DELETE' });
        else
          await providerFetch(conn, url, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ start_time: iso(change.startsAt), duration: Math.round((change.endsAt - change.startsAt) / 60_000), timezone: 'UTC' }),
          });
      }
    }
  } catch (err) {
    log.errorOf('booking.external_update_failed', err, { ownerId });
  }
}
