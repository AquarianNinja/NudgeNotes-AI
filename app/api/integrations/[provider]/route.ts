import { authed, badRequest, notFound } from '@/server/lib/http';
import { disconnect } from '@/server/services/cs13-calendar/connections';
import type { OAuthProvider } from '@/server/services/cs13-calendar/providers';

/** Disconnect Google / Microsoft / Zoom. Revokes the token where the provider supports it; synced events are removed. */
export const DELETE = authed<undefined, { provider: string }>({}, async ({ user, params }) => {
  if (!['google', 'microsoft', 'zoom'].includes(params.provider)) throw badRequest('Unknown integration');
  const removed = await disconnect(user.id, params.provider as OAuthProvider);
  if (!removed) throw notFound('Not connected');
  return { ok: true };
});
