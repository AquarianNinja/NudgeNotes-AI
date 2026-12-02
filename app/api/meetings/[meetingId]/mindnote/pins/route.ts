import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createPin } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string };
const Body = z.object({
  nodeId: z.string().max(80),
  label: z.string().max(80).nullable().optional(),
  category: z.string().max(40).nullable().optional(),
  note: z.string().max(4000).nullable().optional(),
});

/** UF-01.1 Pins (owner-only Anchors, X-06). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ pin: createPin(user.id, params.meetingId, body) }));
