import { authed } from '@/server/lib/http';
import { listMindNotes } from '@/server/services/cs10-ai/mindnote';

/** MindNotes from the Library (UF-01): every meeting with a MindNote, newest first. */
export const GET = authed({}, async ({ user }) => ({ mindnotes: listMindNotes(user.id) }));
