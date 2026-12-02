import { authed } from '@/server/lib/http';
import { getOwnedUpload, uploadView } from '@/server/services/cs06-media/uploads';

type P = { uploadId: string };

/** Resume support: which chunks are still missing. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ upload: uploadView(getOwnedUpload(params.uploadId, user.id)) }));
