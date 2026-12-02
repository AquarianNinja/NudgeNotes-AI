import { cookies } from 'next/headers';
import { z } from 'zod';
import { json, publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { env } from '@/server/config/env';
import { SHARING_LIMITS } from '@/server/services/cs15-access/config';
import { unlockPublicLink } from '@/server/services/cs15-access/links';
import { unlockCookieName } from '@/server/services/cs15-access/passwords';
import { clientKey } from '@/server/services/cs15-access/request';
import { viewerHeaders } from '@/server/services/cs15-access/viewer';

type P = { token: string };

const Body = z.object({ password: z.string().max(200) });

/**
 * APP08-F002: check a public-link password (per-link lockout + per-IP limit). On success sets an httpOnly
 * cookie holding a signed proof bound to this link address and password version. It unlocks the summary only.
 */
export const POST = publicRoute<z.infer<typeof Body>, P>({ body: Body }, async ({ req, params, body }) => {
  rateLimit(`public-unlock:${clientKey(req.headers)}`, SHARING_LIMITS.unlockAttemptsPerMinute, 60_000);
  const unlock = unlockPublicLink(params.token, body.password);
  (await cookies()).set(unlockCookieName(params.token), unlock.value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env().NODE_ENV === 'production',
    path: '/',
    maxAge: unlock.maxAgeSec,
  });
  return json({ ok: true }, { headers: viewerHeaders() });
});
