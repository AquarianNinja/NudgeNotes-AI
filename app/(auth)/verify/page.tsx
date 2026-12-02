import Link from 'next/link';
import { consumeToken, markVerified } from '@/server/services/cs01-identity/email-verification';

export const metadata = { title: 'Confirm email' };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const row = token ? consumeToken(token, 'verify') : null;
  if (row?.user_id) markVerified(row.user_id);
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-serif text-[24px] font-semibold">{row ? 'Email confirmed' : 'Link not valid'}</h1>
      <p className="text-[14px] text-fg-2">
        {row ? 'Thanks — your email address is confirmed.' : 'This confirmation link is invalid, already used or expired.'}
      </p>
      <Link href="/home" className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-action px-5 text-sm font-medium text-on-action">
        Continue
      </Link>
    </div>
  );
}
