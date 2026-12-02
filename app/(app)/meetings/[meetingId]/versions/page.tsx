import { VersionsView } from './VersionsView';

export const metadata = { title: 'Versions' };

export default async function VersionsPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <VersionsView meetingId={meetingId} />;
}
