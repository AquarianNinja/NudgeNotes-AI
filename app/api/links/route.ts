import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createPublicLink } from '@/server/services/cs15-access/links';

const Body = z.object({
  meetingId: z.string().max(64),
  password: z.string().max(200).nullable().optional(),
  expiresAt: z.number().int().nullable().optional(),
  /** Opt-in must be explicit (APP07-F031). */
  confirmed: z.literal(true),
});

/** Create the meeting's public link — anonymous, summary only (APP07-F031). */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => ({
  link: createPublicLink(user.id, body.meetingId, { password: body.password ?? null, expiresAt: body.expiresAt ?? null }),
}));
