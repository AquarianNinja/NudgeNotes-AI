import { redirect } from 'next/navigation';
import { currentUser } from '@/server/services/cs01-identity/auth';

export default async function Root() {
  const user = await currentUser();
  redirect(user ? '/home' : '/sign-in');
}
