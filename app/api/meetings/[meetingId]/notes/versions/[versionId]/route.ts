import { authed } from '@/server/lib/http';
import { getNotesVersion } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string; versionId: string };

/** One notes version for compare / restore (APP07-F043). Owner only. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => getNotesVersion(user.id, params.meetingId, params.versionId));
