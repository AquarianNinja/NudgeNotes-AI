import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { decideAuthorization } from '@/server/services/cs11-knowledge/mcp/oauth';

/** POST — the signed-in user's consent decision (cookie session + same-origin check via `authed`). */
const Body = z.object({
  requestId: z.string().min(10).max(64),
  approve: z.boolean(),
  scopes: z.array(z.string().max(40)).max(10).optional(),
  enableMcp: z.boolean().optional(),
});

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => decideAuthorization(user.id, body));
