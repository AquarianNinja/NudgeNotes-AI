import { ArrowRightLeft } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { ButtonLink, PageHeader } from '@/components/ui';
import { ImportClient } from './ImportClient';

export const metadata = { title: 'Import' };

/** Import audio and video files (APP01-F014), batch transcription (APP01-F015), large media (APP02-F033). */
export default async function ImportPage() {
  await requireUser('/import');
  return (
    <div>
      <PageHeader
        eyebrow="Capture"
        title="Import recordings"
        subtitle="Bring in audio or video from your phone, a call recorder or a video app. Each file becomes one meeting with a transcript and notes."
        actions={
          <ButtonLink href="/import/migrate" icon={<ArrowRightLeft className="size-4" />}>
            Migration Studio
          </ButtonLink>
        }
      />
      <ImportClient />
    </div>
  );
}
