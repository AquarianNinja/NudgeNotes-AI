import { SharePanel } from '@/components/share/SharePanel';

export const metadata = { title: 'Share' };

/**
 * Owner Share tab (CS-15): share sheet (APP07-F033.2), central access view (APP07-F033.1), public link
 * (APP07-F031, APP08-F002) and the Ask-After-Each-Meeting prompt (C-10). Ownership is enforced by the
 * meeting layout and again by every API call.
 */
export default async function MeetingSharePage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <SharePanel meetingId={meetingId} />;
}
