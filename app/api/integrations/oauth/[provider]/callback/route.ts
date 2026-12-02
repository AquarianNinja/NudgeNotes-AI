import type { NextRequest } from 'next/server';
import { currentUser } from '@/server/services/cs01-identity/auth';
import { completeOAuth } from '@/server/services/cs13-calendar/connections';
import { syncUserCalendars } from '@/server/services/cs13-calendar/sync';
import { ensureCalendarSync } from '@/server/services/cs13-calendar/jobs';
import { planAutoJoin } from '@/server/services/cs13-bot/planner';
import type { OAuthProvider } from '@/server/services/cs13-calendar/providers';
import { log } from '@/server/lib/log';

/** OAuth redirect target. State is single-use and bound to the signed-in user (CSRF). */
export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const user = await currentUser(req);
  if (!user) return Response.redirect(new URL('/sign-in?next=/settings/calendar', req.nextUrl.origin), 302);
  if (!['google', 'microsoft', 'zoom'].includes(provider)) return Response.redirect(new URL('/settings/calendar?status=unknown_provider', req.nextUrl.origin), 302);
  const sp = req.nextUrl.searchParams;
  const result = await completeOAuth(user.id, provider as OAuthProvider, {
    state: sp.get('state'),
    code: sp.get('code'),
    error: sp.get('error'),
    errorDescription: sp.get('error_description'),
  });
  if (result.ok && provider !== 'zoom') {
    try {
      await syncUserCalendars(user.id);
      planAutoJoin(user.id);
      ensureCalendarSync(user.id, Date.now() + 10 * 60_000);
    } catch (err) {
      log.errorOf('integration.first_sync_failed', err, { userId: user.id });
    }
  }
  const back = new URL(result.returnTo, req.nextUrl.origin);
  back.searchParams.set('integration', provider);
  back.searchParams.set('status', result.code);
  return Response.redirect(back, 302);
}
