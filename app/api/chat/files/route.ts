import { authed } from '@/server/lib/http';
import { listFiles } from '@/server/services/cs18-chat/files';

/** UF-02 Files view: files in conversations the viewer is currently a member of. */
export const GET = authed({}, async ({ req, user }) => ({ items: listFiles(user.id, req.nextUrl.searchParams.get('conversationId') ?? undefined) }));
