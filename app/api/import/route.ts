import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { createBatch, createImport, importView, listImports, validateImportFile } from '@/server/services/cs06-media/imports';
import { chunkCount } from '@/server/services/cs06-media/uploads';

/**
 * Import (APP01-F014) and batch transcription (APP01-F015, APP02-F033).
 * POST creates one import per file (a batch when several) and returns upload sessions for the
 * chunked, resumable upload. Each file becomes exactly one meeting.
 */
const FileIn = z.object({
  filename: z.string().trim().min(1).max(255),
  mime: z.string().max(100).nullable().optional(),
  bytes: z.number().int().positive(),
  engine: z.string().min(3).max(100),
  language: z.string().min(2).max(12).default('en'),
  title: z.string().trim().max(200).nullable().optional(),
  advanced: z.boolean().optional(),
  splitChannels: z.boolean().optional(),
  preview: z
    .object({ durationMs: z.number().min(0).nullable().optional(), lastModified: z.number().nullable().optional(), hasVideo: z.boolean().nullable().optional() })
    .optional(),
});
const Body = z.object({ files: z.array(FileIn).min(1).max(200) });

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  // Validate every file first so a batch never half-starts on a bad file.
  for (const f of body.files) validateImportFile(f.filename, f.bytes, !!f.advanced);
  const batch = body.files.length > 1 ? createBatch(user.id, body.files) : null;
  const created = db().tx(() =>
    body.files.map((f) =>
      createImport({
        ownerId: user.id,
        filename: f.filename,
        mime: f.mime ?? null,
        bytes: f.bytes,
        engine: f.engine,
        language: f.language,
        title: f.title ?? null,
        advanced: f.advanced,
        splitChannels: f.splitChannels,
        batchId: batch?.id ?? null,
        preview: f.preview ?? undefined,
      }),
    ),
  );
  return {
    batchId: batch?.id ?? null,
    imports: created.map((c) => ({
      importId: c.import.id,
      uploadId: c.upload.id,
      filename: c.import.filename,
      chunkSize: c.upload.chunk_size,
      chunkCount: chunkCount(c.upload),
    })),
  };
});

export const GET = authed({}, async ({ user }) => ({ imports: listImports(user.id).map(importView) }));
