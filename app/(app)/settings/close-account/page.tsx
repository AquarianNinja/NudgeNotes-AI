import { requireUser } from '@/server/lib/page-auth';
import { CloseAccountFlow } from '@/components/lifecycle/CloseAccountFlow';
import { DELETION_PERIOD_DAYS, GRACE_DAYS } from '@/server/services/cs16-lifecycle/closure';

export const metadata = { title: 'Close account' };

/** Account closure and data deletion (APP02-F036). */
export default async function CloseAccountPage() {
  await requireUser('/settings/close-account');
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight">Close account</h2>
        <p className="mt-1 max-w-2xl text-[14px] text-fg-2">Closing your account deletes your data after a {GRACE_DAYS}-day grace period. You can restore it any time before then by signing in.</p>
      </div>
      <CloseAccountFlow graceDays={GRACE_DAYS} deletionPeriodDays={DELETION_PERIOD_DAYS} />
    </div>
  );
}
