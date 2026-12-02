import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { finalizeRecording } from './finalize';

/** CS-04 job handlers (registered via server/jobs/handlers.ts). */
registerJobHandler(JOB_KINDS.finalizeRecording, finalizeRecording);
