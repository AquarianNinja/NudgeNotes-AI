import { authed } from '@/server/lib/http';
import { archiveDownload } from '@/server/services/cs16-lifecycle/archive';
import { audit } from '@/server/services/cs16-lifecycle/audit';
import { fileResponse } from '@/server/services/cs16-lifecycle/http-files';

type P = { archiveId: string };

/** GET — download a ready archive (owner only, never cached). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const f = archiveDownload(user.id, params.archiveId);
  audit({ userId: user.id, action: 'archive.downloaded', targetKind: 'archive', targetId: params.archiveId });
  return fileResponse({ path: f.path, mime: 'application/zip', filename: f.filename });
});
