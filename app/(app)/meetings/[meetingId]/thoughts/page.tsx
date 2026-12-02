import { MeetingThoughts } from '@/components/diary/MeetingThoughts';

export const metadata = { title: 'My thoughts' };

/** Meeting tab: the owner's private thoughts for this meeting (APP07-F024). Ownership is enforced by the meeting layout and the API. */
export default async function MeetingThoughtsPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <MeetingThoughts meetingId={meetingId} />;
}
