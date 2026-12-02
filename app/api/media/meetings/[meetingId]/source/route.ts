import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { enhancementView, notifyMedia, setTranscriptionSource } from '@/server/services/cs06-media/enhance';

type P = { meetingId: string };
const Body = z.object({ source: z.enum(['auto', 'original', 'enhanced']) });

/** APP09-F001 smart transcription-source choice: Automatic (recommended), Original or Enhanced. */
export const PUT = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  setTranscriptionSource(m.id, body.source);
  notifyMedia(user.id, m.id);
  return { ok: true, enhancement: enhancementView(m.id) };
});
