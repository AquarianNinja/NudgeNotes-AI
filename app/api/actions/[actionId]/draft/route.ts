import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { generateDraft, getDraft, saveDraft } from '@/server/services/cs12-actions/drafts';
import { getAction } from '@/server/services/cs12-actions/actions';
import { DRAFT_PURPOSES, type DraftPurpose } from '@/components/actions/model';

type P = { actionId: string };
const PURPOSES = DRAFT_PURPOSES.map((p) => p.value) as [DraftPurpose, ...DraftPurpose[]];

/** Drafts (APP01-F052): always editable, versioned, and NEVER sent by the app. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ draft: getDraft(user.id, params.actionId) }));

const Generate = z.object({ purpose: z.enum(PURPOSES), instructions: z.string().max(2000).nullable().optional(), userApproved: z.boolean().optional() });
export const POST = authed<z.infer<typeof Generate>, P>({ body: Generate }, async ({ user, params, body }) => {
  const draft = await generateDraft(user.id, params.actionId, body);
  return { draft, action: getAction(user.id, params.actionId) };
});

const Save = z.object({ text: z.string().max(20000), purpose: z.enum(PURPOSES).optional(), expectedVersionId: z.string().max(64).nullable().optional() });
export const PUT = authed<z.infer<typeof Save>, P>({ body: Save }, async ({ user, params, body }) => {
  const draft = saveDraft(user.id, params.actionId, body);
  return { draft, action: getAction(user.id, params.actionId) };
});
