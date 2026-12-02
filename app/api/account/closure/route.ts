import { authed } from '@/server/lib/http';
import { closureStatus } from '@/server/services/cs16-lifecycle/closure';

/** GET — account closure status (APP02-F036): grace period and whether restore is possible. */
export const GET = authed({}, async ({ user }) => closureStatus(user.id));
