import { authed } from '@/server/lib/http';
import { listBlocked, listConnections, listInvitations } from '@/server/services/cs18-chat/connections';

/** Connections, invitations (received/sent) and the people the viewer has blocked. */
export const GET = authed({}, async ({ user }) => ({
  connections: listConnections(user.id),
  invitations: listInvitations(user),
  blocked: listBlocked(user.id),
  emailVerified: user.emailVerified,
}));
