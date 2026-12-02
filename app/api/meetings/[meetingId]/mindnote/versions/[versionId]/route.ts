import { authed } from '@/server/lib/http';
import { getMindNoteVersion } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string; versionId: string };

/** One MindNote version (compare / restore, APP07-F043). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => getMindNoteVersion(user.id, params.meetingId, params.versionId));
