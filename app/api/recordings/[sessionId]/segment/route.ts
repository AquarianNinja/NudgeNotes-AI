import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { discardSegment, restoreSegment, sessionView } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/** Keep/Discard a very short resumed segment (APP01-F060.1 with APP07-F023). */
const Body = z.object({ action: z.enum(['discard', 'restore']) });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const s = body.action === 'discard' ? discardSegment(user.id, params.sessionId) : restoreSegment(user.id, params.sessionId);
  return { session: sessionView(s, user.id) };
});
