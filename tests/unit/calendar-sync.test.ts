import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { makeUser, makeMeeting } from '../helpers/factories';
import { getConnection, saveConnection } from '@/server/services/cs13-calendar/connections';
import { syncConnection, fromMicrosoft } from '@/server/services/cs13-calendar/sync';
import { upsertEvent } from '@/server/services/cs13-calendar/events';
import { eventForMeeting, eventsStartingSoon, upcomingEvents } from '@/server/services/cs13-calendar/now';
import { calendarHealth } from '@/server/services/cs13-calendar/view';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { classifyOAuthError } from '@/server/services/cs13-calendar/providers';

const MIN = 60_000;
afterEach(() => vi.unstubAllGlobals());

function googleConn(userId: string, expired = false) {
  const c = saveConnection(userId, 'google', { access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3600, scope: 'openid email https://www.googleapis.com/auth/calendar.events.readonly' }, []);
  if (expired) db().run('UPDATE integration_connections SET access_expires_at = ? WHERE id = ?', [Date.now() - 1000, c.id]);
  return getConnection(userId, 'google')!;
}

describe('[APP07-F017] Google sync (incremental) and link detection', () => {
  it('syncs events, prefers the Zoom link over the default Meet link, then uses the sync token', async () => {
    const u = makeUser();
    const conn = googleConn(u.id);
    const start = new Date(Date.now() + 60 * MIN).toISOString();
    const end = new Date(Date.now() + 120 * MIN).toISOString();
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        urls.push(url);
        if (!url.includes('syncToken')) {
          return Response.json({
            items: [
              {
                id: 'g1',
                status: 'confirmed',
                summary: 'Client kickoff',
                description: 'Zoom: https://us02web.zoom.us/j/81234567890 Passcode: 998877',
                start: { dateTime: start },
                end: { dateTime: end },
                organizer: { email: 'x@client.io' },
                attendees: [{ email: 'me@acme.com', self: true, responseStatus: 'accepted' }, { email: 'x@client.io', organizer: true }],
                hangoutLink: 'https://meet.google.com/abc-defg-hij',
              },
              { id: 'wl', eventType: 'workingLocation', start: { date: '2026-12-02' }, end: { date: '2026-12-03' } },
            ],
            nextSyncToken: 'sync-1',
          });
        }
        return Response.json({ items: [{ id: 'g1', status: 'cancelled' }], nextSyncToken: 'sync-2' });
      }),
    );
    const r1 = await syncConnection(conn);
    expect(r1).toMatchObject({ ok: true, events: 1, code: 'full' });
    expect(urls[0]).toContain('singleEvents=true');
    expect(urls[0]).toContain('timeMin=');
    const ev = upcomingEvents(u.id)[0];
    expect(ev.title).toBe('Client kickoff');
    expect(ev.meetingUrl).toContain('zoom.us/j/81234567890');
    expect(ev.isOrganizer).toBe(false);
    expect(getConnection(u.id, 'google')!.sync_token).toBe('sync-1');

    const r2 = await syncConnection(getConnection(u.id, 'google')!);
    expect(r2.code).toBe('incremental');
    expect(urls[1]).toContain('syncToken=sync-1');
    expect(urls[1]).not.toContain('timeMin');
    expect(upcomingEvents(u.id)).toHaveLength(0); // cancelled occurrence removed from the list
  });

  it('does a full resync when the sync token expired (410 Gone)', async () => {
    const u = makeUser();
    const conn = googleConn(u.id);
    db().run("UPDATE integration_connections SET sync_token = 'old' WHERE id = ?", [conn.id]);
    const seen: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        seen.push(url);
        if (url.includes('syncToken=old')) return new Response('{}', { status: 410 });
        return Response.json({ items: [], nextSyncToken: 'fresh' });
      }),
    );
    expect((await syncConnection(getConnection(u.id, 'google')!)).ok).toBe(true);
    expect(seen).toHaveLength(2);
    expect(getConnection(u.id, 'google')!.sync_token).toBe('fresh');
  });
});

describe('[APP02-F011] expired calendar detection (banner only)', () => {
  it('marks the calendar disconnected when the refresh token is revoked', async () => {
    const u = makeUser();
    const conn = googleConn(u.id, true);
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, { status: 400 })));
    const r = await syncConnection(conn);
    expect(r).toMatchObject({ ok: false, code: 'expired' });
    expect(calendarHealth(u.id).banner).toEqual({ kind: 'disconnected', provider: 'google' });
  });

  it('shows "Blocked by your organisation\'s policy" for admin-policy refusals', async () => {
    const u = makeUser();
    saveConnection(u.id, 'microsoft', { access_token: 'm', refresh_token: 'r', expires_in: 3600, scope: 'Calendars.Read User.Read' }, []);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { code: 'ErrorAccessDenied', message: 'Access is denied. Check credentials and try again. Blocked by conditional access policy.' } }), { status: 403 })));
    const r = await syncConnection(getConnection(u.id, 'microsoft')!);
    expect(r.ok).toBe(false);
    expect(calendarHealth(u.id).banner).toEqual({ kind: 'blocked', provider: 'microsoft' });
    expect(classifyOAuthError('access_denied', 'AADSTS65001: The user or administrator has not consented')).toBe('blocked');
    expect(classifyOAuthError('invalid_grant', 'AADSTS700082: expired')).toBe('expired');
  });

  it('stores Microsoft Graph scopes by short name and keeps tokens sealed', () => {
    const u = makeUser();
    const c = saveConnection(u.id, 'microsoft', { access_token: 'secret-access-token', refresh_token: 'secret-refresh', expires_in: 3600, scope: 'openid offline_access https://graph.microsoft.com/Calendars.Read https://graph.microsoft.com/User.Read' }, []);
    expect(JSON.parse(c.scopes_json)).toContain('Calendars.Read');
    expect(JSON.stringify(db().all('SELECT * FROM integration_connections WHERE id = ?', [c.id]))).not.toContain('secret-access-token');
  });

  it('has no banner while calendars are healthy (no proactive health check)', () => {
    const u = makeUser();
    googleConn(u.id);
    expect(calendarHealth(u.id).banner).toBeNull();
  });
});

describe('[APP07-F017.1] link a recording to its calendar event at start', () => {
  it('returns events starting within 5 minutes or in progress, never declined ones', () => {
    const u = makeUser();
    const conn = googleConn(u.id);
    const now = Date.now();
    const add = (id: string, startOffset: number, dur: number, over: Record<string, unknown> = {}) =>
      upsertEvent(
        { id: conn.id, user_id: u.id, provider: 'google' },
        {
          externalId: id,
          seriesId: null,
          title: id,
          description: null,
          location: null,
          startsAt: now + startOffset,
          endsAt: now + startOffset + dur,
          allDay: false,
          status: 'confirmed',
          selfResponse: 'accepted',
          isOrganizer: false,
          organizerEmail: null,
          attendees: [],
          conference: [],
          busy: true,
          ...over,
        },
        now,
      );
    add('soon', 3 * MIN, 30 * MIN);
    add('later', 10 * MIN, 30 * MIN);
    add('running', -10 * MIN, 30 * MIN);
    add('declined', 2 * MIN, 30 * MIN, { selfResponse: 'declined' });
    add('cancelled', 1 * MIN, 30 * MIN, { status: 'cancelled' });
    expect(eventsStartingSoon(u.id, now).map((e) => e.title)).toEqual(['running', 'soon']);

    const m = makeMeeting(u.id);
    const soon = eventsStartingSoon(u.id, now).find((e) => e.title === 'soon')!;
    updateMeeting(m.id, { calendar_event_id: soon.id });
    expect(eventForMeeting(m.id)?.title).toBe('soon');
  });

  it('normalises Outlook events with Teams links and UTC times', () => {
    const ev = fromMicrosoft({
      id: 'o1',
      subject: 'Design review',
      start: { dateTime: '2026-12-03T10:00:00.0000000' },
      end: { dateTime: '2026-12-03T11:00:00.0000000' },
      isOrganizer: true,
      onlineMeeting: { joinUrl: 'https://teams.microsoft.com/l/meetup-join/19%3ameeting_x%40thread.v2/0' },
      attendees: [{ emailAddress: { address: 'a@acme.com', name: 'A' }, status: { response: 'accepted' }, type: 'required' }],
      showAs: 'busy',
    })!;
    expect(ev.startsAt).toBe(Date.UTC(2026, 11, 3, 10));
    expect(ev.selfResponse).toBe('accepted');
    expect(ev.conference[0].uri).toContain('teams.microsoft.com');
  });
});
