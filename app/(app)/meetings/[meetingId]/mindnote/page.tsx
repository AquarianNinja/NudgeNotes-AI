import { requireUser } from '@/server/lib/page-auth';
import { MindNoteView } from '@/components/mindnote/MindNoteView';

/**
 * MindNote tab (UF-01, UF-01.1, UF-01.2 — CS-10). The meeting layout already verified ownership; the client
 * view loads everything through /api/meetings/[id]/mindnote (owner-only).
 */
export default async function MindNotePage({ params }: { params: Promise<{ meetingId: string }> }) {
  await requireUser();
  const { meetingId } = await params;
  return <MindNoteView meetingId={meetingId} />;
}
