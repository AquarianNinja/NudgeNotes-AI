import { z } from 'zod';
import { ApiError, authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { listAssets } from '@/server/services/cs03-storage/media-store';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { createEnhancementRuns, ENHANCEMENT_MODES } from '@/server/services/cs06-media/enhance';

type P = { meetingId: string };

const Body = z.object({
  mode: z.enum(ENHANCEMENT_MODES),
  /** Omit to enhance every channel. */
  channelId: z.string().max(64).nullable().optional(),
  requestId: z.string().min(8).max(64),
});

/** APP09-F001: create an enhanced version (original always kept). Runs on this server; no credits used. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const canon = listAssets(m.id, ['canonical']);
  if (!canon.length) throw new ApiError(409, 'no_audio', 'There is no converted audio for this meeting yet.');
  const channels = body.channelId ? [body.channelId] : [...new Set(canon.map((a) => a.channel_id))];
  const ids = createEnhancementRuns(m.id, user.id, body.mode, channels);
  if (!ids.length) throw new ApiError(404, 'not_found', 'That channel has no audio.');
  const job = enqueue({
    kind: JOB_KINDS.enhanceAudio,
    userId: user.id,
    meetingId: m.id,
    lane: 'media',
    payload: { meetingId: m.id, enhancementIds: ids },
    idempotencyKey: `enhance:${m.id}:${body.requestId}`,
  });
  return { jobId: job.id, enhancementIds: ids };
});
