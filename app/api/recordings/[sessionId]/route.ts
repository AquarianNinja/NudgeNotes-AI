import { authed } from '@/server/lib/http';
import { getOwnedSession, sessionView } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/** Session detail for the recorder workspace and joined devices (CS-04). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const s = getOwnedSession(params.sessionId, user.id);
  return { session: sessionView(s, user.id) };
});
