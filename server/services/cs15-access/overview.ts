import 'server-only';
import type { SessionUser } from '@/server/services/cs01-identity/auth';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings, updateSettings, type UserSettings } from '@/server/services/cs01-identity/settings';
import { flagEnabled } from '@/server/config/flags';
import { isSharePart, SHARING_LIMITS } from './config';
import { partReadiness } from './content';
import { getDraft } from './drafts';
import { listRecipients } from './grants';
import { getOwnerLink, revokeAllPublicLinksForOwner } from './links';
import { participantsFor } from './after-meeting';
import type { ShareOverview } from './types';

/** Everything the owner's Share tab needs in one owner-scoped read (APP07-F033.1 central access view). */
export function shareOverview(user: SessionUser, meetingId: string): ShareOverview {
  const m = getOwnedMeeting(meetingId, user.id);
  const s = getSettings(user.id);
  return {
    meeting: { id: m.id, title: m.title, localOnly: !!m.local_only, status: m.status },
    owner: { emailDomain: user.emailDomain, emailVerified: user.emailVerified },
    settings: {
      publicLinksAllowed: s.publicLinksAllowed,
      externalSharingAllowed: s.externalSharingAllowed,
      afterMeetingSharing: s.afterMeetingSharing,
      invitationPasswords: flagEnabled('invitation_passwords'),
      defaultParts: (s.shareDefaultParts ?? ['summary']).filter(isSharePart),
      defaultAllowDownload: !!s.shareDefaultAllowDownload,
      defaultOnlineOnly: !!s.shareDefaultOnlineOnly,
    },
    readiness: partReadiness(m.id),
    recipients: listRecipients(m.id),
    link: getOwnerLink(user.id, m.id),
    draft: getDraft(m.id, user.id),
    attendees: participantsFor(user.id, m.id).attendees.map(({ email, name, isExternal }) => ({ email, name, isExternal })),
    limits: { passwordMinLength: SHARING_LIMITS.passwordMinLength, maxRecipients: SHARING_LIMITS.maxRecipientsPerShare },
  };
}

export type SharingSettingsPatch = Partial<
  Pick<UserSettings, 'publicLinksAllowed' | 'externalSharingAllowed' | 'afterMeetingSharing' | 'shareDefaultParts' | 'shareDefaultAllowDownload' | 'shareDefaultOnlineOnly'>
>;

/**
 * Sharing settings (C-10, APP07-F031). Turning public links off revokes every existing public link,
 * so turning it back on later never silently re-opens them. Turning external sharing off blocks NEW
 * external invitations; existing external recipients keep access until the owner removes them
 * (stricter visibility keeps invitees — APP07-F033.1); the Share tab offers "Remove external access".
 */
export function updateSharingSettings(userId: string, patch: SharingSettingsPatch): { settings: UserSettings; linksRevoked: number } {
  const settings = updateSettings(userId, patch);
  const linksRevoked = patch.publicLinksAllowed === false ? revokeAllPublicLinksForOwner(userId) : 0;
  return { settings, linksRevoked };
}
