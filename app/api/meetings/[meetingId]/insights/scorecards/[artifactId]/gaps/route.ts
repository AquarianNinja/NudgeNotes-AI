import { authed } from '@/server/lib/http';
import { sendScorecardGaps } from '@/server/services/cs10-ai/insights';

type P = { meetingId: string; artifactId: string };

/** Gaps feed the Action Center as Suggested Follow-Ups needing review (APP01-F039.2). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => sendScorecardGaps(user.id, params.meetingId, params.artifactId));
