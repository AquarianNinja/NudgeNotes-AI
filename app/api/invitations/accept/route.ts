import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { acceptInvitation } from '@/server/services/cs15-access/grants';

const Body = z
  .object({
    token: z.string().max(200).optional(),
    grantId: z.string().max(64).optional(),
    password: z.string().max(200).optional(),
  })
  .refine((b) => !!b.token || !!b.grantId, { message: 'token or grantId required' });

/**
 * Accept an invitation (APP07-F033): the caller must be signed in with the invited email address.
 * Binds the grant to this account; returns where to open the read-only viewer.
 */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const r = acceptInvitation({ user, token: body.token, grantId: body.grantId, password: body.password });
  return { ...r, viewerUrl: `/v/${r.grantId}` };
});
