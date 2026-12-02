import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { cancelReminder, completeReminder } from '@/server/services/cs17-personal/reminders';

type P = { reminderId: string };

const Body = z.object({ action: z.literal('done') });

/** Mark a reminder / follow-up done (APP07-F024). */
export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user }) => {
  completeReminder(params.reminderId, user.id);
  return { ok: true };
});

/** Cancel a scheduled reminder (removes its schedule). */
export const DELETE = authed<undefined, P>({}, async ({ params, user }) => {
  cancelReminder(params.reminderId, user.id);
  return { ok: true };
});
