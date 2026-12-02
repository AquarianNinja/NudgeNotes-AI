import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { ExportOptions, PackageSelection, previewExport } from '@/server/services/cs16-lifecycle/export-service';

type P = { meetingId: string };

const Body = z.object({ options: ExportOptions.default({}), package: PackageSelection.nullable().default(null) });

/** POST — preview of an export: file names and the document content (APP01-F023 "previews"). Records nothing. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => previewExport(user.id, params.meetingId, body.options, body.package));
