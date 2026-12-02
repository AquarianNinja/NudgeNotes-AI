import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { identityReminder } from '@/server/services/cs08-speakers/warnings';
import { contactOnlyLabels } from '@/server/services/cs08-speakers/contacts';

type P = { meetingId: string };

/**
 * For the export and share screens (APP07-F011 reminder; APP07-F010 export-time prompt for contact-only
 * names with default settings.contactNameExportDefault — OQ-39 placeholder).
 */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  getOwnedMeeting(params.meetingId, user.id);
  return {
    reminder: identityReminder(params.meetingId),
    contactOnly: contactOnlyLabels(params.meetingId),
    contactNameExportDefault: getSettings(user.id).contactNameExportDefault,
  };
});
