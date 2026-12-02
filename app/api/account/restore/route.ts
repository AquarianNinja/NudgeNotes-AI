import { authed } from '@/server/lib/http';
import { restoreAccount } from '@/server/services/cs16-lifecycle/closure';

/** POST /api/account/restore — restore during the 30-day grace period (APP02-F036). */
export const POST = authed({}, async ({ user }) => ({ ok: true, ...restoreAccount(user.id) }));
