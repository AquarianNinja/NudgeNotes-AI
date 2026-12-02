import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { shareMeetingParts, type SharePart } from '@/server/services/cs15-access/policy';
import { shareOverview } from '@/server/services/cs15-access/overview';

type P = { meetingId: string };

/** Owner's central access view for one meeting (APP07-F033.1). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => shareOverview(user, params.meetingId));

const Part = z.string().max(32);
const Body = z.object({
  recipients: z
    .array(z.object({ email: z.string().trim().max(320), parts: z.array(Part).max(5).optional() }))
    .min(1)
    .max(100),
  parts: z.array(Part).max(5),
  options: z
    .object({
      expiresAt: z.number().int().nullable().optional(),
      canDownload: z.boolean().optional(),
      canCopy: z.boolean().optional(),
      onlineOnly: z.boolean().optional(),
      password: z.string().max(200).nullable().optional(),
    })
    .optional(),
  /** Must be literally true: the owner tapped Share after reviewing (APP07-F033). */
  confirmed: z.boolean(),
});

/** Confirm a share from the share sheet. Sends invitations only now (APP07-F033.2). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const result = shareMeetingParts({
    ownerId: user.id,
    meetingId: params.meetingId,
    recipients: body.recipients.map((r) => ({ email: r.email, parts: r.parts as SharePart[] | undefined })),
    parts: body.parts as SharePart[],
    source: 'invitation',
    confirmed: body.confirmed,
    options: body.options,
  });
  return { result, overview: shareOverview(user, params.meetingId) };
});
