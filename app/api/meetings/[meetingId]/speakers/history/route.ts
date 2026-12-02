import { authed } from '@/server/lib/http';
import { labelHistory } from '@/server/services/cs08-speakers/rename';

type P = { meetingId: string };

/** Correction history (APP01-F017.2). Owner only. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ events: labelHistory(params.meetingId, user.id) }));
