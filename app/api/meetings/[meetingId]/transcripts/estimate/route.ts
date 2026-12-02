import { authed, badRequest } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getEngine } from '@/client/transcription/engines';
import { estimateMeeting } from '@/server/services/cs07-transcription/estimate';

type P = { meetingId: string };

/** APP07-F022: estimate shown before any chargeable re-transcription. */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const engine = req.nextUrl.searchParams.get('engine') ?? '';
  if (!getEngine(engine)) throw badRequest('Unknown engine');
  const est = estimateMeeting(user.id, m.id, engine);
  return { estimate: est, localOnly: !!m.local_only };
});
