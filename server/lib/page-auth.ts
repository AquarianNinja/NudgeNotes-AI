import 'server-only';
import { redirect } from 'next/navigation';
import { currentUser, type SessionUser } from '@/server/services/cs01-identity/auth';

/** Server components: require a signed-in user or redirect to sign-in (APP01-F070: no guest mode). */
export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/sign-in${next ? `?next=${encodeURIComponent(next)}` : ''}`);
  return user;
}
