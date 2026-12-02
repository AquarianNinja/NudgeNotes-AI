import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { clearDraft, getDraft, saveDraft } from '@/server/services/cs15-access/drafts';
import { validateParts } from '@/server/services/cs15-access/grants';

type P = { meetingId: string };

const Body = z.object({
  recipients: z.array(z.object({ email: z.string().trim().max(320), parts: z.array(z.string().max(32)).max(5).optional() })).max(100),
  parts: z.array(z.string().max(32)).max(5),
  options: z.object({
    expiresAt: z.number().int().nullable(),
    canDownload: z.boolean(),
    canCopy: z.boolean(),
    onlineOnly: z.boolean(),
  }),
});

/** Prepare share preferences while processing (APP07-F033.2). Saved only; nothing is sent. Passwords are never stored in drafts. */
export const PUT = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  saveDraft(m.id, user.id, 'prepared', {
    recipients: body.recipients.map((r) => ({ email: r.email.toLowerCase(), ...(r.parts ? { parts: validateParts(r.parts) } : {}) })),
    parts: validateParts(body.parts),
    options: body.options,
  });
  return { draft: getDraft(m.id, user.id) };
});

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  clearDraft(m.id, user.id);
  return { ok: true };
});
