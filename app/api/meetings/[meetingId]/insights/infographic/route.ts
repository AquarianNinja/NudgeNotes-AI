import { authed } from '@/server/lib/http';
import { requestInfographic } from '@/server/services/cs10-ai/insights';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { meetingId: string };

/** One-tap infographic (APP13-F002). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ job: toJobDTO(requestInfographic(user.id, params.meetingId)) }));
