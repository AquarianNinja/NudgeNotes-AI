import { authed } from '@/server/lib/http';
import { rotatePublicLink } from '@/server/services/cs15-access/links';

type P = { linkId: string };

/** New address for the same audience; the old address stops working immediately (APP07-F033.1). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ link: rotatePublicLink(user.id, params.linkId) }));
