import { authed, json } from '@/server/lib/http';
import { resolveViewer, viewerHeaders, viewerView } from '@/server/services/cs15-access/viewer';

type P = { shareId: string };

/**
 * Read-only recipient view (APP07-F035): same policy for the web viewer and in-app viewing.
 * Published versions only; private, no-store and never indexed.
 */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const ctx = resolveViewer(params.shareId, user);
  return json({ view: viewerView(ctx, user) }, { headers: viewerHeaders() });
});
