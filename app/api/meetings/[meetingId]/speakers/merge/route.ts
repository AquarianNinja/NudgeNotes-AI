import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { mergeSpeakers } from '@/server/services/cs08-speakers/merge-split';

type P = { meetingId: string };

/** APP07-F006 merge duplicate speakers (tracked edit). */
export const POST = authed<{ sourceId: string; targetId: string }, P>(
  { body: z.object({ sourceId: z.string(), targetId: z.string() }) },
  async ({ user, params, body }) => mergeSpeakers({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, sourceId: body.sourceId, targetId: body.targetId }),
);
