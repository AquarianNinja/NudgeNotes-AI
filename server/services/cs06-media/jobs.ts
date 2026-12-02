import 'server-only';
import { db } from '@/server/db';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError } from '@/server/jobs/types';
import { log } from '@/server/lib/log';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { getAsset, listAssets } from '@/server/services/cs03-storage/media-store';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { runImportJob } from './imports';
import { ASSESS_JOB, assessAsset, getMediaPrefs, notifyMedia, runEnhancement, setEnhancementState, type EnhancementRow } from './enhance';
import { FfmpegError } from './ffmpeg';
import { MIGRATE_JOB, runMigrationJob } from './migration/studio';

/** CS-06 job handlers: media.import (APP02-F033), media.enhance (APP09-F001), media.migrate (APP07-F051). */
registerJobHandler(JOB_KINDS.importMedia, runImportJob);

registerJobHandler(JOB_KINDS.enhanceAudio, async (ctx) => {
  const meetingId = String(ctx.payload.meetingId ?? '');
  const ids = (ctx.payload.enhancementIds as string[] | undefined) ?? [];
  const m = getMeeting(meetingId);
  if (!m || m.lifecycle_state !== 'active') throw new FatalJobError('meeting_unavailable', 'This meeting is no longer available.', false);
  const rows = ids.map((id) => db().get<EnhancementRow>('SELECT * FROM audio_enhancements WHERE id = ?', [id])).filter((r): r is EnhancementRow => !!r);
  try {
    // Health first (the machine passes through Assessing), then decide whether anything needs doing.
    const state = getMediaPrefs(meetingId).enhancementState;
    if (state === 'not_assessed' || state === 'failed') setEnhancementState(meetingId, 'assessing', m.owner_id);
    const resolved: string[] = [];
    for (const r of rows) {
      const src = getAsset(r.source_asset_id);
      if (!src) continue;
      const a = await assessAsset(src, ctx.signal);
      resolved.push(r.mode === 'automatic' ? a.recommendation.mode : r.mode);
    }
    if (getMediaPrefs(meetingId).enhancementState === 'assessing') setEnhancementState(meetingId, 'assessed', m.owner_id);
    const nothingToDo = resolved.length > 0 && resolved.every((x) => x === 'none');
    setEnhancementState(meetingId, nothingToDo ? 'skipped' : 'enhancing', m.owner_id);
    notifyMedia(m.owner_id, meetingId);
    let anyEnhanced = false;
    for (let i = 0; i < rows.length; i++) {
      const rep = await runEnhancement(rows[i].id, {
        signal: ctx.signal,
        onProgress: (p) => ctx.progress({ progress: (i + p) / rows.length, stage: rows.length > 1 ? `Enhancing channel ${i + 1} of ${rows.length}` : 'Enhancing audio' }),
      });
      if (rep.enhancedAssetId) anyEnhanced = true;
      ctx.heartbeat();
    }
    if (!nothingToDo) setEnhancementState(meetingId, anyEnhanced ? 'enhanced' : 'failed', m.owner_id);
    notifyMedia(m.owner_id, meetingId);
    return { enhanced: anyEnhanced };
  } catch (err) {
    if (ctx.signal.aborted) throw err;
    const code = err instanceof FfmpegError ? err.code : 'enhancement_failed';
    for (const r of rows) db().run("UPDATE audio_enhancements SET state = 'failed', error_code = ?, updated_at = ? WHERE id = ? AND state = 'enhancing'", [code, Date.now(), r.id]);
    setEnhancementState(meetingId, 'failed', m.owner_id);
    notifyMedia(m.owner_id, meetingId);
    log.errorOf('enhance.failed', err, { meetingId });
    if (err instanceof FfmpegError && err.code === 'ffmpeg_missing') throw new FatalJobError('ffmpeg_missing', 'Audio processing is not available on this server (ffmpeg was not found).', true);
    throw new FatalJobError('enhancement_failed', 'The enhanced version could not be created. Your original audio is unchanged.', true);
  }
});

registerJobHandler(MIGRATE_JOB, runMigrationJob);

registerJobHandler(ASSESS_JOB, async (ctx) => {
  const meetingId = String(ctx.payload.meetingId ?? '');
  const m = getMeeting(meetingId);
  if (!m || m.lifecycle_state !== 'active') throw new FatalJobError('meeting_unavailable', 'This meeting is no longer available.', false);
  const canon = listAssets(meetingId, ['canonical']);
  const state = getMediaPrefs(meetingId).enhancementState;
  if (['not_assessed', 'failed', 'skipped'].includes(state)) setEnhancementState(meetingId, 'assessing', m.owner_id);
  try {
    let needsWork = false;
    for (let i = 0; i < canon.length; i++) {
      ctx.progress({ progress: i / Math.max(1, canon.length), stage: 'Checking audio health' });
      const a = await assessAsset(canon[i], ctx.signal, { force: true });
      if (a.verdict !== 'good') needsWork = true;
    }
    if (getMediaPrefs(meetingId).enhancementState === 'assessing') setEnhancementState(meetingId, needsWork ? 'assessed' : 'skipped', m.owner_id);
    notifyMedia(m.owner_id, meetingId);
    return { assessed: canon.length };
  } catch (err) {
    if (ctx.signal.aborted) throw err;
    if (getMediaPrefs(meetingId).enhancementState === 'assessing') setEnhancementState(meetingId, 'failed', m.owner_id);
    notifyMedia(m.owner_id, meetingId);
    log.errorOf('assess.failed', err, { meetingId });
    throw new FatalJobError('assessment_failed', 'The audio health check could not run. Your audio is unchanged.', true);
  }
});
