import { Suspense } from 'react';
import { requireUser } from '@/server/lib/page-auth';
import { ChatHome } from '@/components/chat/panes';

export const metadata = { title: 'Team Chat' };

export default async function ChatPage() {
  await requireUser('/chat');
  return (
    <Suspense>
      <ChatHome />
    </Suspense>
  );
}
