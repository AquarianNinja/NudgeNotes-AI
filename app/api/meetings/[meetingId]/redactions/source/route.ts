import { authed } from '@/server/lib/http';
import { studioSource } from '@/server/services/cs14-consent-privacy/redaction/studio';

type P = { meetingId: string };

/** GET — transcript lines + audio info for the Redaction Studio (owner only). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => studioSource(user.id, params.meetingId));
