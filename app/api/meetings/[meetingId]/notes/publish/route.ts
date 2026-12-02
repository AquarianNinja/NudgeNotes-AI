import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { publishNotes } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };
const Body = z.object({ versionId: z.string() });

/** Publish a version: recipients only ever see the published notes (APP07-F043, X-11). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  publishNotes(user.id, params.meetingId, body.versionId);
  return { ok: true };
});
