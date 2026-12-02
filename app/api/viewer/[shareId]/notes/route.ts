import { z } from 'zod';
import { authed, json } from '@/server/lib/http';
import { createRecipientNote, listRecipientNotes } from '@/server/services/cs15-access/recipient-notes';
import { resolveViewer, viewerHeaders } from '@/server/services/cs15-access/viewer';
import { assertNotPreview } from '@/server/services/cs15-access/request';

type P = { shareId: string };

/** The recipient's own private notes on a shared meeting (APP07-F035.1, X-07 kind 'recipient_note'). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const ctx = resolveViewer(params.shareId, user);
  assertNotPreview(ctx);
  return json({ notes: listRecipientNotes(user.id, ctx.meeting.id) }, { headers: viewerHeaders() });
});

const Body = z.object({ body: z.string().max(20_000), tMs: z.number().int().min(0).nullable().optional() });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const ctx = resolveViewer(params.shareId, user);
  assertNotPreview(ctx);
  return json({ note: createRecipientNote(user.id, ctx.meeting.id, body) }, { headers: viewerHeaders() });
});
