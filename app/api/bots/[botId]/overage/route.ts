import { z } from 'zod';
import { ApiError, authed, conflict } from '@/server/lib/http';
import { approveOverage, MeteringError, processOverageOnDevice } from '@/server/services/cs13-bot/credits';
import { botView, continueAfterOverage, getBot } from '@/server/services/cs13-bot/service';

const Body = z.object({ decision: z.enum(['approve', 'on_device']) });

/** APP02-F009: time beyond the hold is a pending charge — approve it, or process the recording on-device instead. */
export const POST = authed<z.infer<typeof Body>, { botId: string }>({ body: Body }, async ({ user, params, body }) => {
  const bot = getBot(user.id, params.botId);
  if (!bot.pending_charge_id) throw conflict('There is nothing to approve for this bot.');
  if (body.decision === 'approve') {
    try {
      if (!approveOverage(user.id, bot.pending_charge_id, bot.meeting_id)) throw conflict('This charge was already decided.');
    } catch (err) {
      if (err instanceof MeteringError) throw new ApiError(402, err.code, `${err.hint} You can process this recording on your device instead.`);
      throw err;
    }
    return { bot: botView(continueAfterOverage(user.id, bot.id, 'approved')) };
  }
  if (!processOverageOnDevice(user.id, bot.pending_charge_id)) throw conflict('This charge was already decided.');
  return { bot: botView(continueAfterOverage(user.id, bot.id, 'on_device')) };
});
