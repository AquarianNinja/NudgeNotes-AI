import Link from 'next/link';
import { Eye, Lock, Timer, WifiOff } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { ApiError } from '@/server/lib/http';
import { resolveViewer, viewerView } from '@/server/services/cs15-access/viewer';
import { Banner, Pill } from '@/components/ui';
import { ViewerContent } from '@/components/viewer/ViewerContent';
import { RecipientNotes } from '@/components/viewer/RecipientNotes';
import { formatDateTime, formatDuration } from '@/lib/format';

export const metadata = { title: 'Shared meeting' };

/**
 * Secure read-only web viewer (APP07-F035). Sign-in required (invitees always sign in); permissions are
 * exactly those of in-app viewing because both resolve through the CS-15 policy engine. The page is
 * rendered per request (session cookie) and never cached.
 */
export default async function ViewerPage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const user = await requireUser(`/v/${shareId}`);
  let ctx: ReturnType<typeof resolveViewer>;
  try {
    ctx = resolveViewer(shareId, user);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4 pt-10 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-2">
          <Lock className="size-5" aria-hidden />
        </span>
        <h1 className="font-serif text-[24px] font-semibold">{e.status === 410 ? 'Access has ended' : 'This shared meeting is not available'}</h1>
        <p className="text-[14px] text-fg-2">{e.status === 410 ? e.message : 'The link may be wrong, or it was shared with a different account.'}</p>
        <Link href="/shared" className="mx-auto inline-flex h-11 items-center rounded-full bg-action px-5 text-sm font-medium text-on-action">
          Go to Shared with me
        </Link>
      </div>
    );
  }
  const view = viewerView(ctx, user);
  const m = view.meeting;

  return (
    <div className="flex flex-col gap-6">
      {view.access.preview && (
        <Banner tone="info" title="Preview">
          This is exactly what {ctx.grant.recipient_email} sees. It is read-only.
        </Banner>
      )}
      <div>
        <h1 className="font-serif text-[26px] font-semibold leading-tight tracking-tight sm:text-[30px]">{m.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
          <span>Shared by {m.ownerName}</span>
          <span>· {formatDateTime(m.startedAt)}</span>
          {m.durationMs > 0 && <span>· {formatDuration(m.durationMs)}</span>}
          <Pill icon={<Eye className="size-3" aria-hidden />}>Read-only</Pill>
          <Pill tone="success">Published version</Pill>
          {view.access.onlineOnly && (
            <Pill tone="info" icon={<WifiOff className="size-3" aria-hidden />}>
              View online only
            </Pill>
          )}
          {view.access.expiresAt && (
            <Pill tone="warning" icon={<Timer className="size-3" aria-hidden />}>
              Access ends {formatDateTime(view.access.expiresAt)}
            </Pill>
          )}
        </div>
        {view.access.onlineOnly && <p className="mt-2 text-[12.5px] text-fg-2">The owner chose online-only viewing: no downloads and no offline copy is kept.</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ViewerContent view={view} shareId={shareId} />
        {!view.access.preview && (
          <div className="lg:sticky lg:top-24 lg:self-start">
            <RecipientNotes shareId={shareId} />
          </div>
        )}
      </div>
      <p className="text-[12px] text-fg-2">You only see the parts the owner chose to share. Their drafts, private notes and AI chats are never shared.</p>
    </div>
  );
}
