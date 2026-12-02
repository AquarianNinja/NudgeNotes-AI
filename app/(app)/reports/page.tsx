import { requireUser } from '@/server/lib/page-auth';
import { ReportsList } from '@/components/reports/ReportsList';

/** Reports (APP12-F001): multi-meeting and recurring AI reports. */
export default async function ReportsPage() {
  await requireUser('/reports');
  return <ReportsList />;
}
