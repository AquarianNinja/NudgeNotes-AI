import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { useMindNoteVersion } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string; versionId: string };
const Body = z.object({ expectedCurrentVersionId: z.string().nullable() });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  useMindNoteVersion(user.id, params.meetingId, params.versionId, body.expectedCurrentVersionId);
  return { ok: true };
});
