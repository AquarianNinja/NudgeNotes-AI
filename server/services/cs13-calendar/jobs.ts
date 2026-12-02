import 'server-only';
import { db } from '@/server/db';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError, RetryableJobError } from '@/server/jobs/types';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { aiErrorToJobError } from '@/server/services/cs10-ai/errors';
import { syncUserCalendars } from './sync';
import { applyDefaultNotices } from './invite-notice';
import { planAutoJoin } from '@/server/services/cs13-bot/planner';
import { botTick, ensureBotTick, finalizeBot, hasPendingBotWork } from '@/server/services/cs13-bot/service';
import { generateAbsenceBriefing } from '@/server/services/cs13-bot/briefing';
import { VendorError } from '@/server/services/cs13-bot/vendor';
import { fireReminder } from '@/server/services/cs13-booking/service';

/**
 * CS-13 background jobs (one registration file for calendar, bot and booking):
 *   calendar.sync     every 10 min per connected user → sync, auto-join planner, default invite notices
 *   bot.tick          every minute while bots are scheduled/active → dispatch, polling fallback, briefings
 *   bot.finalize      download the bot's audio → media store → pipeline (every exit saves)
 *   bot.briefing      My Absence Briefing + Questions for Me (APP07-F017.2)
 *   booking.reminder  booking reminder email (email only — OQ-56)
 * Recurring jobs carry no user_id so they stay out of the user's Processing list.
 */
export const SYNC_INTERVAL_MS = 10 * 60_000;

export function ensureCalendarSync(userId: string, at = Date.now()) {
  const slot = Math.floor(at / SYNC_INTERVAL_MS);
  return enqueue({ kind: 'calendar.sync', lane: 'maintenance', runAfter: slot * SYNC_INTERVAL_MS, payload: { userId }, idempotencyKey: `calendar.sync:${userId}:${slot}`, maxAttempts: 2 });
}

export function calendarUsers(): string[] {
  return db()
    .all<{ user_id: string }>("SELECT DISTINCT user_id FROM integration_connections WHERE provider IN ('google','microsoft')")
    .map((r) => r.user_id);
}

/** Seeder (boot): make sure every connected calendar and pending bot work has its recurring job. */
export function seedCalendarBotJobs() {
  for (const userId of calendarUsers()) ensureCalendarSync(userId);
  if (hasPendingBotWork()) ensureBotTick();
}

registerJobHandler('calendar.sync', async ({ payload }) => {
  const userId = String(payload.userId ?? '');
  if (!userId) return;
  const results = await syncUserCalendars(userId);
  const plan = planAutoJoin(userId);
  const notices = await applyDefaultNotices(userId);
  if (Object.keys(results).length) ensureCalendarSync(userId, Date.now() + SYNC_INTERVAL_MS);
  return { results, autoJoinScheduled: plan.scheduled, noticesAdded: notices };
});

registerJobHandler('bot.tick', async () => {
  await botTick();
});

registerJobHandler('bot.finalize', async ({ payload }) => {
  try {
    const r = await finalizeBot(String(payload.botId ?? ''));
    return r;
  } catch (err) {
    if (err instanceof VendorError && (err.kind === 'transient' || err.kind === 'rejected')) {
      throw new RetryableJobError('bot_media_unavailable', 'The recording is not ready to download yet. Retrying.', 60_000);
    }
    if (err instanceof VendorError) throw new FatalJobError('bot_media_failed', 'The bot recording could not be downloaded.', true);
    throw err;
  }
});

registerJobHandler('bot.briefing', async ({ payload, signal, job }) => {
  try {
    return await generateAbsenceBriefing(String(payload.botId ?? ''), { signal, jobId: job.id });
  } catch (err) {
    throw aiErrorToJobError(err);
  }
});

registerJobHandler('booking.reminder', async ({ payload }) => fireReminder(payload));
