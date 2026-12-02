import { authed } from '@/server/lib/http';
import { searchDiary, toDtos } from '@/server/services/cs17-personal/notes';

/** APP07-F024 diary search — owner-only (thoughts_index), keyword, free (no AI credits). */
export const GET = authed({}, async ({ req, user }) => {
  const q = (req.nextUrl.searchParams.get('q') ?? '').slice(0, 200);
  const { thoughts, other } = searchDiary(user.id, q);
  const thoughtDtos = toDtos(thoughts, user.id);
  return {
    thoughts: thoughtDtos.map((t, i) => ({ ...t, snippet: thoughts[i].snippet })),
    other: toDtos(other, user.id),
  };
});
