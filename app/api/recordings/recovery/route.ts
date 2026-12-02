import { authed } from '@/server/lib/http';
import { serverRecoveryItems } from '@/server/services/cs05-processing/recovery';

/** Recovery & Continuity Center (APP01-F007.6): recordings whose device stopped reporting. */
export const GET = authed({}, async ({ user }) => ({ items: serverRecoveryItems(user.id) }));
