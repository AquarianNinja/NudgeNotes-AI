import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { listMessages, postMessage } from '@/server/services/cs18-chat/messages';
import { MAX_MESSAGE_CHARS } from '@/server/services/cs18-chat/store';

type P = { conversationId: string };

/** Read messages — current members only (404 otherwise). */
export const GET = authed<undefined, P>({}, async ({ req, params, user }) => {
  const sp = req.nextUrl.searchParams;
  const before = Number(sp.get('before') ?? 0) || undefined;
  return listMessages(params.conversationId, user.id, { before, limit: Number(sp.get('limit')) || 60 });
});

const Body = z.object({
  clientMsgId: z.string().min(8).max(64),
  body: z.string().min(1).max(MAX_MESSAGE_CHARS + 100),
  mentions: z.array(z.string().max(64)).max(20).optional(),
});

/** Post — idempotent on clientMsgId (offline send queue retries never duplicate). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => {
  // OQ-53 placeholder spam limit: 60 messages per minute per person.
  rateLimit(`chat-msg:${user.id}`, 60, 60_000);
  const r = postMessage({ conversationId: params.conversationId, senderId: user.id, clientMsgId: body.clientMsgId, body: body.body, mentions: body.mentions });
  return Response.json({ message: r.message, created: r.created }, { status: r.created ? 201 : 200 });
});
