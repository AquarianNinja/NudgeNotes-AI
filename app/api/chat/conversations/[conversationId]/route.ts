import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { conversationDetail, renameConversation } from '@/server/services/cs18-chat/conversations';

type P = { conversationId: string };

/** Conversation detail (members, room meeting card). Non-members → 404. */
export const GET = authed<undefined, P>({}, async ({ params, user }) => conversationDetail(params.conversationId, user.id));

const Body = z.object({ title: z.string().min(1).max(120) });

export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => {
  renameConversation({ actorId: user.id, conversationId: params.conversationId, title: body.title });
  return { ok: true };
});
