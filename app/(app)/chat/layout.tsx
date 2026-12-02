import { requireUser } from '@/server/lib/page-auth';
import { ChatShell } from '@/components/chat/ChatShell';

/** Team Chat (CS-18, UF-02 R1 — NanoBots dropped): two-pane on desktop, single pane on phones. */
export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser('/chat');
  return <ChatShell meId={user.id}>{children}</ChatShell>;
}
