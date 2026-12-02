import { Suspense } from 'react';
import { requireUser } from '@/server/lib/page-auth';
import { FilesView } from '@/components/chat/panes';

export const metadata = { title: 'Chat files' };

export default async function ChatFilesPage() {
  await requireUser('/chat/files');
  return (
    <Suspense>
      <FilesView />
    </Suspense>
  );
}
