import { requireUser } from '@/server/lib/page-auth';
import { NewReport } from './NewReport';

/** Report builder (APP12-F001). */
export default async function NewReportPage() {
  await requireUser('/reports/new');
  return <NewReport />;
}
