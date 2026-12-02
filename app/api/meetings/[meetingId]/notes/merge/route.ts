import type { z } from 'zod';
import { authed } from '@/server/lib/http';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { MergeBody, mergeNotesVersions, toMeta } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };

/** Selective merge, section by section (APP07-F043). */
export const POST = authed<z.infer<typeof MergeBody>, P>({ body: MergeBody }, async ({ user, params, body }) => {
  const v = mergeNotesVersions(user.id, params.meetingId, body);
  return { version: toMeta(v, findArtifact(params.meetingId, 'notes')!, user.id) };
});
