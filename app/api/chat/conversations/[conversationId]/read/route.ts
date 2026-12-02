import { authed } from '@/server/lib/http';
import { markRead } from '@/server/services/cs18-chat/conversations';

type P = { conversationId: string };

export const POST = authed<undefined, P>({}, async ({ params, user }) => {
  markRead(params.conversationId, user.id);
  return { ok: true };
});
