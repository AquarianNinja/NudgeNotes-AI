import 'server-only';
import { db } from '@/server/db';
import { listConnections, hasScope } from './connections';
import { GOOGLE_SCOPES, providerConfigured } from './providers';
import { attendeesOf, eventLink, listEventsBetween } from './events';
import { PLATFORM_LABEL } from './links';
import { canWrite } from './invite-notice';
import { upcomingWindow } from './now';
import { findConflicts } from '@/server/services/cs13-bot/policy';
import { decisionFor } from '@/server/services/cs13-bot/planner';
import { botView, type BotRow } from '@/server/services/cs13-bot/service';

/** APP02-F011: banner only — derived from the status the last sync/refresh recorded (no proactive health check). */
export function calendarHealth(userId: string) {
  const connections = listConnections(userId)
    .filter((c) => c.provider !== 'zoom')
    .map((c) => ({
      provider: c.provider as 'google' | 'microsoft',
      status: c.status,
      accountLabel: c.account_label,
      lastSyncedAt: c.last_synced_at,
      canWrite: canWrite(c),
      hasDocs: c.provider === 'google' && hasScope(c, GOOGLE_SCOPES.docs),
    }));
  const blocked = connections.find((c) => c.status === 'blocked');
  const expired = connections.find((c) => c.status === 'expired');
  return {
    connections,
    banner: blocked ? { kind: 'blocked' as const, provider: blocked.provider } : expired ? { kind: 'disconnected' as const, provider: expired.provider } : null,
    operator: { google: providerConfigured('google'), microsoft: providerConfigured('microsoft'), zoom: providerConfigured('zoom') },
  };
}

function latestBotsByKey(userId: string, keys: string[]) {
  if (!keys.length) return new Map<string, BotRow>();
  const rows = db().all<BotRow>(
    `SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_key IN (${keys.map(() => '?').join(',')}) ORDER BY
       CASE WHEN state IN ('completed','failed','cancelled') THEN 1 ELSE 0 END, updated_at DESC`,
    [userId, ...keys],
  );
  const out = new Map<string, BotRow>();
  for (const r of rows) if (!out.has(r.meeting_key)) out.set(r.meeting_key, r);
  return out;
}

/** APP07-F017.2 Upcoming list: today + 4 days with link detection, clash awareness and bot status. */
export function buildUpcoming(userId: string, now = Date.now()) {
  const { from, to, timezone } = upcomingWindow(userId, 5, now);
  const events = listEventsBetween(userId, from, to).filter((e) => e.ends_at > now);
  const conflicts = findConflicts(events);
  const bots = latestBotsByKey(
    userId,
    events.map((e) => e.id),
  );
  const titles = new Map(events.map((e) => [e.id, e.title || 'Untitled event']));
  return {
    timezone,
    from,
    to,
    events: events.map((ev) => {
      const detection = eventLink(ev);
      const decision = decisionFor(ev, userId, now);
      const bot = bots.get(ev.id);
      return {
        id: ev.id,
        title: ev.title || 'Untitled event',
        startsAt: ev.starts_at,
        endsAt: ev.ends_at,
        allDay: ev.all_day === 1,
        provider: ev.provider,
        isOrganizer: ev.is_organizer === 1,
        selfResponse: ev.self_response,
        attendeeCount: attendeesOf(ev).length,
        inProgress: ev.starts_at <= now && ev.ends_at > now,
        link: detection.chosen
          ? { url: detection.chosen.url, platform: detection.chosen.platform, platformLabel: PLATFORM_LABEL[detection.chosen.platform], passcode: detection.chosen.passcode, source: detection.chosen.source }
          : null,
        otherLinks: detection.candidates.slice(1).map((c) => ({ url: c.url, platformLabel: PLATFORM_LABEL[c.platform] })),
        rejectedLinks: detection.rejected.slice(0, 5),
        linkReason: detection.reason,
        linkOverride: ev.link_override,
        botMode: ev.bot_mode,
        delegationInstructions: ev.delegation_instructions,
        noticeAddedAt: ev.notice_added_at,
        conflictsWith: (conflicts.get(ev.id) ?? []).map((id) => ({ id, title: titles.get(id) ?? 'Another meeting' })),
        autoJoin: { join: decision.join, reason: decision.reason, detail: decision.detail },
        bot: bot ? botView(bot) : null,
      };
    }),
  };
}
export type UpcomingPayload = ReturnType<typeof buildUpcoming>;
export type UpcomingEvent = UpcomingPayload['events'][number];
