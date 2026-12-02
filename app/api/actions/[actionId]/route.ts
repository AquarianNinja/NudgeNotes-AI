import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { actionEvents, editAction, getAction } from '@/server/services/cs12-actions/actions';
import { getDraft } from '@/server/services/cs12-actions/drafts';
import { getActionNote } from '@/server/services/cs12-actions/notes';
import { listReassignments } from '@/server/services/cs12-actions/reassign';
import { CATEGORY_KEYS, type ActionCategory } from '@/components/actions/model';

type P = { actionId: string };

/** GET — full detail: item, evidence, audit history, draft, personal note, reassignment history. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({
  action: getAction(user.id, params.actionId),
  events: actionEvents(user.id, params.actionId),
  draft: getDraft(user.id, params.actionId),
  note: getActionNote(user.id, params.actionId),
  reassignments: listReassignments(user.id, params.actionId),
}));

/** PATCH — edit wording, category or deadline (audited). Owners change only via /reassign (APP01-F017.2). */
const Patch = z
  .object({
    title: z.string().trim().min(1).max(300).optional(),
    detail: z.string().trim().max(4000).nullable().optional(),
    dueAt: z.number().int().nullable().optional(),
    dueText: z.string().trim().max(120).nullable().optional(),
    category: z.enum(CATEGORY_KEYS as [ActionCategory, ...ActionCategory[]]).optional(),
  })
  .strict();
export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({ action: editAction(user.id, params.actionId, body) }));
