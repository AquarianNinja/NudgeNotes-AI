import { requireUser } from '@/server/lib/page-auth';
import { ReportView } from '@/components/reports/ReportView';

/** One saved report (APP12-F001): latest cited version, runs, export, schedule. */
export default async function ReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  await requireUser(`/reports/${reportId}`);
  return <ReportView reportId={reportId} />;
}
