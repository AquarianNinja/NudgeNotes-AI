import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { convertToAction } from '@/server/services/cs17-personal/convert';
import { createReminder } from '@/server/services/cs17-personal/reminders';

type P = { noteId: string };

/** APP07-F024: convert a private note into a personal reminder, a follow-up, or an individual action. */
const Body = z.discriminatedUnion('to', [
  z.object({ to: z.literal('action'), title: z.string().max(200).nullish(), dueAt: z.number().int().nullish(), dueText: z.string().max(80).nullish() }),
  z.object({ to: z.literal('reminder'), remindAt: z.number().int(), label: z.string().max(140).nullish() }),
  z.object({ to: z.literal('follow_up'), remindAt: z.number().int(), label: z.string().max(140).nullish() }),
]);

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => {
  if (body.to === 'action') {
    const r = convertToAction({ ownerId: user.id, noteId: params.noteId, title: body.title, dueAt: body.dueAt, dueText: body.dueText });
    return { kind: 'action', actionId: r.actionId, title: r.title };
  }
  const r = createReminder({ ownerId: user.id, noteId: params.noteId, kind: body.to, remindAt: body.remindAt, label: body.label });
  return { kind: body.to, reminderId: r.id, remindAt: r.remind_at };
});
