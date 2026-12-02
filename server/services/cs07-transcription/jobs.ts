import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { runTranscriptionJob } from './run';

/** CS-07 job handlers: transcription.run (cloud engines; on-device engines run in the browser). */
registerJobHandler(JOB_KINDS.transcribe, runTranscriptionJob);
