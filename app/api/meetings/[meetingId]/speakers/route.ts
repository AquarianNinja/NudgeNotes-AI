import { authed } from '@/server/lib/http';
import { speakersOverview } from '@/server/services/cs08-speakers/overview';

type P = { meetingId: string };

/** Speakers tab view model (APP01-F016, APP07-F008 review, APP07-F011 warning, APP07-F014 plan). Owner only. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => speakersOverview(params.meetingId, user.id));
