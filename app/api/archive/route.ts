import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { archiveView, listArchives, requestArchive } from '@/server/services/cs16-lifecycle/archive';

/** GET — recent account archives (APP01-F023.3). */
export const GET = authed({}, async ({ user }) => ({ archives: listArchives(user.id).map(archiveView) }));

const Body = z.object({ includePrivate: z.boolean().default(true) });

/** POST — start building a full account archive (job `archive.build`). Folder 06 is included by default. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => ({ archive: archiveView(requestArchive(user.id, { includePrivate: body.includePrivate })) }));
