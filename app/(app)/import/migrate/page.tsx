import { ArrowLeft } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { ButtonLink, PageHeader } from '@/components/ui';
import { MigrateClient } from './MigrateClient';

export const metadata = { title: 'Migration Studio' };

/** Meeting history import and Migration Studio (APP07-F051). */
export default async function MigratePage() {
  await requireUser('/import/migrate');
  return (
    <div>
      <PageHeader
        eyebrow="Import"
        title="Migration Studio"
        subtitle="Bring your meeting history from Otter and Granola. Preview first, import in bulk, and never get duplicates."
        actions={
          <ButtonLink href="/import" icon={<ArrowLeft className="size-4" />}>
            Back to Import
          </ButtonLink>
        }
      />
      <MigrateClient />
    </div>
  );
}
