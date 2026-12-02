import { publicRoute } from '@/server/lib/http';
import { clearSession } from '@/server/services/cs01-identity/auth';

export const POST = publicRoute({}, async () => {
  await clearSession();
  return { ok: true };
});
