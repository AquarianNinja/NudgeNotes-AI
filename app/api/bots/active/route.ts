import { authed } from '@/server/lib/http';
import { activeBotFor, botView } from '@/server/services/cs13-bot/service';

/**
 * APP02-F012: is a bot already covering this meeting? The recorder (CS-04) calls this before
 * recording on a device so it can offer "Add this device as a channel" or "Stop the bot".
 * Query: ?event=<calendarEventId> | ?url=<meetingLink> | ?meeting=<meetingId>
 */
export const GET = authed({}, async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const bot = activeBotFor(user.id, { eventId: sp.get('event'), url: sp.get('url'), meetingId: sp.get('meeting') });
  return { bot: bot ? botView(bot) : null };
});
