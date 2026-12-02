import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createAnnotation } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string };
const Body = z.object({ nodeId: z.string().max(80), body: z.string().trim().min(1).max(4000) });

/** Private owner annotations (personal_notes kind mindnote_annotation, X-07). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  annotation: createAnnotation(user.id, params.meetingId, body.nodeId, body.body),
}));
