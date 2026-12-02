import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { Banner } from '@/components/ui';
import { ExportStudio } from '@/components/export/ExportStudio';

export const metadata = { title: 'Export' };

/** Meeting → Export tab (APP01-F023, F023.1, F023.2, F023.4; APP02-F024). */
export default async function ExportPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const user = await requireUser();
  const { meetingId } = await params;
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== user.id) notFound();
  if (m.lifecycle_state !== 'active') {
    return (
      <Banner tone="warning" title="This meeting is in Recently Discarded">
        Restore it from <Link className="underline" href="/recently-discarded">Recently Discarded</Link> to export or copy it.
      </Banner>
    );
  }
  return <ExportStudio meetingId={m.id} />;
}
