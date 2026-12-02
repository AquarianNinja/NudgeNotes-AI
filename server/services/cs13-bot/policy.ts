import 'server-only';
import type { UserSettings } from '@/server/services/cs01-identity/settings';
import { eventLink, isInternal, type CalendarEventRow } from '@/server/services/cs13-calendar/events';
import type { DetectedLink } from '@/server/services/cs13-calendar/links';
import type { ConnectionStatus } from '@/server/services/cs13-calendar/connections';

/**
 * APP02-F002 auto-join: OFF by default; scopes all / only meetings I organise / only internal /
 * keyword matches; per-meeting override; skips declined or cancelled occurrences, meetings with no
 * usable link, an expired calendar, or insufficient credits/budget. Consent is checked separately
 * (the bot never joins without confirmation unless legally approved standing consent exists).
 * APP07-F017.2: a calendar clash is only ever a suggestion — it never authorises a bot.
 */
export type SkipReason =
  | 'skipped_by_you'
  | 'cancelled'
  | 'declined'
  | 'ended'
  | 'all_day'
  | 'expired_calendar'
  | 'auto_join_off'
  | 'out_of_scope'
  | 'no_link'
  | 'insufficient_credits';

export const SKIP_COPY: Record<SkipReason, string> = {
  skipped_by_you: 'You turned the bot off for this meeting.',
  cancelled: 'This occurrence was cancelled or skipped.',
  declined: 'You declined this meeting.',
  ended: 'This meeting has ended.',
  all_day: 'All-day events are not meetings.',
  expired_calendar: 'Your calendar connection needs reconnecting.',
  auto_join_off: 'Auto-join is off. Send the bot manually if you need it.',
  out_of_scope: 'Outside your auto-join rules.',
  no_link: 'No supported meeting link was found.',
  insufficient_credits: 'Not enough credits or budget for the bot.',
};

export interface AutoJoinInput {
  event: CalendarEventRow;
  settings: Pick<UserSettings, 'botAutoJoin' | 'botAutoJoinScope' | 'botAutoJoinKeywords'>;
  ownerDomain: string;
  calendarStatus: ConnectionStatus | null;
  credits: { ok: boolean; hint?: string };
  now: number;
}

export interface AutoJoinDecision {
  join: boolean;
  reason: SkipReason | null;
  detail: string;
  link: DetectedLink | null;
}

export function scopeMatches(event: CalendarEventRow, s: AutoJoinInput['settings'], ownerDomain: string): boolean {
  switch (s.botAutoJoinScope) {
    case 'all':
      return true;
    case 'organised':
      return event.is_organizer === 1;
    case 'internal':
      return isInternal(event, ownerDomain);
    case 'keywords': {
      const title = (event.title ?? '').toLowerCase();
      return s.botAutoJoinKeywords.some((k) => k.trim() && title.includes(k.trim().toLowerCase()));
    }
  }
}

export function evaluateAutoJoin(i: AutoJoinInput): AutoJoinDecision {
  const skip = (reason: SkipReason, detail?: string, link: DetectedLink | null = null): AutoJoinDecision => ({ join: false, reason, detail: detail ?? SKIP_COPY[reason], link });
  const e = i.event;
  if (e.bot_mode === 'skip') return skip('skipped_by_you');
  if (e.status === 'cancelled') return skip('cancelled');
  if (e.self_response === 'declined') return skip('declined');
  if (e.ends_at <= i.now) return skip('ended');
  if (e.all_day === 1) return skip('all_day');
  if (i.calendarStatus === 'expired' || i.calendarStatus === 'blocked') return skip('expired_calendar');
  const overridden = e.bot_mode === 'send';
  if (!overridden && !i.settings.botAutoJoin) return skip('auto_join_off');
  if (!overridden && !scopeMatches(e, i.settings, i.ownerDomain)) return skip('out_of_scope');
  const detection = eventLink(e);
  if (!detection.chosen) return skip('no_link', detection.reason ?? SKIP_COPY.no_link);
  if (!i.credits.ok) return skip('insufficient_credits', i.credits.hint ?? SKIP_COPY.insufficient_credits, detection.chosen);
  return { join: true, reason: null, detail: overridden ? 'You asked the bot to join this meeting.' : 'Matches your auto-join rules.', link: detection.chosen };
}

/** Overlapping, attended (not declined/cancelled/free) events — clash awareness for the Upcoming list. */
export function findConflicts(events: CalendarEventRow[]): Map<string, string[]> {
  const relevant = events.filter((e) => e.status !== 'cancelled' && e.self_response !== 'declined' && e.all_day === 0 && e.busy === 1);
  const out = new Map<string, string[]>();
  for (const a of relevant) {
    for (const b of relevant) {
      if (a.id === b.id) continue;
      if (a.starts_at < b.ends_at && b.starts_at < a.ends_at) out.set(a.id, [...(out.get(a.id) ?? []), b.id]);
    }
  }
  return out;
}

export function expectedMinutes(startsAt: number | null, endsAt: number | null): number {
  // APP02-F009: reserve for the scheduled length, or 60 minutes when unknown.
  if (!startsAt || !endsAt || endsAt <= startsAt) return 60;
  return Math.max(1, Math.min(600, Math.ceil((endsAt - startsAt) / 60_000)));
}
