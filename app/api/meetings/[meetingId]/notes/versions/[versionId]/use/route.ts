import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { useNotesVersion } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string; versionId: string };
const Body = z.object({ expectedCurrentVersionId: z.string().nullable() });

/** Switch to a pending regenerated version (explicit choice; the edited version stays in history). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  useNotesVersion(user.id, params.meetingId, params.versionId, body.expectedCurrentVersionId);
  return { ok: true };
});
