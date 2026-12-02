import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { revokePublicLink, updatePublicLink } from '@/server/services/cs15-access/links';

type P = { linkId: string };

const Patch = z.object({
  password: z.string().max(200).nullable().optional(),
  expiresAt: z.number().int().nullable().optional(),
});

/** Password (APP08-F002) and expiry. Neither ever widens what the link shows. */
export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({ link: updatePublicLink(user.id, params.linkId, body) }));

/** Turn the public link off. Invited people keep their access. */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  revokePublicLink(user.id, params.linkId);
  return { ok: true };
});
