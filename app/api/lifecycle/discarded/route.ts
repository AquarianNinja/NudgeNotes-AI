import { authed } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { listDiscarded } from '@/server/services/cs16-lifecycle/deletion';

/** GET — Recently Discarded list (APP01-F060.2). */
export const GET = authed({}, async ({ user }) => ({ meetings: listDiscarded(user.id), retentionDays: getSettings(user.id).recentlyDiscardedDays }));
