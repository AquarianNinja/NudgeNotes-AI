import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { listJobs } from '@/server/services/cs05-processing/queue';
import { jobView } from '@/server/services/cs05-processing/diagnostics';

/**
 * Processing Activity (APP01-F007.1, F007.2): the owner's jobs as honest view-models.
 * ?meetingId= narrows to one meeting; ?scope=active hides finished work.
 */
export const GET = authed({}, async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const meetingId = sp.get('meetingId') ?? undefined;
  const active = sp.get('scope') === 'active';
  const now = Date.now();
  const jobs = listJobs(user.id, { meetingId, active, limit: Math.min(300, Number(sp.get('limit') ?? 200)) }).map((j) => jobView(j, now));
  const ids = [...new Set(jobs.map((j) => j.meetingId).filter((x): x is string => !!x))];
  const meetings = ids.length
    ? db().all<{ id: string; title: string; status: string; lifecycle_state: string; started_at: number | null; duration_ms: number }>(
        `SELECT id, title, status, lifecycle_state, started_at, duration_ms FROM meetings WHERE owner_id = ? AND id IN (${ids.map(() => '?').join(',')})`,
        [user.id, ...ids],
      )
    : [];
  return {
    jobs,
    meetings: meetings.map((m) => ({ id: m.id, title: m.title, status: m.status, lifecycleState: m.lifecycle_state, startedAt: m.started_at, durationMs: m.duration_ms })),
    serverMs: now,
  };
});
