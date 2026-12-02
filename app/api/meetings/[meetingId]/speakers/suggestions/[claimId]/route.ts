import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { reviewSuggestion } from '@/server/services/cs08-speakers/clues';

type P = { meetingId: string; claimId: string };

/** Review screen decision (APP07-F008): accept (optionally with an edited name) or reject. */
export const POST = authed<{ decision: 'accept' | 'reject'; label?: string | null }, P>(
  { body: z.object({ decision: z.enum(['accept', 'reject']), label: z.string().max(200).nullable().optional() }) },
  async ({ user, params, body }) =>
    reviewSuggestion({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, claimId: params.claimId, decision: body.decision, label: body.label ?? null }),
);
