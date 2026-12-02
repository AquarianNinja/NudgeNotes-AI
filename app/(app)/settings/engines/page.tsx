import { requireUser } from '@/server/lib/page-auth';
import { EnginesClient } from './EnginesClient';

export const metadata = { title: 'Transcription & AI settings' };

/** Settings → Transcription & AI (CS-07: APP01-F001, F002, F010, F012). */
export default async function EnginesSettingsPage() {
  await requireUser();
  return <EnginesClient />;
}
