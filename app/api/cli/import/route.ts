import { z } from 'zod';
import { ApiError } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { cliRoute, importTranscriptFile } from '@/server/services/cs19-integrations/cli';

const Body = z.object({
  filename: z.string().min(1).max(255),
  text: z.string().min(1).max(5_000_000),
  title: z.string().max(200).nullable().optional(),
  language: z.string().max(16).nullable().optional(),
  /** The CLI asks the user first; the server still requires the explicit flag (consequential action). */
  confirmed: z.literal(true),
});

/** APP01-F076 `nudge import <file>`: a transcript file (.vtt, .srt, .txt, .md) becomes a new meeting. */
export const POST = cliRoute('import:write', async ({ req, auth }) => {
  rateLimit(`cli-import:${auth.user.id}`, 20, 60 * 60_000);
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, 'bad_request', 'Invalid JSON body');
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, 'bad_request', 'Invalid import request (confirmation is required).');
  return importTranscriptFile(auth.user.id, parsed.data);
});
