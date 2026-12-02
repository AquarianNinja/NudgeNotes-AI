import { authed } from '@/server/lib/http';
import { revokePersonalToken } from '@/server/services/cs11-knowledge/mcp/credentials';
import { revokeCliToken } from '@/server/services/cs11-knowledge/cli-auth';

type P = { tokenId: string };

/** DELETE ?kind=mcp|cli — revoke a personal token immediately. */
export const DELETE = authed<undefined, P>({}, async ({ req, user, params }) => {
  if (req.nextUrl.searchParams.get('kind') === 'cli') revokeCliToken(user.id, params.tokenId);
  else revokePersonalToken(user.id, params.tokenId);
  return { ok: true };
});
