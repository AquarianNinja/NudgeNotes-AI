import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { getEngine } from '@/client/transcription/engines';
import { IMPORT_LIMITS, formatForFilename, maxFileBytes } from '@/server/services/cs06-media/config';
import { estimateForSeconds } from '@/server/services/cs07-transcription/estimate';

/**
 * Smart Import Preview estimate (APP02-F033, APP07-F022): per-file and batch totals, limit checks,
 * honest "unknown" when the browser could not read a duration.
 */
const Body = z.object({
  engine: z.string().min(3).max(100),
  advanced: z.boolean().optional(),
  files: z.array(z.object({ filename: z.string().max(255), bytes: z.number().int().min(0), durationMs: z.number().min(0).nullable() })).min(1).max(200),
});

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  if (!getEngine(body.engine)) throw badRequest('Unknown engine');
  const max = maxFileBytes(!!body.advanced);
  const files = body.files.map((f) => {
    const fmt = formatForFilename(f.filename);
    const problems: string[] = [];
    if (!fmt) problems.push('Unsupported file type.');
    if (f.bytes > max) problems.push(body.advanced ? 'Larger than the Advanced mode limit.' : 'Larger than the standard limit — turn on Advanced mode.');
    return {
      filename: f.filename,
      format: fmt?.label ?? null,
      kind: fmt?.kind ?? null,
      problems,
      estimate: f.durationMs ? estimateForSeconds(user.id, body.engine, f.durationMs / 1000) : null,
    };
  });
  const totalBytes = body.files.reduce((a, f) => a + f.bytes, 0);
  const known = body.files.filter((f) => f.durationMs);
  const totalSeconds = known.reduce((a, f) => a + (f.durationMs ?? 0) / 1000, 0);
  return {
    limits: { perFileBytes: max, perBatchBytes: IMPORT_LIMITS.perBatchBytes, advanced: !!body.advanced },
    batch: {
      totalBytes,
      overBatchLimit: totalBytes > IMPORT_LIMITS.perBatchBytes,
      durationKnownFor: known.length,
      estimate: known.length ? estimateForSeconds(user.id, body.engine, totalSeconds) : null,
    },
    files,
  };
});
