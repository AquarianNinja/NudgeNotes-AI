import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { updateSharingSettings } from '@/server/services/cs15-access/overview';

const Patch = z
  .object({
    publicLinksAllowed: z.boolean(),
    externalSharingAllowed: z.boolean(),
    afterMeetingSharing: z.enum(['private_by_default', 'ask_after_each_meeting']),
    shareDefaultParts: z.array(z.enum(['summary', 'notes', 'actions', 'transcript', 'audio'])).min(1).max(5),
    shareDefaultAllowDownload: z.boolean(),
    shareDefaultOnlineOnly: z.boolean(),
  })
  .partial()
  .strict();

const pick = (s: ReturnType<typeof getSettings>) => ({
  publicLinksAllowed: s.publicLinksAllowed,
  externalSharingAllowed: s.externalSharingAllowed,
  afterMeetingSharing: s.afterMeetingSharing,
  shareDefaultParts: s.shareDefaultParts,
  shareDefaultAllowDownload: s.shareDefaultAllowDownload,
  shareDefaultOnlineOnly: s.shareDefaultOnlineOnly,
});

export const GET = authed({}, async ({ user }) => ({ settings: pick(getSettings(user.id)) }));

/** Sharing settings (C-10, APP07-F031). Turning public links off revokes existing ones for good. */
export const PATCH = authed<z.infer<typeof Patch>>({ body: Patch }, async ({ user, body }) => {
  if (!Object.keys(body).length) throw badRequest('Nothing to update');
  const { settings, linksRevoked } = updateSharingSettings(user.id, body);
  return { settings: pick(settings), linksRevoked };
});
