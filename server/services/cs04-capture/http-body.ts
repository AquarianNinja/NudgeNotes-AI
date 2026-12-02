import 'server-only';
import { ApiError } from '@/server/lib/http';

/** Read a raw request body with a hard size limit (never buffers more than `max` bytes). */
export async function readRawBody(req: Request, max: number, tooLargeMessage = 'The upload is too large.'): Promise<Buffer> {
  const declared = Number(req.headers.get('content-length') ?? 'NaN');
  if (Number.isFinite(declared) && declared > max) throw new ApiError(413, 'too_large', tooLargeMessage);
  if (!req.body) return Buffer.alloc(0);
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      throw new ApiError(413, 'too_large', tooLargeMessage);
    }
    parts.push(value);
  }
  return Buffer.concat(parts);
}
