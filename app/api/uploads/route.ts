import { authed } from '@/server/lib/http';
import { listUploads } from '@/server/services/cs05-processing/uploads';

/** Server view of recording uploads: Queued / Uploading / Uploaded / Verified / Upload Failed (APP01-F007.3, F007.6). */
export const GET = authed({}, async ({ req, user }) => ({
  uploads: listUploads(user.id, { activeOnly: req.nextUrl.searchParams.get('active') === '1', limit: 50 }),
}));
