import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { botView, confirmBotConsent, getBot, leaveNow, retryBot, updateBotInstructions } from '@/server/services/cs13-bot/service';
import { EXIT_REASON_COPY, FAILURE_COPY } from '@/server/services/cs13-bot/leaving';

export const GET = authed<undefined, { botId: string }>({}, async ({ user, params }) => {
  const bot = getBot(user.id, params.botId);
  const events = db().all<{ at: number; source: string; code: string; sub_code: string | null }>('SELECT at, source, code, sub_code FROM bot_events WHERE bot_id = ? ORDER BY at', [bot.id]);
  return {
    bot: botView(bot),
    exitCopy: bot.exit_reason ? (EXIT_REASON_COPY as Record<string, string>)[bot.exit_reason] ?? null : null,
    failureCopy: bot.failure_cause ? FAILURE_COPY[bot.failure_cause] : null,
    events,
  };
});

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('leave') }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('retry') }),
  z.object({ action: z.literal('confirm_consent'), wordingVersion: z.string().max(64) }),
  z.object({ action: z.literal('instructions'), instructions: z.string().max(2000).nullable() }),
]);

/** "Leave now" (APP02-F008), cancel, retry, consent confirmation, delegation instructions. */
export const POST = authed<z.infer<typeof Body>, { botId: string }>({ body: Body }, async ({ user, params, body }) => {
  switch (body.action) {
    case 'leave':
    case 'cancel':
      return { bot: botView(await leaveNow(user.id, params.botId)) };
    case 'retry':
      return { bot: botView(retryBot(user.id, params.botId)) };
    case 'confirm_consent':
      return { bot: botView(confirmBotConsent(user.id, params.botId, body.wordingVersion)) };
    case 'instructions':
      return { bot: botView(updateBotInstructions(user.id, params.botId, body.instructions)) };
  }
});
