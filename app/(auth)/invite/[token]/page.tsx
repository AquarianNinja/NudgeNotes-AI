import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, normaliseEmail } from '@/server/services/cs01-identity/auth';
import { invitationInfo } from '@/server/services/cs15-access/grants';
import { partsText } from '@/components/share/parts';
import { AcceptInvite } from '@/components/share/AcceptInvite';
import { SwitchAccount } from './SwitchAccount';

export const metadata = {
  title: 'Invitation',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer' as const,
};

/**
 * Invitation landing (APP07-F033): people without accounts can be invited but must register and sign in
 * with the invited address. Before sign-in we show only who invited them and a masked address — never the
 * meeting title or content.
 */
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const info = invitationInfo(token);
  const user = await currentUser();
  const next = `/invite/${token}`;

  if (info.status === 'invalid') {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-serif text-[24px] font-semibold">This invitation isn’t valid</h1>
        <p className="text-[14px] text-fg-2">It may have expired, been withdrawn, or been replaced by a newer invitation. Ask the person who shared it to share it again.</p>
        {user && (
          <Link href="/shared" className="underline">
            Go to Shared with me
          </Link>
        )}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-serif text-[24px] font-semibold tracking-tight">{info.ownerName ?? 'Someone'} shared a meeting with you</h1>
          <p className="mt-2 text-[14px] text-fg-2">
            This invitation is for <span className="font-medium text-fg">{info.maskedEmail}</span>. Sign in — or create a free account — with that email address to open it.
          </p>
        </div>
        <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center rounded-full bg-action px-6 text-[15px] font-medium text-on-action">
          Create an account
        </Link>
        <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center rounded-full border border-divider px-6 text-[15px] font-medium hover:bg-surface-2">
          Sign in
        </Link>
        <p className="text-[12.5px] text-fg-2">Your meetings stay private. Accepting only lets you read what was shared with you.</p>
      </div>
    );
  }

  if (normaliseEmail(user.email) !== normaliseEmail(info.email ?? '')) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-serif text-[24px] font-semibold tracking-tight">Wrong account</h1>
        <p className="text-[14px] text-fg-2">
          You’re signed in as <span className="font-medium text-fg">{user.email}</span>, but this invitation is for <span className="font-medium text-fg">{info.maskedEmail}</span>. Sign in with that address to open
          it.
        </p>
        <SwitchAccount next={next} />
      </div>
    );
  }

  if (info.status === 'accepted' && info.grantId) redirect(`/v/${info.grantId}`);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-serif text-[24px] font-semibold tracking-tight">{info.ownerName ?? 'Someone'} shared a meeting with you</h1>
        <p className="mt-2 text-[14px] text-fg-2">You’ll get a read-only view of {info.parts.length ? partsText(info.parts).toLowerCase() : 'what was shared'}. It appears in Shared with me.</p>
      </div>
      <AcceptInvite token={token} hasPassword={info.hasPassword} />
    </div>
  );
}
