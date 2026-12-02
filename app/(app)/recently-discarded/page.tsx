import { requireUser } from '@/server/lib/page-auth';
import { PageHeader } from '@/components/ui';
import { RecentlyDiscardedList } from '@/components/lifecycle/RecentlyDiscardedList';

export const metadata = { title: 'Recently Discarded' };

/** Recently Discarded (APP01-F060, F060.2): restore or delete permanently, one by one or in bulk. */
export default async function RecentlyDiscardedPage() {
  await requireUser('/recently-discarded');
  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader eyebrow="Meetings" title="Recently Discarded" subtitle="Restore a meeting or delete it permanently. Permanent deletion asks you to confirm twice." />
      <RecentlyDiscardedList />
    </div>
  );
}
