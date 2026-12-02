import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { reconfirmConsent, sessionView } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/** Re-confirm consent on an existing session (wording changed, or retry after a failed start — APP07-F016, APP01-F055.1). */
const Body = z.object({ wordingVersion: z.string().min(1).max(64) });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const s = reconfirmConsent(user.id, params.sessionId, body.wordingVersion);
  return { session: sessionView(s, user.id) };
});
