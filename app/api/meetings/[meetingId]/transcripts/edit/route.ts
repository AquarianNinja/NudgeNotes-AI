import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { saveTranscriptEdits } from '@/server/services/cs07-transcription/editor';

type P = { meetingId: string };

const Body = z.object({
  baseVersionId: z.string().min(1).max(64),
  /** The artifact's current version the editor saw — mismatch → 409 (no silent overwrite). */
  expectedCurrentVersionId: z.string().max(64).nullable(),
  edits: z.array(z.object({ segKey: z.string().min(1).max(40), text: z.string().max(20_000) })).min(1).max(5000),
});

/** APP01-F021: inline edits → a new tracked 'edit' version; originals preserved. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const res = saveTranscriptEdits({ meetingId: params.meetingId, userId: user.id, baseVersionId: body.baseVersionId, expectedCurrentVersionId: body.expectedCurrentVersionId, edits: body.edits });
  return { versionId: res.version.id, versionNo: res.version.version_no, changed: res.changed };
});
