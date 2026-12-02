import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { runPostTranscription } from './processing';

/**
 * text.post_transcription ({ meetingId, transcriptVersionId }) — APP01-F031 before-AI replacements,
 * APP01-F034 clean-up, then ALWAYS onTranscriptFinal() so indexing, speaker suggestions and notes follow.
 */
registerJobHandler(JOB_KINDS.postTranscription, async ({ payload, progress }) => {
  progress({ progress: null, stage: 'Applying word replacements' });
  const r = await runPostTranscription(String(payload.meetingId), String(payload.transcriptVersionId));
  return { ...r };
});
