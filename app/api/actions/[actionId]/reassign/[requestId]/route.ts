import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { decideReassignment } from '@/server/services/cs12-actions/reassign';

type P = { actionId: string; requestId: string };
const Body = z.object({ decision: z.enum(['confirm', 'cancel']), authorised: z.boolean().optional() });

/** POST — step 2: confirm (requires `authorised: true`) or cancel. Audited (APP01-F017.2). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => decideReassignment(user.id, params.actionId, params.requestId, body));
