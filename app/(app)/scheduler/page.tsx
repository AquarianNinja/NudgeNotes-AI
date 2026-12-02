import { requireUser } from '@/server/lib/page-auth';
import { PageHeader } from '@/components/ui';
import { SchedulerOwner } from '@/components/booking/SchedulerOwner';

export const metadata = { title: 'Scheduler' };

/** APP10-F003 meeting scheduler & booking links (owner). */
export default async function SchedulerPage() {
  await requireUser('/scheduler');
  return (
    <div>
      <PageHeader
        title={<span className="font-serif">Scheduler</span>}
        subtitle="Booking links that show only when you are free or busy. People pick a time; you get the meeting, the link and (if you want) your notetaker bot."
      />
      <SchedulerOwner />
    </div>
  );
}
