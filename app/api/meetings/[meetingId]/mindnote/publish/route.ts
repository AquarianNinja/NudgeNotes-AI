import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { publishMindNote } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string };
const Body = z.object({ versionId: z.string() });

/** Read-only sharing hook: only a published MindNote version can ever be shared (private by default). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  publishMindNote(user.id, params.meetingId, body.versionId);
  return { ok: true };
});
