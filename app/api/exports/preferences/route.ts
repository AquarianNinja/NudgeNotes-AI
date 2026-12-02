import { authed } from '@/server/lib/http';
import { ExportPrefs, getExportPrefs, saveExportPrefs } from '@/server/services/cs16-lifecycle/export-service';

/** Saved export preferences (APP01-F023). */
export const GET = authed({}, async ({ user }) => ({ prefs: getExportPrefs(user.id) }));

const Patch = ExportPrefs.partial();

export const PUT = authed<ReturnType<typeof Patch.parse>>({ body: Patch }, async ({ user, body }) => ({ prefs: saveExportPrefs(user.id, body) }));
