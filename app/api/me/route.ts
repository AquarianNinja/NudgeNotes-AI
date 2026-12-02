import { authed } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { unreadCount } from '@/server/services/cs20-notify/notifications';

export const GET = authed({}, async ({ user }) => ({
  user: {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    plan: user.plan,
    emailVerified: user.emailVerified,
  },
  settings: getSettings(user.id),
  unreadNotifications: unreadCount(user.id),
}));
