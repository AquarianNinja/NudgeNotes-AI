import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { syncUserCalendars } from '@/server/services/cs13-calendar/sync';
import { planAutoJoin } from '@/server/services/cs13-bot/planner';
import { calendarHealth } from '@/server/services/cs13-calendar/view';

/** Sync now (APP07-F017). */
export const POST = authed({}, async ({ user }) => {
  rateLimit(`calendar-sync:${user.id}`, 6, 60_000);
  const results = await syncUserCalendars(user.id);
  planAutoJoin(user.id);
  return { results, health: calendarHealth(user.id) };
});
