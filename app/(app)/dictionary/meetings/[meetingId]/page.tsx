import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { MeetingTextPanel } from '@/components/text/MeetingTextPanel';
import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';

export const metadata = { title: 'Text processing' };

/** Per-meeting text processing (APP01-F031 runs, undo, reprocess, after-AI stage; APP01-F034 clean-up override). */
export default async function MeetingTextPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const user = await requireUser();
  const { meetingId } = await params;
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== user.id) notFound();
  return (
    <div>
      <Link href={`/meetings/${m.id}/transcript`} className="mb-3 inline-flex min-h-11 items-center gap-1 text-[13.5px] text-fg-2 hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Back to the transcript
      </Link>
      <PageHeader eyebrow="Text processing" title={m.title} subtitle="Word replacements and clean-up for this meeting. Every change is a new version; nothing is overwritten." />
      <MeetingTextPanel meetingId={m.id} />
    </div>
  );
}
