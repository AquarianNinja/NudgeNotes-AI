import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { reprocessMeeting } from '@/server/services/cs09-text/processing';

type P = { meetingId: string };

/** APP01-F031: rules changed → re-apply before-AI replacements; optionally regenerate notes (metered by CS-10). */
export const POST = authed<{ regenerateNotes?: boolean }, P>({ body: z.object({ regenerateNotes: z.boolean().optional() }) }, async ({ user, params, body }) =>
  reprocessMeeting(params.meetingId, user.id, { regenerateNotes: !!body.regenerateNotes }),
);
