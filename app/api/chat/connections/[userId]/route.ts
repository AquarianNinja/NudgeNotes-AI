import { authed } from '@/server/lib/http';
import { removeConnection } from '@/server/services/cs18-chat/connections';

type P = { userId: string };

/** Remove a connection (no notification is sent). Existing chats stay readable; DMs can no longer be posted to. */
export const DELETE = authed<undefined, P>({}, async ({ params, user }) => {
  removeConnection(user.id, params.userId);
  return { ok: true };
});
