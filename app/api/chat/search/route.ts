import { authed } from '@/server/lib/http';
import { searchChat } from '@/server/services/cs18-chat/messages';

/** Chat search (FTS5) across conversations the viewer is currently a member of. */
export const GET = authed({}, async ({ req, user }) => searchChat(user.id, (req.nextUrl.searchParams.get('q') ?? '').slice(0, 200)));
