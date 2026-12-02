import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { renameLine } from '@/server/services/cs08-speakers/rename';

type P = { meetingId: string; segmentId: string };

/** APP01-F017.1 "this line only": a tracked transcript edit version attributing one line to the named speaker. */
export const PATCH = authed<{ label: string; expectedVersionId?: string }, P>(
  { body: z.object({ label: z.string().max(200), expectedVersionId: z.string().optional() }) },
  async ({ user, params, body }) =>
    renameLine({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, segmentId: params.segmentId, label: body.label, expectedVersionId: body.expectedVersionId }),
);
