import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { previewShare } from '@/server/services/cs15-access/grants';
import type { SharePart } from '@/server/services/cs15-access/policy';

type P = { meetingId: string };

const Body = z.object({
  recipients: z
    .array(z.object({ email: z.string().trim().max(320), parts: z.array(z.string().max(32)).max(5).optional() }))
    .min(1)
    .max(100),
  parts: z.array(z.string().max(32)).max(5),
});

/** Review before sending (APP07-F033): internal/external, blocked reasons, existing access, deferred parts. Sends nothing. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) =>
  previewShare({
    ownerId: user.id,
    meetingId: params.meetingId,
    recipients: body.recipients.map((r) => ({ email: r.email, parts: r.parts as SharePart[] | undefined })),
    parts: body.parts as SharePart[],
  }),
);
