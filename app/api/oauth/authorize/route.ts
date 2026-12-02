import { NextResponse, type NextRequest } from 'next/server';
import { currentUser } from '@/server/services/cs01-identity/auth';
import { rateLimit } from '@/server/lib/rate-limit';
import { ApiError } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { startAuthorization } from '@/server/services/cs11-knowledge/mcp/oauth';
import { clientIp } from '@/server/services/cs11-knowledge/mcp/http';
import { env } from '@/server/config/env';

/**
 * OAuth 2.1 authorization endpoint (APP01-F077). Validates the request (client, exact redirect URI,
 * PKCE S256, resource, scopes), parks it, then sends the browser to the consent screen — through
 * sign-in first if needed. Invalid client/redirect never redirects back to the requester.
 */
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const base = env().APP_URL.replace(/\/+$/, '');
  try {
    rateLimit(`oauth-authorize:${clientIp(req)}`, 60, 60_000);
    const outcome = await startAuthorization(req.nextUrl.searchParams);
    if (outcome.kind === 'redirect') return NextResponse.redirect(outcome.url, 302);
    if (outcome.kind === 'error_page') {
      const code = outcome.title.startsWith('Unknown') ? 'unknown_client' : 'bad_redirect';
      return NextResponse.redirect(`${base}/oauth/consent?error=${code}`, 302);
    }
    const consent = `/oauth/consent?request=${encodeURIComponent(outcome.requestId)}`;
    const user = await currentUser(req);
    if (!user) return NextResponse.redirect(`${base}/sign-in?next=${encodeURIComponent(consent)}`, 302);
    return NextResponse.redirect(`${base}${consent}`, 302);
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) return NextResponse.redirect(`${base}/oauth/consent?error=rate_limited`, 302);
    log.errorOf('oauth.authorize_failed', err);
    return NextResponse.redirect(`${base}/oauth/consent?error=server_error`, 302);
  }
}
