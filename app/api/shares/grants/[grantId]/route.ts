import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { revokeGrants, updateGrant } from '@/server/services/cs15-access/grants';
import type { SharePart } from '@/server/services/cs15-access/policy';

type P = { grantId: string };

const Patch = z.object({
  parts: z.array(z.string().max(32)).max(5).optional(),
  canDownload: z.boolean().optional(),
  canCopy: z.boolean().optional(),
  onlineOnly: z.boolean().optional(),
  expiresAt: z.number().int().nullable().optional(),
  password: z.string().max(200).nullable().optional(),
});

/** Modify a recipient's permissions without re-inviting (APP07-F033.1). */
export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({
  grant: updateGrant(user.id, params.grantId, { ...body, parts: body.parts as SharePart[] | undefined }),
}));

/** Revoke one person's access. Emails already sent cannot be recalled. */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => ({ revoked: revokeGrants(user.id, [params.grantId]) }));
