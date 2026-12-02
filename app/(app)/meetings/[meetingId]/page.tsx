import { requireUser } from '@/server/lib/page-auth';
import { SummaryView } from '@/components/notes/summary/SummaryView';

/**
 * Meeting Summary tab (CS-10): official AI notes, templates, versions and the owner-only Private Personal
 * Summary. APP01-F022, APP01-F039, APP07-F042, APP07-F043, APP07-F045, APP07-F048.
 * The meeting shell (layout) already checks ownership.
 */
export default async function MeetingSummaryPage({ params }: { params: Promise<{ meetingId: string }> }) {
  await requireUser();
  const { meetingId } = await params;
  return <SummaryView meetingId={meetingId} />;
}
