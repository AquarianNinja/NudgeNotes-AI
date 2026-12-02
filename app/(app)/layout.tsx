import { AppShell } from '@/components/app/AppShell';
import { requireUser } from '@/server/lib/page-auth';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell user={{ id: user.id, email: user.email, displayName: user.displayName, plan: user.plan, emailVerified: user.emailVerified }}>
      {children}
    </AppShell>
  );
}
