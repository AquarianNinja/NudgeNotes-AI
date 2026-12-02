import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { notFound } from 'next/navigation';
import { MeetingHeader } from './MeetingHeader';
import { MeetingTabs } from './MeetingTabs';

/**
 * Meeting detail shell. Each tab is a route segment owned by its service module:
 * summary (CS-10) · transcript & audio (CS-07/CS-06) · speakers (CS-08) · thoughts (CS-17) ·
 * actions (CS-12) · mindnote & insights (CS-10) · photos (CS-04) · versions (CS-02) ·
 * share / export / redact (CS-15 / CS-16 / CS-14).
 */
export default async function MeetingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ meetingId: string }> }) {
  const user = await requireUser();
  const { meetingId } = await params;
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== user.id) notFound();
  return (
    <div>
      <MeetingHeader
        meeting={{
          id: m.id,
          title: m.title,
          titleSource: m.title_source,
          source: m.source,
          status: m.status,
          startedAt: m.started_at,
          durationMs: m.duration_ms,
          lifecycleState: m.lifecycle_state,
          rowVersion: m.row_version,
          processingMode: m.processing_mode,
        }}
      />
      <MeetingTabs meetingId={m.id} />
      <div className="pt-6">{children}</div>
    </div>
  );
}
