import { authed, badRequest } from '@/server/lib/http';
import { insightsEstimate } from '@/server/services/cs10-ai/insights';

type P = { meetingId: string };

export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const kind = req.nextUrl.searchParams.get('kind');
  if (kind !== 'infographic' && kind !== 'scorecard') throw badRequest('kind must be infographic or scorecard');
  return insightsEstimate(user.id, params.meetingId, kind, req.nextUrl.searchParams.get('itemId'));
});
