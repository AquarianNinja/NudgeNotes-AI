import { authed } from '@/server/lib/http';
import { notesEstimate } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string };

/** Cost estimate before generation / template switch (APP07-F022, APP01-F039.1). Free: no AI call. */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const q = req.nextUrl.searchParams;
  return notesEstimate(user.id, params.meetingId, { templateId: q.get('templateId'), sectionKey: q.get('sectionKey') });
});
