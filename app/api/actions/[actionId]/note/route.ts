import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getActionNote, saveActionNote } from '@/server/services/cs12-actions/notes';

type P = { actionId: string };

/** Personal note on an action (personal_notes kind `action_note`, owner-only — X-07). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ note: getActionNote(user.id, params.actionId) }));

const Body = z.object({ body: z.string().max(10000) });
export const PUT = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ note: saveActionNote(user.id, params.actionId, body.body) }));
