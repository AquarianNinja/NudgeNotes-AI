import { authed } from '@/server/lib/http';
import { resendInvitation } from '@/server/services/cs15-access/grants';

type P = { grantId: string };

/** Resend = new invitation link for the same person; the previous link stops working (APP07-F033.1). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ grant: resendInvitation(user.id, params.grantId) }));
