import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { listPassages, savePassage } from '@/server/services/cs11-knowledge/passages';

/** Saved passages (APP07-F047): GET ?meetingId= lists; POST saves a search hit / transcript excerpt. Owner-only. */
export const GET = authed({}, async ({ req, user }) => ({
  passages: listPassages(user.id, { meetingId: req.nextUrl.searchParams.get('meetingId') ?? undefined }),
}));

const Body = z.object({
  meetingId: z.string().min(1).max(64),
  tMs: z.number().int().min(0).nullable(),
  endMs: z.number().int().min(0).nullable().optional(),
  text: z.string().trim().min(1).max(2000),
  label: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(2000).nullable().optional(),
  segKey: z.string().max(64).nullable().optional(),
  query: z.string().max(200).nullable().optional(),
});
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => ({ passage: savePassage(user.id, body) }));
