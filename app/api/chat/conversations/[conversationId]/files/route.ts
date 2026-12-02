import { ApiError, authed, badRequest } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { MAX_FILE_BYTES, uploadChatFile } from '@/server/services/cs18-chat/files';

type P = { conversationId: string };

/**
 * UF-02 Files: small-file upload in one multipart request (no chunking), ≤ 25 MB.
 * Fields: `file` (the file) and `clientMsgId` (idempotency for offline retries).
 */
export const POST = authed<undefined, P>({}, async ({ req, params, user }) => {
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_FILE_BYTES + 512 * 1024) throw new ApiError(413, 'file_too_large', 'Files can be up to 25 MB.');
  rateLimit(`chat-file:${user.id}`, 30, 60 * 60_000);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest('Send the file as multipart form data.');
  }
  const file = form.get('file');
  const clientMsgId = String(form.get('clientMsgId') ?? '');
  if (!(file instanceof File)) throw badRequest('Choose a file to upload.');
  if (file.size > MAX_FILE_BYTES) throw new ApiError(413, 'file_too_large', 'Files can be up to 25 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const r = uploadChatFile({ conversationId: params.conversationId, uploaderId: user.id, clientMsgId, name: file.name || 'file', mime: file.type || 'application/octet-stream', bytes });
  return Response.json({ message: r.message, created: r.created }, { status: r.created ? 201 : 200 });
});
