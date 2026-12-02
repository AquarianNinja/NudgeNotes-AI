import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { Banner } from '@/components/ui';
import { RedactionStudio } from '@/components/redaction/RedactionStudio';

export const metadata = { title: 'Redaction Studio' };

/** Sensitive Content Redaction Studio (APP05-F003, F003.1). Owner only. */
export default async function RedactPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const user = await requireUser();
  const { meetingId } = await params;
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== user.id) notFound();
  if (m.lifecycle_state !== 'active') {
    return (
      <Banner tone="warning" title="This meeting is in Recently Discarded">
        Restore it from <Link className="underline" href="/recently-discarded">Recently Discarded</Link> to redact it.
      </Banner>
    );
  }
  return <RedactionStudio meetingId={m.id} />;
}
