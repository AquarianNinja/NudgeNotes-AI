import { authed } from '@/server/lib/http';
import { listOtherPersonalNotes, toDtos, READ_ONLY_KINDS } from '@/server/services/cs17-personal/notes';

/**
 * X-04 proposed Office Diary R1 scope (OQ-44 open): the other personal note kinds, read-only and grouped by
 * type — Private Personal Summaries, recipient notes, action notes, MindNote annotations, pin notes.
 * Each is written by its owning module into the one store (X-07) and edited there.
 */
export const GET = authed({}, async ({ user }) => {
  const grouped = listOtherPersonalNotes(user.id);
  return { groups: READ_ONLY_KINDS.map((kind) => ({ kind, items: toDtos(grouped[kind], user.id) })) };
});
