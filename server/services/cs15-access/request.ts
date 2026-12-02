import 'server-only';
import { ApiError } from '@/server/lib/http';
import type { SessionUser } from '@/server/services/cs01-identity/auth';
import { decisionFromGrants, evaluateAccess, type AccessDecision, type SharePart } from './policy';
import type { ViewerContext } from './viewer';

/** Best-effort client key for anonymous rate limits (never logged). */
export function clientKey(headers: Headers): string {
  const fwd = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return (fwd || headers.get('x-real-ip') || 'local').slice(0, 64);
}

/** Per-part decision for the viewer: recipients go through the engine; owner previews use the one grant. */
export function partDecision(ctx: ViewerContext, user: SessionUser, part: SharePart): AccessDecision {
  return ctx.preview ? decisionFromGrants([{ ...ctx.grant, state: 'accepted' }], part) : evaluateAccess({ userId: user.id, meetingId: ctx.meeting.id, part });
}

export function assertNotPreview(ctx: ViewerContext) {
  if (ctx.preview) throw new ApiError(403, 'preview_read_only', 'This is a preview of what the recipient sees. It is read-only.');
}
