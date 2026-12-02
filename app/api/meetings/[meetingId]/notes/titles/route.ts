import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { applyTitle, titleSuggestionsFor } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };
const Body = z.object({ title: z.string().trim().min(1).max(200) });

/** APP07-F045 title suggestions (produced inside the notes call; never a separate cloud call). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  return { titleSource: m.title_source, suggestions: titleSuggestionsFor(m.id) };
});

/** Apply a suggestion: the owner's choice becomes a user title. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = applyTitle(user.id, params.meetingId, body.title);
  return { title: m.title, titleSource: m.title_source, rowVersion: m.row_version };
});
