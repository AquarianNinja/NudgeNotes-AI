import { requireUser } from '@/server/lib/page-auth';
import { PageHeader } from '@/components/ui';
import { UpcomingList } from '@/components/calendar/UpcomingList';
import { BotCenter } from '@/components/bots/BotCenter';
import { upcomingWindow } from '@/server/services/cs13-calendar/now';

export const metadata = { title: 'Upcoming & bots' };

/** APP07-F017.2: Upcoming meetings (today + 4 days) and the Bot Center. */
export default async function UpcomingPage() {
  const user = await requireUser('/upcoming');
  const { timezone } = upcomingWindow(user.id);
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="upcoming-title">
        <PageHeader
          title={
            <span id="upcoming-title" className="font-serif">
              Upcoming & bots
            </span>
          }
          subtitle="Today and the next 4 days. Send your notetaker bot to meetings you can’t attend, or record here. Your bot never speaks, votes, approves or commits for you."
        />
        <UpcomingList />
      </section>
      <section id="bot-center" aria-labelledby="bot-center-title" className="scroll-mt-24">
        <h2 id="bot-center-title" className="mb-1 text-[20px] font-semibold tracking-tight">
          Bot Center
        </h2>
        <p className="mb-4 text-[13.5px] text-fg-2">Every bot, what it is doing now, and why it left. Leaving always saves what was recorded.</p>
        <BotCenter timezone={timezone} />
      </section>
    </div>
  );
}
