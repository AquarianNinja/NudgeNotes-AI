import { authed } from '@/server/lib/http';
import { buildUpcoming, calendarHealth } from '@/server/services/cs13-calendar/view';
import { ensureCalendarSync } from '@/server/services/cs13-calendar/jobs';

/** APP07-F017.2 Upcoming meetings list (today + 4 days) with per-meeting bot status. */
export const GET = authed({}, async ({ user }) => {
  const health = calendarHealth(user.id);
  if (health.connections.length) ensureCalendarSync(user.id);
  return { ...buildUpcoming(user.id), health };
});
