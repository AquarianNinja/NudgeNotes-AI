import { authed } from '@/server/lib/http';
import { issueJoinCode, revokeJoinCode } from '@/server/services/cs04-capture/join-codes';

type P = { sessionId: string };

/** Join code + QR for another device to join as a microphone channel (APP01-F058 web, APP07-F018). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => issueJoinCode(user.id, params.sessionId));

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  revokeJoinCode(user.id, params.sessionId);
  return { ok: true };
});
