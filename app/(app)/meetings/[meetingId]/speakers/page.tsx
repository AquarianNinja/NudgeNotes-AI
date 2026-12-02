import { requireUser } from '@/server/lib/page-auth';
import { SpeakersView } from '@/components/speakers/SpeakersView';

export const metadata = { title: 'Speakers' };

/** Meeting → Speakers (CS-08). Ownership is enforced by the meeting layout and every API route. */
export default async function SpeakersPage({ params }: { params: Promise<{ meetingId: string }> }) {
  await requireUser();
  const { meetingId } = await params;
  return <SpeakersView meetingId={meetingId} />;
}
