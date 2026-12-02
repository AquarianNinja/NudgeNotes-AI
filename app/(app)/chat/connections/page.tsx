import { requireUser } from '@/server/lib/page-auth';
import { ConnectionsView } from '@/components/chat/panes';

export const metadata = { title: 'Chat people' };

export default async function ChatConnectionsPage() {
  await requireUser('/chat/connections');
  return <ConnectionsView />;
}
