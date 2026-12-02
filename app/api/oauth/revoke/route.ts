import { rateLimit } from '@/server/lib/rate-limit';
import { revokeRequest } from '@/server/services/cs11-knowledge/mcp/oauth';
import { clientIp, oauthFailure, preflight, readForm, CORS } from '@/server/services/cs11-knowledge/mcp/http';

/** RFC 7009 token revocation. Revoking either token of a pair revokes the whole rotation family. */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    rateLimit(`oauth-revoke:${clientIp(req)}`, 60, 60_000);
    await revokeRequest(await readForm(req), req.headers.get('authorization'));
    return new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store', ...CORS } });
  } catch (err) {
    return oauthFailure(err);
  }
}

export function OPTIONS() {
  return preflight();
}
