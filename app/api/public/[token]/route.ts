import { json, publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { SHARING_LIMITS } from '@/server/services/cs15-access/config';
import { resolvePublicLink } from '@/server/services/cs15-access/links';
import { unlockCookieName } from '@/server/services/cs15-access/passwords';
import { clientKey } from '@/server/services/cs15-access/request';
import { viewerHeaders } from '@/server/services/cs15-access/viewer';

type P = { token: string };

/** Anonymous public summary (APP07-F031): summary only, rate limited, no-store, never indexed. */
export const GET = publicRoute<undefined, P>({}, async ({ req, params }) => {
  rateLimit(`public-view:${clientKey(req.headers)}`, SHARING_LIMITS.publicViewsPerMinute, 60_000);
  const unlock = req.cookies.get(unlockCookieName(params.token))?.value ?? null;
  const r = resolvePublicLink(params.token, unlock, { countView: true });
  return json(r, { status: r.state === 'unavailable' ? 404 : r.state === 'password_required' ? 401 : 200, headers: viewerHeaders() });
});
