import { notFound } from 'next/navigation';
import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { PhotoMoments } from '@/components/recording/PhotoMoments';

export const metadata = { title: 'Photos' };

/** Meeting → Photos tab (APP13-F001). The shell (header + tabs) comes from the meeting layout. */
export default async function MeetingPhotosPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  const user = await requireUser(`/meetings/${meetingId}/photos`);
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== user.id) notFound();
  return <PhotoMoments meetingId={m.id} />;
}
