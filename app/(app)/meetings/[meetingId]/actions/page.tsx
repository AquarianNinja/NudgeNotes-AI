import { ActionCenter } from '@/components/actions/ActionCenter';

export const metadata = { title: 'Actions' };

/** Meeting tab: this meeting's items in the Unified Action Center (APP01-F052). Ownership is checked by the meeting layout and every API call. */
export default async function MeetingActionsPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <ActionCenter meetingId={meetingId} />;
}
