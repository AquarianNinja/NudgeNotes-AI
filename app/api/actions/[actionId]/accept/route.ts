import { authed } from '@/server/lib/http';
import { acceptAction } from '@/server/services/cs12-actions/actions';

type P = { actionId: string };

/** POST — explicit acceptance of a commitment. Mentions are never accepted automatically (APP01-F052). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ action: acceptAction(user.id, params.actionId) }));
