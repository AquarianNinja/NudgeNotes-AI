import { Suspense } from 'react';
import { Lock } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { PageHeader, Pill } from '@/components/ui';
import { DiaryView } from '@/components/diary/DiaryView';

export const metadata = { title: 'Office Diary' };

/** Office Diary (module M14, CS-17): home for My Thoughts and all personal notes (APP07-F024, X-07). */
export default async function DiaryPage() {
  await requireUser('/diary');
  return (
    <div>
      <PageHeader
        eyebrow="Office Diary"
        title="My Thoughts"
        subtitle="Type or dictate private notes, standalone or linked to a meeting moment. Organise, search, set reminders, or turn a thought into an action."
        actions={<Pill icon={<Lock className="size-3" aria-hidden />}>Private · only you</Pill>}
      />
      <Suspense>
        <DiaryView />
      </Suspense>
    </div>
  );
}
