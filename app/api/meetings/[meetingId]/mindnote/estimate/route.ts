import { authed } from '@/server/lib/http';
import { mindNoteEstimate } from '@/server/services/cs10-ai/mindnote';

type P = { meetingId: string };

/** UF-01 cost transparency: estimate before generating. */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => mindNoteEstimate(user.id, params.meetingId, req.nextUrl.searchParams.get('templateId')));
