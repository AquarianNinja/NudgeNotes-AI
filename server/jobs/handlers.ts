import 'server-only';

/**
 * Side-effect imports: each service's jobs.ts calls registerJobHandler().
 * Module owners append exactly one line here for their service.
 */
import '@/server/services/cs20-notify/jobs';
import '@/server/services/cs11-knowledge/jobs';
import '@/server/services/cs12-actions/jobs';
import '@/server/services/cs17-personal/jobs';
import '@/server/services/cs18-chat/jobs';
import '@/server/services/cs10-ai/jobs';
import '@/server/services/cs04-capture/jobs';
import '@/server/services/cs08-speakers/jobs';
import '@/server/services/cs09-text/jobs';
import '@/server/services/cs06-media/jobs';
import '@/server/services/cs07-transcription/jobs';
import '@/server/services/cs13-calendar/jobs';
import '@/server/services/cs16-lifecycle/jobs';
import '@/server/services/cs14-consent-privacy/redaction/jobs';
