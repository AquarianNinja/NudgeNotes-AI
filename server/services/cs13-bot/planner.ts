import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { ApiError } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { listEventsBetween, type CalendarEventRow } from '@/server/services/cs13-calendar/events';
import { getConnectionById, type ConnectionStatus } from '@/server/services/cs13-calendar/connections';
import { botCreditPreflight } from './credits';
import { evaluateAutoJoin, expectedMinutes, scopeMatches, type AutoJoinDecision } from './policy';
import { activeBotForKey, getBotById, scheduleBot, type BotRow } from './service';
import { alertBotFailure } from './alerts';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { releaseBotHold } from './credits';

/**
 * APP02-F002 auto-join planner. Runs after each calendar sync and when the user changes a
 * per-meeting override. Creates 'auto' bots for in-scope meetings in the next 24 hours (consent
 * still has to be confirmed unless approved standing consent exists), and withdraws auto bots
 * that no longer qualify. A clash with another meeting never authorises a bot.
 */
export const PLAN_AHEAD_MS = 24 * 3600_000;
const ALERT_WITHIN_MS = 30 * 60_000;

export function decisionFor(event: CalendarEventRow, userId: string, now = Date.now()): AutoJoinDecision {
  const settings = getSettings(userId);
  const user = getUserById(userId);
  const conn = getConnectionById(event.connection_id);
  const credits = botCreditPreflight(userId, expectedMinutes(event.starts_at, event.ends_at));
  return evaluateAutoJoin({
    event,
    settings,
    ownerDomain: user?.email_domain ?? '',
    calendarStatus: (conn?.status ?? null) as ConnectionStatus | null,
    credits,
    now,
  });
}

function withdraw(bot: BotRow, reason: string) {
  if (bot.state !== 'scheduled' || bot.vendor_bot_id) return;
  db().tx(() => {
    recordTransition('bot', bot.id, 'scheduled', 'cancelled', 'system', reason);
    db().run("UPDATE bot_sessions SET state = 'cancelled', exit_reason = 'skipped', updated_at = ? WHERE id = ?", [Date.now(), bot.id]);
  });
  releaseBotHold(bot);
}

export function planAutoJoin(userId: string, now = Date.now()) {
  const settings = getSettings(userId);
  const events = listEventsBetween(userId, now - 5 * 60_000, now + PLAN_AHEAD_MS, { includeCancelled: true, includeAllDay: true });
  let scheduled = 0;
  for (const ev of events) {
    const existing = activeBotForKey(userId, ev.id);
    const d = decisionFor(ev, userId, now);
    if (d.join) {
      if (existing) continue;
      try {
        scheduleBot({ userId, origin: 'auto', eventId: ev.id, now });
        scheduled++;
      } catch (err) {
        if (err instanceof ApiError && err.code === 'concurrency_limit' && ev.starts_at - now <= ALERT_WITHIN_MS) {
          alertBotFailure({ user_id: userId, meeting_key: ev.id, title: ev.title || 'Untitled meeting' }, 'concurrency_limit');
        } else if (!(err instanceof ApiError)) {
          log.errorOf('bot.plan_failed', err, { userId });
        }
      }
      continue;
    }
    // Withdraw auto bots that no longer qualify (rules changed, declined, cancelled, skipped by you).
    if (existing && existing.origin === 'auto') withdraw(getBotById(existing.id)!, d.reason ?? 'skipped');
    // APP07-F017.4: alert causes for meetings that would otherwise have had a bot, close to start.
    const wanted = ev.bot_mode === 'send' || (settings.botAutoJoin && scopeMatches(ev, settings, getUserById(userId)?.email_domain ?? ''));
    const soon = ev.starts_at > now && ev.starts_at - now <= ALERT_WITHIN_MS;
    if (wanted && soon && ev.status !== 'cancelled' && ev.self_response !== 'declined') {
      if (d.reason === 'insufficient_credits') alertBotFailure({ user_id: userId, meeting_key: ev.id, title: ev.title || 'Untitled meeting' }, 'insufficient_credits', d.detail);
      if (d.reason === 'expired_calendar') alertBotFailure({ user_id: userId, meeting_key: ev.id, title: ev.title || 'Untitled meeting' }, 'expired_calendar');
      if (d.reason === 'no_link' && d.detail && /supported meeting service/.test(d.detail))
        alertBotFailure({ user_id: userId, meeting_key: ev.id, title: ev.title || 'Untitled meeting' }, 'unsupported_platform');
    }
  }
  return { scheduled };
}
