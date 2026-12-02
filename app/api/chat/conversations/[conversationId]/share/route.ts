import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { shareIntoConversation } from '@/server/services/cs18-chat/share';

type P = { conversationId: string };

/**
 * Share meeting content into a chat or Meeting Room (UF-02 → APP07-F032/F033). Always via the CS-15
 * access policy; owner-only; per-part; requires `confirmed: true`.
 */
const Body = z.object({
  meetingId: z.string().max(64),
  parts: z.array(z.enum(['summary', 'notes', 'actions', 'transcript', 'audio'])).min(1).max(5),
  confirmed: z.boolean(),
  clientMsgId: z.string().min(8).max(64),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => {
  const r = shareIntoConversation({ ownerId: user.id, conversationId: params.conversationId, ...body });
  return Response.json({ message: r.message, created: r.created, deferredParts: r.deferredParts }, { status: r.created ? 201 : 200 });
});
