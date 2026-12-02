import { authed } from '@/server/lib/http';
import { listMeetings, parseTags, type MeetingSource } from '@/server/services/cs02-core/meetings';

const SOURCES: MeetingSource[] = ['browser', 'desktop', 'phone', 'bot', 'watch', 'imported', 'migrated'];

/** Library list (APP07-F047 filters incl. source — APP02-F020). Keyword search lives at /api/search (CS-11). */
export const GET = authed({}, async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const source = sp.getAll('source').filter((s): s is MeetingSource => SOURCES.includes(s as MeetingSource));
  const items = listMeetings(user.id, {
    q: sp.get('q') ?? undefined,
    source: source.length ? source : undefined,
    from: sp.get('from') ? Number(sp.get('from')) : undefined,
    to: sp.get('to') ? Number(sp.get('to')) : undefined,
    lifecycle: sp.get('lifecycle') ?? undefined,
    limit: Math.min(200, Number(sp.get('limit') ?? 100)),
    offset: Number(sp.get('offset') ?? 0),
  });
  return {
    items: items.map((m) => ({
      id: m.id,
      title: m.title,
      titleSource: m.title_source,
      source: m.source,
      status: m.status,
      startedAt: m.started_at,
      durationMs: m.duration_ms,
      tags: parseTags(m),
      lifecycleState: m.lifecycle_state,
      discardedAt: m.discarded_at,
      purgeAfter: m.purge_after,
    })),
  };
});
