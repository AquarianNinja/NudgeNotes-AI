import { authed } from '@/server/lib/http';
import { eventsStartingSoon } from '@/server/services/cs13-calendar/now';
import { activeBotFor, botView } from '@/server/services/cs13-bot/service';

/**
 * APP07-F017.1 (HTTP contract for the recorder): events starting within 5 minutes or in progress.
 * `bot` lets the recorder offer APP02-F012 "add this device as a channel, or stop the bot".
 */
export const GET = authed({}, async ({ user }) => {
  const events = eventsStartingSoon(user.id);
  return {
    events: events.map((e) => {
      const bot = activeBotFor(user.id, { eventId: e.id });
      return { ...e, bot: bot ? { id: bot.id, state: bot.state, meetingId: botView(bot).meetingId } : null };
    }),
  };
});
