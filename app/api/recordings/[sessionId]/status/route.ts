import { authed } from '@/server/lib/http';
import { sessionUploadStatus } from '@/server/services/cs04-capture/chunks';

type P = { sessionId: string };

/** Which chunks the server holds per channel — devices resume uploads from here (APP01-F007.3, F007.6). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => sessionUploadStatus(user.id, params.sessionId));
