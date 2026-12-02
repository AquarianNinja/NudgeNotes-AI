import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { personalSummaryView, requestPersonalSummary } from '@/server/services/cs10-ai/personal-summary';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { meetingId: string };
const Body = z.object({ thoughtIds: z.array(z.string()).min(1).max(100) });

/** APP07-F042 owner-only Private Personal Summary (stored in the Office Diary). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => personalSummaryView(user.id, params.meetingId));

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  job: toJobDTO(requestPersonalSummary(user.id, params.meetingId, body.thoughtIds)),
}));
