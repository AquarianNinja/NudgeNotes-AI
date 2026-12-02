import { requireUser } from '@/server/lib/page-auth';
import { listSharedWithMe } from '@/server/services/cs15-access/grants';
import { PageHeader } from '@/components/ui';
import { SharedWithMe } from '@/components/share/SharedWithMe';

export const metadata = { title: 'Shared with me' };

/** In-app "Shared with me" (APP07-F035; APP07-F028 merged into C-10). Opens meetings in the read-only viewer. */
export default async function SharedWithMePage() {
  const user = await requireUser('/shared');
  const initial = listSharedWithMe(user);
  return (
    <div>
      <PageHeader title="Shared with me" subtitle="Meetings other people shared with you. You see the published version of the parts they chose — read-only." />
      <SharedWithMe initial={initial} />
    </div>
  );
}
