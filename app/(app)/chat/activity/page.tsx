import { requireUser } from '@/server/lib/page-auth';
import { ActivityCenter } from '@/components/chat/panes';

export const metadata = { title: 'Chat activity' };

export default async function ChatActivityPage() {
  await requireUser('/chat/activity');
  return <ActivityCenter />;
}
