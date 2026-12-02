import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { requestScorecard } from '@/server/services/cs10-ai/insights';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { meetingId: string };
const Body = z.object({ itemId: z.string() });

/** Run a checklist scorecard (meeting coverage only; never person scoring). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ job: toJobDTO(requestScorecard(user.id, params.meetingId, body.itemId)) }));
