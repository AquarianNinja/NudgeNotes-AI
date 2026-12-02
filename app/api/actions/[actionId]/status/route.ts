import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { transitionAction } from '@/server/services/cs12-actions/actions';
import { MACHINES } from '@/lib/states';

type P = { actionId: string };
const STATES = Object.keys(MACHINES.action.states) as [string, ...string[]];
const Body = z.object({ to: z.enum(STATES), reason: z.string().trim().max(200).nullable().optional() });

/** POST — status change validated by the `action` state machine (X-05) and audited (APP01-F052). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ action: transitionAction(user.id, params.actionId, body.to, body.reason) }));
