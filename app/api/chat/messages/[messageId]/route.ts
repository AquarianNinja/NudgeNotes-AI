import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteMessage, editMessage } from '@/server/services/cs18-chat/messages';
import { MAX_MESSAGE_CHARS } from '@/server/services/cs18-chat/store';

type P = { messageId: string };

const Body = z.object({ body: z.string().min(1).max(MAX_MESSAGE_CHARS + 100) });

/** Edit your own text message. */
export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => ({ message: editMessage(params.messageId, user.id, body.body) }));

/** Delete your own message (text and attachment are removed; a tombstone remains). */
export const DELETE = authed<undefined, P>({}, async ({ params, user }) => {
  deleteMessage(params.messageId, user.id);
  return { ok: true };
});
