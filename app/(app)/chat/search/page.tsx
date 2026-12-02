import { requireUser } from '@/server/lib/page-auth';
import { ChatSearchView } from '@/components/chat/panes';

export const metadata = { title: 'Search chats' };

export default async function ChatSearchPage() {
  await requireUser('/chat/search');
  return <ChatSearchView />;
}
