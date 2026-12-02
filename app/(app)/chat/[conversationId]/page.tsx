import { requireUser } from '@/server/lib/page-auth';
import { ConversationView } from '@/components/chat/ConversationView';

export const metadata = { title: 'Conversation' };

export default async function ConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params;
  await requireUser(`/chat/${conversationId}`);
  return <ConversationView key={conversationId} conversationId={conversationId} />;
}
