import { authed, notFound } from '@/server/lib/http';
import { getUploadView } from '@/server/services/cs05-processing/uploads';

type P = { uploadId: string };

export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const u = getUploadView(user.id, params.uploadId);
  if (!u) throw notFound('Upload not found');
  return { upload: u };
});
