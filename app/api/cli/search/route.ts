import { badRequest } from '@/server/lib/http';
import { cliRoute } from '@/server/services/cs19-integrations/cli';
import { searchLibrary } from '@/server/services/cs11-knowledge/search';

/** APP01-F076 `nudge search <q>` — the same keyword search as the app (own meetings only from the CLI). */
export const GET = cliRoute('meetings:read', async ({ req, auth }) => {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get('q') ?? '').trim();
  if (!q) throw badRequest('Give a search query.');
  const res = searchLibrary(auth.user.id, { q: q.slice(0, 200), mode: sp.get('exact') === '1' ? 'exact' : 'approximate', includeShared: false, limitGroups: 20, hitsPerGroup: 3 });
  return {
    query: res.query,
    results: res.groups.map((g) => ({
      meetingId: g.meetingId,
      title: g.meetingTitle,
      at: g.at,
      hits: g.hits.map((h) => ({ kind: h.docKind, tMs: h.tMs, speaker: h.speaker, text: h.snippet.map((p) => p.text).join('') })),
    })),
  };
});
