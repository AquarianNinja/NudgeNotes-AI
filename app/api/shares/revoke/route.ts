import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { revokeBatch, revokeExternal, revokeGrants } from '@/server/services/cs15-access/grants';

const Body = z.union([
  z.object({ grantIds: z.array(z.string().max(64)).min(1).max(200) }),
  z.object({ batchId: z.string().max(64) }),
  z.object({ meetingId: z.string().max(64), scope: z.literal('external') }),
]);

/** Revoke individuals or groups (APP07-F033.1). Every id must belong to the caller. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  if ('grantIds' in body) return { revoked: revokeGrants(user.id, body.grantIds) };
  if ('batchId' in body) return { revoked: revokeBatch(user.id, body.batchId) };
  return { revoked: revokeExternal(user.id, body.meetingId) };
});
