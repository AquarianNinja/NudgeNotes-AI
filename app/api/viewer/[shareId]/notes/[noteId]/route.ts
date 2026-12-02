import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteRecipientNote, updateRecipientNote } from '@/server/services/cs15-access/recipient-notes';
import { resolveViewer } from '@/server/services/cs15-access/viewer';
import { assertNotPreview } from '@/server/services/cs15-access/request';

type P = { shareId: string; noteId: string };

const Body = z.object({ body: z.string().max(20_000) });

/** Edit or delete one of the recipient's own notes; requires current access (APP07-F035.1). */
export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const ctx = resolveViewer(params.shareId, user);
  assertNotPreview(ctx);
  return { note: updateRecipientNote(user.id, ctx.meeting.id, params.noteId, body.body) };
});

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  const ctx = resolveViewer(params.shareId, user);
  assertNotPreview(ctx);
  deleteRecipientNote(user.id, ctx.meeting.id, params.noteId);
  return { ok: true };
});
