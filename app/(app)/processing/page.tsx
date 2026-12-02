import { requireUser } from '@/server/lib/page-auth';
import { capturePrefsFor } from '@/server/services/cs04-capture/prefs';
import { PageHeader } from '@/components/ui';
import { ProcessingCenter } from '@/components/recording/ProcessingCenter';

export const metadata = { title: 'Processing' };

/** Meeting Processing Center with the Recovery & Continuity Center (APP01-F007.1–F007.6). */
export default async function ProcessingPage() {
  const user = await requireUser('/processing');
  return (
    <div>
      <PageHeader eyebrow="Capture" title="Processing" subtitle="Uploads, transcription and notes for every meeting — with honest progress, and recovery if something was interrupted." />
      <ProcessingCenter ownerId={user.id} initialPrefs={capturePrefsFor(user.id)} />
    </div>
  );
}
