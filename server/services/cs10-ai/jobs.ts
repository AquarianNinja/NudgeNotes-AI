import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { CS10_JOB_KINDS } from './runs';
import { runNotesJob } from './notes';
import { runPersonalSummaryJob } from './personal-summary';
import { runMindNoteJob } from './mindnote';
import { runInfographicJob, runScorecardJob } from './insights';
import { runReportJob } from './reports';

/**
 * CS-10 job handlers. All are idempotent per job: ai_runs pins the template version (APP01-F039.1) and
 * every output is a new immutable version, so a re-leased job never overwrites anything.
 *   notes.generate          APP01-F022 / F039 / APP07-F043 / APP07-F045 (payload: meetingId, transcriptVersionId,
 *                           templateVersionId?, automatic?, userApproved?, sectionKey?, baseVersionId?)
 *   notes.personal_summary  APP07-F042
 *   mindnote.generate       UF-01
 *   infographic.generate    APP13-F002
 *   scorecard.generate      APP01-F039.2 / APP06-F002
 *   report.run              APP12-F001 (manual and scheduled via cs20-notify scheduler)
 */
registerJobHandler(CS10_JOB_KINDS.notes, runNotesJob);
registerJobHandler(CS10_JOB_KINDS.personalSummary, runPersonalSummaryJob);
registerJobHandler(CS10_JOB_KINDS.mindnote, runMindNoteJob);
registerJobHandler(CS10_JOB_KINDS.infographic, runInfographicJob);
registerJobHandler(CS10_JOB_KINDS.scorecard, runScorecardJob);
registerJobHandler(CS10_JOB_KINDS.report, runReportJob);
