import { cookies, headers } from 'next/headers';
import { Link2Off } from 'lucide-react';
import { ApiError } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { SHARING_LIMITS } from '@/server/services/cs15-access/config';
import { resolvePublicLink, type PublicLinkState } from '@/server/services/cs15-access/links';
import { unlockCookieName } from '@/server/services/cs15-access/passwords';
import { clientKey } from '@/server/services/cs15-access/request';
import { NotesMarkdown } from '@/components/notes/NotesMarkdown';
import { PublicUnlockForm } from '@/components/share/PublicUnlockForm';
import { formatDateTime } from '@/lib/format';

/**
 * Anonymous public summary (APP07-F031, explicit exception: no account needed). SUMMARY ONLY — the payload
 * itself carries nothing else. Optional password gate with attempt limits (APP08-F002); rate limited (R-10).
 * Reads cookies per request, so it is always rendered dynamically and never cached.
 */
export default async function PublicSummaryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const h = await headers();
  let state: PublicLinkState | { state: 'rate_limited' };
  try {
    rateLimit(`public-view:${clientKey(h)}`, SHARING_LIMITS.publicViewsPerMinute, 60_000);
    const unlock = (await cookies()).get(unlockCookieName(token))?.value ?? null;
    state = resolvePublicLink(token, unlock, { countView: true });
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) state = { state: 'rate_limited' };
    else throw e;
  }

  if (state.state === 'rate_limited') {
    return <Message title="Too many requests" body="Please wait a minute and try again." />;
  }
  if (state.state === 'unavailable') {
    return <Message title="This link isn't available" body={state.message} />;
  }
  if (state.state === 'password_required') {
    return <PublicUnlockForm token={token} lockedUntil={state.lockedUntil} />;
  }
  const { view } = state;
  return (
    <article className="flex flex-col gap-4">
      <header>
        <div className="label-caps mb-2">Meeting summary</div>
        <h1 className="font-serif text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">{view.meeting.title}</h1>
        {view.meeting.startedAt && <p className="mt-1 text-[13px] text-fg-2">{formatDateTime(view.meeting.startedAt)}</p>}
      </header>
      <NotesMarkdown markdown={view.summary} shared />
    </article>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-2">
        <Link2Off className="size-5" aria-hidden />
      </span>
      <h1 className="text-[20px] font-semibold">{title}</h1>
      <p className="max-w-sm text-[14px] text-fg-2">{body}</p>
    </div>
  );
}
