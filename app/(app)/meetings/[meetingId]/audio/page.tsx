import { requireUser } from '@/server/lib/page-auth';
import { AudioWorkspace } from './AudioWorkspace';

export const metadata = { title: 'Audio' };

/** Meeting → Audio (CS-06; APP01-F020 channels, APP09-F001 enhancement). Ownership is enforced by the layout and every API route. */
export default async function AudioPage({ params }: { params: Promise<{ meetingId: string }> }) {
  await requireUser();
  const { meetingId } = await params;
  return <AudioWorkspace meetingId={meetingId} />;
}
