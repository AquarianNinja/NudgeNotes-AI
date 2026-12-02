import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { applyAfterAi, previewAfterAi } from '@/server/services/cs09-text/processing';

type P = { meetingId: string };

/** APP01-F031 optional after-AI stage: preview the changes to the AI notes. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => previewAfterAi(params.meetingId, user.id));

/** Apply as a new draft notes version (recipients keep the published version); undo via the run. */
export const POST = authed<{ notesVersionId: string }, P>({ body: z.object({ notesVersionId: z.string() }) }, async ({ user, params, body }) =>
  applyAfterAi(params.meetingId, user.id, body.notesVersionId),
);
