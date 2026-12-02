import { requireUser } from '@/server/lib/page-auth';
import { InsetGroup, InsetRow, Pill } from '@/components/ui';
import { AccountForms } from './AccountForms';

export const metadata = { title: 'Account' };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="flex flex-col gap-8">
      <InsetGroup title="Your account" footer="An account is always required. Having an account never turns on uploads or sharing by itself (APP01-F070).">
        <InsetRow label="Email" description={user.email} control={user.emailVerified ? <Pill tone="success">Confirmed</Pill> : <Pill tone="warning">Not confirmed</Pill>} />
        <InsetRow label="Plan" description={user.plan === 'pro' ? 'Pro' : 'Free'} />
      </InsetGroup>
      <AccountForms displayName={user.displayName} emailVerified={user.emailVerified} />
    </div>
  );
}
