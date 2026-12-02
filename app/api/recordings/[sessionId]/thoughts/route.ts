import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { addSessionThought, listSessionThoughts } from '@/server/services/cs04-capture/thoughts';

type P = { sessionId: string };

/** In-recorder My Thoughts (X-07 personal-notes store, kind my_thought, timestamped). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ thoughts: listSessionThoughts(user.id, params.sessionId) }));

const Body = z.object({
  body: z.string().min(1).max(20_000),
  tMs: z.number().min(0).nullable().optional(),
  clientId: z.string().max(64).nullable().optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  thought: addSessionThought({ userId: user.id, sessionId: params.sessionId, body: body.body, tMs: body.tMs, clientId: body.clientId }),
}));
