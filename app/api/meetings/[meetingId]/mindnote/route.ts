import type { z } from 'zod';
import { authed } from '@/server/lib/http';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { MindNoteEditBody, mindNoteView, saveMindNoteEdit } from '@/server/services/cs10-ai/mindnote';
import { toMeta } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };

/** UF-01 owner view: current / pending / published MindNote, pins, private annotations, excerpts. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => mindNoteView(user.id, params.meetingId));

/** Non-destructive edit operations -> new version (APP07-F043). */
export const PUT = authed<z.infer<typeof MindNoteEditBody>, P>({ body: MindNoteEditBody }, async ({ user, params, body }) => {
  const v = saveMindNoteEdit(user.id, params.meetingId, body);
  return { version: toMeta(v, findArtifact(params.meetingId, 'mindnote')!, user.id) };
});
