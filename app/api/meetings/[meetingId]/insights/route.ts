import { authed } from '@/server/lib/http';
import { insightsView } from '@/server/services/cs10-ai/insights';

type P = { meetingId: string };

/** Checklist scorecards (APP01-F039.2) and the infographic (APP13-F002) for a meeting. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => insightsView(user.id, params.meetingId));
