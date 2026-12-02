import 'server-only';
import { ApiError, forbidden, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { ConnectionError, getConnectionById, hasScope, providerFetch, type ConnectionRow } from './connections';
import { GOOGLE_SCOPES, MICROSOFT_SCOPES } from './providers';
import { getEvent, listEventsBetween, updateEventPrefs, type CalendarEventRow } from './events';

/**
 * APP07-F052 recording notice in calendar invites: explicit action per meeting, or a default the
 * user turns on; organiser-owned meetings only. Calendar WRITE permission is requested only when the
 * user first enables this (incremental consent — partly answers OQ-27). Wording is a placeholder
 * until legal approval (CF-03).
 */
export const INVITE_NOTICE = {
  version: 'draft-2026-12-01',
  text: 'Recording notice: this meeting may be recorded and transcribed by an AI notetaker on behalf of a participant. Tell the organiser if you do not agree.',
  legalStatus: 'Placeholder wording — pending legal review (CF-03).',
} as const;

export function writeScopeFor(provider: 'google' | 'microsoft') {
  return provider === 'google' ? GOOGLE_SCOPES.calendarWrite : MICROSOFT_SCOPES.calendarWrite;
}

export function canWrite(conn: ConnectionRow | undefined | null) {
  if (!conn || conn.provider === 'zoom') return false;
  return hasScope(conn, writeScopeFor(conn.provider));
}

export class WriteAccessRequired extends ApiError {
  constructor(provider: 'google' | 'microsoft') {
    super(409, 'calendar_write_required', 'Adding notices needs permission to edit your calendar. Grant it once to continue.', {
      provider,
      connectUrl: `/api/integrations/oauth/${provider}/start?purpose=calendar_write&returnTo=/upcoming`,
    });
  }
}

const hasNotice = (text: string | null | undefined) => !!text && text.includes(INVITE_NOTICE.text);

export async function addInviteNotice(userId: string, eventId: string): Promise<CalendarEventRow> {
  const ev = getEvent(userId, eventId);
  if (!ev) throw notFound('Calendar event not found');
  if (ev.is_organizer !== 1) throw forbidden('Notices can only be added to meetings you organise.');
  if (ev.notice_added_at || hasNotice(ev.description)) return updateEventPrefs(userId, ev.id, { notice_added_at: ev.notice_added_at ?? Date.now() })!;
  const conn = getConnectionById(ev.connection_id);
  if (!conn || conn.provider === 'zoom') throw notFound('Calendar connection not found');
  if (!canWrite(conn)) throw new WriteAccessRequired(conn.provider);
  try {
    if (conn.provider === 'google') {
      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(ev.external_id)}`;
      const cur = await providerFetch(conn, url);
      if (!cur.ok) throw new ApiError(502, 'calendar_error', 'Google Calendar did not return this event.');
      const data = (await cur.json()) as { description?: string };
      if (!hasNotice(data.description)) {
        const description = `${data.description ? `${data.description}\n\n` : ''}${INVITE_NOTICE.text}`;
        const res = await providerFetch(conn, `${url}?sendUpdates=all`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description }) });
        if (!res.ok) throw new ApiError(502, 'calendar_error', 'Google Calendar did not accept the change.');
      }
    } else {
      const url = `https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(ev.external_id)}`;
      const cur = await providerFetch(conn, `${url}?$select=body`);
      if (!cur.ok) throw new ApiError(502, 'calendar_error', 'Outlook did not return this event.');
      const data = (await cur.json()) as { body?: { contentType?: string; content?: string } };
      const content = data.body?.content ?? '';
      if (!hasNotice(content)) {
        const isHtml = (data.body?.contentType ?? 'html').toLowerCase() === 'html';
        const notice = isHtml ? `<p>${INVITE_NOTICE.text}</p>` : `\n\n${INVITE_NOTICE.text}`;
        const next = isHtml && /<\/body>/i.test(content) ? content.replace(/<\/body>/i, `${notice}</body>`) : `${content}${notice}`;
        const res = await providerFetch(conn, url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: { contentType: isHtml ? 'html' : 'text', content: next } }),
        });
        if (!res.ok) throw new ApiError(502, 'calendar_error', 'Outlook did not accept the change.');
      }
    }
  } catch (err) {
    if (err instanceof ConnectionError) {
      throw new ApiError(409, err.kind === 'blocked' ? 'calendar_blocked' : 'calendar_disconnected', err.kind === 'blocked' ? "Blocked by your organisation's policy." : 'Calendar disconnected. Reconnect to continue.');
    }
    throw err;
  }
  log.info('calendar.notice_added', { userId, eventId });
  return updateEventPrefs(userId, ev.id, { notice_added_at: Date.now() })!;
}

/** User-enabled default: add the notice to upcoming meetings the user organises (once per event). */
export async function applyDefaultNotices(userId: string, now = Date.now()) {
  if (!getSettings(userId).inviteNoticeDefault) return 0;
  let added = 0;
  for (const ev of listEventsBetween(userId, now, now + 14 * 24 * 3600_000)) {
    if (ev.is_organizer !== 1 || ev.notice_added_at || hasNotice(ev.description)) continue;
    const conn = getConnectionById(ev.connection_id);
    if (!canWrite(conn)) continue;
    try {
      await addInviteNotice(userId, ev.id);
      added++;
    } catch (err) {
      log.errorOf('calendar.default_notice_failed', err, { userId, eventId: ev.id });
    }
  }
  return added;
}
