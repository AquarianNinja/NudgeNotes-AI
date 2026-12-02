import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteAnnotation, updateAnnotation } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string; noteId: string };
const Body = z.object({ body: z.string().trim().min(1).max(4000) });

export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  updateAnnotation(user.id, params.meetingId, params.noteId, body.body);
  return { ok: true };
});

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteAnnotation(user.id, params.meetingId, params.noteId);
  return { ok: true };
});
