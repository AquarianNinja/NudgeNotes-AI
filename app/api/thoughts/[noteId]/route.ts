import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteThought, getOwnedNote, toDtos, updateThought, LIMITS } from '@/server/services/cs17-personal/notes';
import { cancelRemindersForNote } from '@/server/services/cs17-personal/reminders';

type P = { noteId: string };

/** APP07-F024 — a single note. Owner-only: any other user gets 404 (existence never revealed). */
export const GET = authed<undefined, P>({}, async ({ params, user }) => {
  const row = getOwnedNote(params.noteId, user.id);
  return { item: toDtos([row], user.id)[0] };
});

const PatchBody = z.object({
  title: z.string().max(LIMITS.title).nullish(),
  body: z.string().max(LIMITS.body).optional(),
  category: z.string().max(LIMITS.category).nullish(),
  favorite: z.boolean().optional(),
  meetingId: z.string().max(64).nullable().optional(),
  tMs: z.number().int().min(0).nullable().optional(),
});

export const PATCH = authed<z.infer<typeof PatchBody>, P>({ body: PatchBody }, async ({ params, user, body }) => {
  const row = updateThought(params.noteId, user.id, body);
  return { item: toDtos([row], user.id)[0] };
});

export const DELETE = authed<undefined, P>({}, async ({ params, user }) => {
  deleteThought(params.noteId, user.id, cancelRemindersForNote);
  return { ok: true };
});
