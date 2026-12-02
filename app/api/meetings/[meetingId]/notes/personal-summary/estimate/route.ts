import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { personalSummaryEstimate } from '@/server/services/cs10-ai/personal-summary';

type P = { meetingId: string };
const Body = z.object({ thoughtIds: z.array(z.string()).min(1).max(100) });

/** Estimate for a Private Personal Summary from the selected thoughts (no AI call). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => personalSummaryEstimate(user.id, params.meetingId, body.thoughtIds));
