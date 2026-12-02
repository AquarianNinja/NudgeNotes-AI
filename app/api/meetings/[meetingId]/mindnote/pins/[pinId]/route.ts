import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deletePin, updatePin } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string; pinId: string };
const Body = z.object({
  label: z.string().max(80).nullable().optional(),
  category: z.string().max(40).nullable().optional(),
  note: z.string().max(4000).nullable().optional(),
});

export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ pin: updatePin(user.id, params.meetingId, params.pinId, body) }));

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deletePin(user.id, params.meetingId, params.pinId);
  return { ok: true };
});
