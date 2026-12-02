import { authed } from '@/server/lib/http';
import { completeImportUpload, importView } from '@/server/services/cs06-media/imports';

type P = { importId: string };

/** Every chunk arrived → one meeting is created and `media.import` is queued (idempotent). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const res = completeImportUpload(params.importId, user.id);
  return { meetingId: res.meetingId, jobId: res.jobId, import: importView(res.import) };
});
