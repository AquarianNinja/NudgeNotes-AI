import { rateLimit } from '@/server/lib/rate-limit';
import { tokenRequest } from '@/server/services/cs11-knowledge/mcp/oauth';
import { clientIp, oauthFailure, oauthJson, preflight, readForm } from '@/server/services/cs11-knowledge/mcp/http';

/** OAuth 2.1 token endpoint: authorization_code (+PKCE S256) and rotating refresh_token grants (APP01-F077). */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    rateLimit(`oauth-token:${clientIp(req)}`, 60, 60_000);
    const form = await readForm(req);
    return oauthJson(await tokenRequest(form, req.headers.get('authorization')));
  } catch (err) {
    return oauthFailure(err);
  }
}

export function OPTIONS() {
  return preflight();
}
