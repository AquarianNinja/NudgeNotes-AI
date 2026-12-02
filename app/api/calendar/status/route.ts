import { authed } from '@/server/lib/http';
import { calendarHealth } from '@/server/services/cs13-calendar/view';

/** APP02-F011 banner data: "Calendar disconnected" / "Blocked by your organisation's policy". */
export const GET = authed({}, async ({ user }) => calendarHealth(user.id));
