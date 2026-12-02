import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { listReassignments, ownerCandidates, requestReassignment, UNCHANGED_BY_REASSIGNMENT } from '@/server/services/cs12-actions/reassign';

type P = { actionId: string };

/** GET — owner candidates (stable speaker ids) + reassignment history. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({
  candidates: ownerCandidates(user.id, params.actionId),
  history: listReassignments(user.id, params.actionId),
  unchanged: UNCHANGED_BY_REASSIGNMENT,
}));

const Target = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('speaker'), speakerId: z.string().min(1).max(64) }),
  z.object({ kind: z.literal('me') }),
  z.object({ kind: z.literal('person'), name: z.string().trim().min(1).max(80) }),
]);
const Body = z.object({ to: Target, reason: z.string().trim().max(300).nullable().optional() });

/** POST — step 1 of the user-authorised reassignment workflow (APP01-F017.2): creates a pending request; nothing changes yet. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ request: requestReassignment(user.id, params.actionId, body) }));
