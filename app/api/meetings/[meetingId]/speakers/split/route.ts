import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { splitSpeaker } from '@/server/services/cs08-speakers/merge-split';

type P = { meetingId: string };

/** APP07-F006 split merged voices: move selected lines to a new speaker (tracked edit). */
export const POST = authed<{ speakerId: string; segmentIds: string[]; label?: string | null }, P>(
  { body: z.object({ speakerId: z.string(), segmentIds: z.array(z.string()).min(1).max(1000), label: z.string().max(200).nullable().optional() }) },
  async ({ user, params, body }) =>
    splitSpeaker({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, speakerId: body.speakerId, segmentIds: body.segmentIds, label: body.label ?? null }),
);
