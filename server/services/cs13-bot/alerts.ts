import 'server-only';
import { notify } from '@/server/services/cs20-notify/notifications';
import { EXIT_REASON_COPY, FAILURE_COPY } from './leaving';
import type { ExitReason, FailureCause } from './vendor';

/**
 * APP07-F017.4 bot failure alerts: specific cause, push + optional email (the user's notification
 * preference for 'bot_failure' decides email), one alert per meeting per cause within 30 minutes.
 * Previews contain only the calendar title the user already sees and generic status text.
 */
export const BOT_ALERT_WINDOW_MS = 30 * 60_000;

export function botFailureDedupeKey(meetingKey: string, cause: FailureCause) {
  return `bot_fail:${meetingKey}:${cause}`;
}

export function alertBotFailure(bot: { user_id: string; meeting_key: string; title: string }, cause: FailureCause, hint?: string | null) {
  const copy = FAILURE_COPY[cause];
  return notify({
    userId: bot.user_id,
    kind: 'bot_failure',
    title: copy.title,
    body: `${bot.title} — ${hint || copy.body}`,
    link: '/upcoming#bot-center',
    dedupeKey: botFailureDedupeKey(bot.meeting_key, cause),
    dedupeWindowMs: BOT_ALERT_WINDOW_MS,
    allowEmail: true,
  });
}

/** APP02-F008: the leaving reason is shown in notifications too. */
export function notifyBotLeft(bot: { id: string; user_id: string; title: string; meeting_id: string | null }, reason: ExitReason | string | null, saved: boolean) {
  const why = (reason && EXIT_REASON_COPY[reason as ExitReason]) || 'The meeting ended.';
  return notify({
    userId: bot.user_id,
    kind: 'bot_left',
    title: saved ? 'Your bot left — recording saved' : 'Your bot left — nothing was recorded',
    body: `${bot.title} — ${why}`,
    link: bot.meeting_id && saved ? `/meetings/${bot.meeting_id}` : '/upcoming#bot-center',
    dedupeKey: `bot_left:${bot.id}`,
    dedupeWindowMs: 24 * 3600_000,
  });
}

/** APP02-F002: consent is required and no approved standing consent exists → ask the user to confirm. */
export function notifyConsentNeeded(bot: { id: string; user_id: string; title: string }) {
  return notify({
    userId: bot.user_id,
    kind: 'bot_consent',
    title: 'Confirm before your bot joins',
    body: `${bot.title} — the bot will not join until you confirm the recording notice.`,
    link: '/upcoming#bot-center',
    dedupeKey: `bot_consent:${bot.id}`,
    dedupeWindowMs: 24 * 3600_000,
  });
}

export function notifyBotSkipped(bot: { id: string; user_id: string; title: string }, why: string) {
  return notify({
    userId: bot.user_id,
    kind: 'bot_skipped',
    title: 'Your bot did not join',
    body: `${bot.title} — ${why}`,
    link: '/upcoming#bot-center',
    dedupeKey: `bot_skipped:${bot.id}`,
    dedupeWindowMs: 24 * 3600_000,
  });
}
