import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createPersonalToken } from '@/server/services/cs11-knowledge/mcp/credentials';
import { createCliToken } from '@/server/services/cs11-knowledge/cli-auth';

/**
 * POST — create a personal token. `kind: 'mcp'` for local AI tools (APP01-F077), `kind: 'cli'` for the
 * command-line tool (APP01-F076). The plaintext is returned exactly once; only a hash is stored.
 */
const Body = z.object({
  kind: z.enum(['mcp', 'cli']),
  name: z.string().trim().min(1).max(60),
  scopes: z.array(z.string().max(40)).min(1).max(10),
  expiresInDays: z.union([z.literal(30), z.literal(90), z.literal(365), z.null()]),
});

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const { token, view } = body.kind === 'mcp' ? createPersonalToken(user.id, body) : createCliToken(user.id, body);
  return Response.json({ token, view }, { headers: { 'Cache-Control': 'no-store' } });
});
