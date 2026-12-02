import type { z } from 'zod';
import { authed } from '@/server/lib/http';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { NotesEditBody, notesView, saveNotesEdit, toMeta } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };

/** APP01-F022 / APP07-F043 — owner view of AI notes (current, published, pending, versions, job). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => notesView(user.id, params.meetingId));

/** Non-destructive edit -> new draft version; a stale base version returns 409 (never a silent overwrite). */
export const PUT = authed<z.infer<typeof NotesEditBody>, P>({ body: NotesEditBody }, async ({ user, params, body }) => {
  const r = saveNotesEdit(user.id, params.meetingId, body);
  return { version: toMeta(r.version, findArtifact(params.meetingId, 'notes')!, user.id), unchanged: r.unchanged };
});
