import { requireUser } from '@/server/lib/page-auth';
import { InsightsView } from '@/components/reports/InsightsView';

/** Insights tab (CS-10): checklist scorecards (APP01-F039.2 / APP06-F002) and infographic (APP13-F002). */
export default async function InsightsPage({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  await requireUser(`/meetings/${meetingId}/insights`);
  return <InsightsView meetingId={meetingId} />;
}
