import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { MIGRATION_MAX_FILE_BYTES, MIGRATION_MAX_FILES } from '@/server/services/cs06-media/config';
import { previewMigration } from '@/server/services/cs06-media/migration/studio';

/**
 * Migration Studio preview (APP07-F051). Export files arrive base64-encoded in JSON (they are small text/DOCX
 * files); nothing is imported until the owner confirms the preview.
 */
const Body = z.object({
  sourceHint: z.enum(['otter', 'granola']).nullable().optional(),
  files: z
    .array(z.object({ name: z.string().trim().min(1).max(255), data: z.string().max(Math.ceil((MIGRATION_MAX_FILE_BYTES * 4) / 3) + 8) }))
    .min(1)
    .max(MIGRATION_MAX_FILES),
});

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const files = body.files.map((f) => {
    const data = Buffer.from(f.data, 'base64');
    if (!data.byteLength) throw badRequest('One of the files is empty.', { name: f.name });
    return { name: f.name, data };
  });
  return { batch: await previewMigration(user.id, files, body.sourceHint ?? null) };
});
