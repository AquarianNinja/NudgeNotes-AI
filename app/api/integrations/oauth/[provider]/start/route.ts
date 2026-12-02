import type { NextRequest } from 'next/server';
import { ApiError } from '@/server/lib/http';
import { currentUser } from '@/server/services/cs01-identity/auth';
import { startOAuth } from '@/server/services/cs13-calendar/connections';
import type { ConnectPurpose, OAuthProvider } from '@/server/services/cs13-calendar/providers';

const PROVIDERS = new Set<OAuthProvider>(['google', 'microsoft', 'zoom']);
const PURPOSES = new Set<ConnectPurpose>(['calendar', 'calendar_write', 'docs', 'zoom']);

/**
 * Begin OAuth (full-page navigation). Incremental consent: `purpose=calendar_write` / `docs` asks only
 * for the extra scope on top of what was granted (APP07-F052, APP10-F003, C-11; OQ-27).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const returnTo = sp.get('returnTo');
  const user = await currentUser(req);
  if (!user) return Response.redirect(new URL(`/sign-in?next=${encodeURIComponent('/settings/calendar')}`, req.nextUrl.origin), 302);
  const back = (code: string) => {
    const u = new URL(returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/settings/calendar', req.nextUrl.origin);
    u.searchParams.set('integration', provider);
    u.searchParams.set('status', code);
    return Response.redirect(u, 302);
  };
  if (!PROVIDERS.has(provider as OAuthProvider)) return back('unknown_provider');
  const purpose = (sp.get('purpose') ?? (provider === 'zoom' ? 'zoom' : 'calendar')) as ConnectPurpose;
  if (!PURPOSES.has(purpose)) return back('unknown_purpose');
  try {
    return Response.redirect(startOAuth(user.id, provider as OAuthProvider, purpose, returnTo), 302);
  } catch (err) {
    return back(err instanceof ApiError ? err.code : 'error');
  }
}
