import { authed } from '@/server/lib/http';
import { listSharedWithMe } from '@/server/services/cs15-access/grants';

/** In-app "Shared with me" (APP07-F035, C-10). */
export const GET = authed({}, async ({ user }) => listSharedWithMe(user));
