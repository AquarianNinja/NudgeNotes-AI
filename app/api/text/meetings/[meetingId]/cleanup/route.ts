import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { applyCleanup, previewCleanup } from '@/server/services/cs09-text/cleanup';
import { currentTranscriptVersionId } from '@/server/services/cs09-text/derive';
import { publish } from '@/server/lib/events';

type P = { meetingId: string };

const Body = z.object({
  mode: z.enum(['verbatim', 'standard', 'professional']),
  tone: z.enum(['neutral', 'formal', 'friendly', 'concise']).default('neutral'),
  /** false = before/after comparison only. */
  apply: z.boolean().default(false),
  fromVersionId: z.string().optional(),
});

/** APP01-F034 on-device clean-up: preview (before/after) or create a new version. Never calls the cloud. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  if (!body.apply) return previewCleanup(m.id, user.id, body.mode, body.tone, body.fromVersionId);
  const from = body.fromVersionId ?? currentTranscriptVersionId(m.id);
  if (!from) throw badRequest('This meeting has no transcript yet.');
  const r = applyCleanup({ meetingId: m.id, ownerId: user.id, actorId: user.id, mode: body.mode, tone: body.tone, fromVersionId: from, expectCurrent: true });
  if (r.versionId) publish(user.id, 'meeting.updated', { meetingId: m.id, fields: ['transcript'] });
  return r;
});
