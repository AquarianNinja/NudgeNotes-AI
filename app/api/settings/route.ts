import { authed, badRequest } from '@/server/lib/http';
import { getSettings, SettingsSchema, updateSettings } from '@/server/services/cs01-identity/settings';
import { revokeAllPublicLinksForOwner } from '@/server/services/cs15-access/links';

export const GET = authed({}, async ({ user }) => ({ settings: getSettings(user.id) }));

/** Partial update. Unknown keys are rejected; values are validated against SettingsSchema. */
export const PATCH = authed({ body: SettingsSchema.partial() }, async ({ user, body }) => {
  if (!body || Object.keys(body).length === 0) throw badRequest('Nothing to update');
  const settings = updateSettings(user.id, body);
  // APP07-F035: turning public links off revokes every live link immediately (not lazily on next open),
  // so switching the setting back on can never resurrect an old link.
  const linksRevoked = body.publicLinksAllowed === false ? revokeAllPublicLinksForOwner(user.id) : 0;
  return { settings, linksRevoked };
});
