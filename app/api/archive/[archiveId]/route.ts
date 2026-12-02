import { authed, notFound } from '@/server/lib/http';
import { archiveView, getArchive } from '@/server/services/cs16-lifecycle/archive';

type P = { archiveId: string };

/** GET — archive status and job progress (APP01-F023.3). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const a = getArchive(params.archiveId);
  if (!a || a.owner_id !== user.id) throw notFound('Archive not found');
  return { archive: archiveView(a) };
});
