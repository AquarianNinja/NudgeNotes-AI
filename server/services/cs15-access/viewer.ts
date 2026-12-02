import 'server-only';
import { ApiError, notFound } from '@/server/lib/http';
import type { SessionUser } from '@/server/services/cs01-identity/auth';
import { getMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { buildRecipientView } from './content';
import { markViewed, namedRecipients } from './grants';
import { decisionFromGrants, evaluateAccess, liveGrantsFor, type AccessDecision, type SharePart } from './policy';
import { expireIfDue, getGrant, LIVE_STATES, type GrantRow } from './repo';
import type { RecipientView } from './types';

/**
 * Secure read-only viewer (APP07-F035). The web viewer and in-app viewing resolve through the same
 * function, so permissions are identical. `shareId` is a grant id; it only resolves for the signed-in
 * recipient it is bound to (or for the owner, as a preview of exactly what that recipient sees).
 */
export interface ViewerContext {
  grant: GrantRow;
  meeting: MeetingRow;
  decision: AccessDecision;
  preview: boolean;
}

const NOT_AVAILABLE = 'This shared meeting is not available.';

export function resolveViewer(shareId: string, user: SessionUser): ViewerContext {
  const raw = getGrant(shareId);
  if (!raw) throw notFound(NOT_AVAILABLE);
  const meeting = getMeeting(raw.meeting_id);
  if (!meeting) throw notFound(NOT_AVAILABLE);
  const grant = expireIfDue(raw);

  if (grant.owner_id === user.id && meeting.owner_id === user.id) {
    if (!(LIVE_STATES as string[]).includes(grant.state)) throw new ApiError(410, 'access_ended', 'This person no longer has access.');
    // Preview as that recipient: same policy combination, using only this grant.
    return { grant, meeting, decision: decisionFromGrants([{ ...grant, state: 'accepted' }]), preview: true };
  }

  // IDOR guard: a grant id never works for anyone but the account it was bound to.
  if (grant.recipient_user_id !== user.id) throw notFound(NOT_AVAILABLE);
  const decision = evaluateAccess({ userId: user.id, meetingId: meeting.id });
  if (!decision.allowed) {
    if (decision.reason === 'meeting_unavailable' || decision.reason === 'owner_unavailable' || decision.reason === 'local_only') {
      throw new ApiError(410, 'meeting_unavailable', 'The owner removed this meeting, so it is no longer shared.');
    }
    if (grant.state === 'expired') throw new ApiError(410, 'access_ended', 'Your access to this meeting has expired.');
    throw new ApiError(410, 'access_ended', 'The owner removed your access to this meeting.');
  }
  return { grant, meeting, decision, preview: false };
}

export function viewerView(ctx: ViewerContext, user: SessionUser): RecipientView {
  const namedInvitee = ctx.preview ? ctx.grant.source === 'invitation' : liveGrantsFor(ctx.meeting.id, user.id).some((g) => g.source === 'invitation');
  const perPart = (part: SharePart) =>
    ctx.preview ? decisionFromGrants([{ ...ctx.grant, state: 'accepted' }], part) : evaluateAccess({ userId: user.id, meetingId: ctx.meeting.id, part });
  const view = buildRecipientView(ctx.meeting, ctx.decision, {
    namedInvitee,
    preview: ctx.preview,
    expiresAt: ctx.decision.expiresAt ?? null,
    recipients: () => namedRecipients(ctx.meeting.id),
    downloadable: ctx.decision.parts.filter((p) => perPart(p).rights.download),
  });
  if (!ctx.preview && ctx.decision.grantIds?.length) markViewed(ctx.decision.grantIds);
  return view;
}

/** Response headers for viewer content. Always private + no-store; never indexed (APP07-F035.1 online only). */
export function viewerHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Cache-Control': 'private, no-store, max-age=0',
    Pragma: 'no-cache',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
    ...extra,
  };
}
