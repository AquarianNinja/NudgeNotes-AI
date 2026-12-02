import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { recordDraftUse } from '@/server/services/cs12-actions/drafts';

type P = { actionId: string };
const Body = z.object({ how: z.enum(['copy', 'mailto']) });

/** POST — audit an explicit user action on a draft (copied / opened in the user's own mail app). The app never sends it. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => recordDraftUse(user.id, params.actionId, body.how));
