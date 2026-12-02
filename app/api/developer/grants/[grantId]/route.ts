import { authed } from '@/server/lib/http';
import { revokeGrant } from '@/server/services/cs11-knowledge/mcp/oauth';

type P = { grantId: string };

/** DELETE — one-tap disconnect of a connected AI tool: revokes the grant and every token issued under it (APP01-F077.1). */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  revokeGrant(user.id, params.grantId);
  return { ok: true };
});
