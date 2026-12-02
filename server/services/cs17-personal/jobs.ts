import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { fireReminder, REMINDER_JOB } from './reminders';

/** CS-17 job handlers. `reminder.fire` is enqueued by the scheduler (X-03) for diary reminders (APP07-F024). */
registerJobHandler(REMINDER_JOB, async ({ payload }) => fireReminder(String(payload.reminderId ?? '')));
