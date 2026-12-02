import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { saveUploadedAudio } from '@/server/services/cs05-processing/recovery';
import { sessionView } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/** Recovery & Continuity Center: keep what reached the server when the recording device is gone (APP01-F007.4/.6). */
const Body = z.object({ action: z.literal('save_uploaded') });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params }) => {
  const s = saveUploadedAudio(user.id, params.sessionId);
  return { session: sessionView(s, user.id) };
});
