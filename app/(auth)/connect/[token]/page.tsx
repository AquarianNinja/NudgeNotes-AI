import Link from 'next/link';
import { currentUser, normaliseEmail } from '@/server/services/cs01-identity/auth';
import { lookupInvitationByToken } from '@/server/services/cs18-chat/connections';
import { formatDateTime } from '@/lib/format';
import { ConnectResponse } from './ConnectResponse';

export const metadata = { title: 'Team Chat invitation', robots: { index: false, follow: false } };

/**
 * Chat invitation link (UF-02 R1; APP07-F033: people without accounts register first, then sign in).
 * Shows only what the link holder needs; the invited address is masked.
 */
export default async function ConnectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = lookupInvitationByToken(token);
  const user = await currentUser();
  const next = `/connect/${encodeURIComponent(token)}`;

  if (!inv) {
    return <Message title="This invitation link isn’t valid" text="It may have been replaced by a newer invitation. Ask the person who invited you to send it again." />;
  }
  if (inv.status !== 'pending') {
    const text = {
      accepted: 'This invitation was already accepted.',
      declined: 'This invitation was declined.',
      revoked: 'This invitation was withdrawn.',
      expired: 'This invitation has expired. Ask for a new one.',
    }[inv.status];
    return <Message title="Invitation no longer active" text={text} action={user ? { href: '/chat', label: 'Open Team Chat' } : undefined} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label-caps mb-2">Team Chat invitation</p>
        <h1 className="font-serif text-[26px] font-semibold tracking-tight">{inv.inviterName} wants to connect</h1>
        <p className="mt-1 text-[14px] text-fg-2">
          {inv.inviterEmail ? `${inv.inviterEmail} invited ${inv.emailMasked}. ` : ''}Connecting lets you message each other. No meeting content is shared by accepting.
        </p>
        <p className="mt-1 text-[12.5px] text-fg-3">Expires {formatDateTime(inv.expiresAt)}</p>
      </div>
      {!user ? (
        <>
          <p className="text-[14px]">Create an account with the invited address, or sign in if you already have one.</p>
          <div className="flex flex-col gap-2">
            <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center rounded-full bg-action px-6 text-[15px] font-medium text-on-action hover:opacity-90">
              Create an account
            </Link>
            <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center rounded-full border border-divider bg-surface px-6 text-[15px] font-medium hover:bg-surface-2">
              Sign in
            </Link>
          </div>
        </>
      ) : normaliseEmail(user.email) !== normaliseEmail(inv.email) ? (
        <div className="rounded-2xl bg-warning-soft px-4 py-3 text-[14px]" role="status">
          You’re signed in as {user.email}, but this invitation was sent to {inv.emailMasked}. Sign in with the invited address to respond.
        </div>
      ) : (
        <ConnectResponse token={token} inviterName={inv.inviterName} />
      )}
    </div>
  );
}

function Message({ title, text, action }: { title: string; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-serif text-[24px] font-semibold tracking-tight">{title}</h1>
      <p className="text-[14px] text-fg-2">{text}</p>
      {action && (
        <Link href={action.href} className="inline-flex h-11 items-center justify-center rounded-full bg-action px-5 text-[14px] font-medium text-on-action">
          {action.label}
        </Link>
      )}
    </div>
  );
}
