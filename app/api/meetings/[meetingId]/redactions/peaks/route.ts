import { authed } from '@/server/lib/http';
import { studioPeaks } from '@/server/services/cs14-consent-privacy/redaction/studio';

type P = { meetingId: string };

/** GET — waveform peaks (stored or computed once and cached by content hash). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => studioPeaks(user.id, params.meetingId));
