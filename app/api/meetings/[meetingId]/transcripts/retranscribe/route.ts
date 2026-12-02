import { z } from 'zod';
import { ApiError, authed, badRequest, forbidden } from '@/server/lib/http';
import { getOwnedMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { getEngine } from '@/client/transcription/engines';
import { estimateMeeting } from '@/server/services/cs07-transcription/estimate';

type P = { meetingId: string };

const Body = z.object({
  engine: z.string().min(3).max(100),
  /** Client-generated id per confirmation: a double click never queues (or charges) twice. */
  requestId: z.string().min(8).max(64),
  /** The user saw the estimate and confirmed it (APP07-F022). */
  approved: z.boolean(),
});

/**
 * APP01-F008: re-transcribe with another engine → a new transcript version (earlier versions stay).
 * Cloud engines queue `transcription.run`; on-device engines answer `{ mode: 'device' }` and the browser runs.
 */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const e = getEngine(body.engine);
  if (!e) throw badRequest('Unknown engine');
  if (e.privacy === 'on_device') return { mode: 'device', engine: e.id };
  if (m.local_only) throw forbidden('This meeting is Local Only, so its audio is never sent to cloud engines.');
  const est = estimateMeeting(user.id, m.id, e.id);
  if (!est.configured) throw new ApiError(409, 'stt_not_configured', est.hint ?? `${e.name} is not configured.`);
  if (!body.approved) throw new ApiError(409, 'needs_approval', 'Confirm the estimate first.', { estimate: est });
  if (est.audioSeconds <= 0) throw new ApiError(409, 'no_audio', 'There is no audio for this meeting yet.');
  const job = enqueue({
    kind: JOB_KINDS.transcribe,
    userId: user.id,
    meetingId: m.id,
    lane: 'transcribe',
    priorityBoost: 5,
    payload: { meetingId: m.id, engine: e.id, reason: 'retranscribe', userApproved: true },
    idempotencyKey: `retranscribe:${m.id}:${e.id}:${body.requestId}`,
  });
  if (['draft', 'ready', 'awaiting_device_transcription', 'failed', 'processing'].includes(m.status)) updateMeeting(m.id, { status: 'transcribing' });
  return { mode: 'cloud', jobId: job.id, estimate: est };
});
