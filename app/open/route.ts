import type { NextRequest } from 'next/server';
import { resolveDeeplink } from '@/server/services/cs19-integrations/deeplinks';

/**
 * APP01-F078.1 navigation deeplinks: /open?target=web+nudge:meeting/<id> (registered protocol
 * handler) → in-app URL. Navigation only — never performs an action (action links are Later).
 * Pages behind the redirect still require sign-in as usual.
 */
export async function GET(req: NextRequest) {
  const target = req.nextUrl.searchParams.get('target') ?? req.nextUrl.searchParams.get('url');
  return Response.redirect(new URL(resolveDeeplink(target), req.nextUrl.origin), 302);
}
