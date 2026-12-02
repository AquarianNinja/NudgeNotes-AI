import 'server-only';
import { z } from 'zod';
import { WEEKDAYS } from './tz';

/** Request schemas for the booking scheduler (APP10-F003). */
const Hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/, 'Use HH:MM');
const Window = z.object({ start: Hm, end: Hm }).refine((w) => w.start < w.end, { message: 'End must be after start' });

export const WorkingHoursSchema = z.partialRecord(z.enum(WEEKDAYS), z.array(Window).max(4));

export const PageBody = z.object({
  slug: z.string().min(3).max(48),
  title: z.string().min(1).max(120),
  description: z.string().max(1000).nullable().optional(),
  timezone: z.string().min(1).max(64),
  enabled: z.boolean().optional(),
  workingHours: WorkingHoursSchema.optional(),
  minNoticeMinutes: z.number().int().min(0).max(30 * 24 * 60).optional(),
  bufferBeforeMinutes: z.number().int().min(0).max(240).optional(),
  bufferAfterMinutes: z.number().int().min(0).max(240).optional(),
  dailyLimit: z.number().int().min(1).max(50).nullable().optional(),
  horizonDays: z.number().int().min(1).max(365).optional(),
  slotStepMinutes: z.number().int().min(5).max(240).optional(),
  videoMode: z.enum(['personal', 'zoom', 'google_meet', 'teams', 'none']).optional(),
  personalLink: z.string().max(2000).nullable().optional(),
  recordingNotice: z.boolean().optional(),
  markForBot: z.boolean().optional(),
  addToCalendar: z.boolean().optional(),
  reminderMinutes: z.array(z.number().int().min(5).max(7 * 24 * 60)).max(3).optional(),
});

export const QuestionSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,32}$/),
  label: z.string().min(1).max(200),
  type: z.enum(['text', 'textarea', 'select']),
  required: z.boolean(),
  options: z.array(z.string().min(1).max(100)).max(20).optional(),
});

export const TypeBody = z.object({
  slug: z.string().min(3).max(48),
  name: z.string().min(1).max(120),
  description: z.string().max(1000).nullable().optional(),
  durationMinutes: z.number().int().min(5).max(480),
  requiresApproval: z.boolean().optional(),
  questions: z.array(QuestionSchema).max(10).optional(),
  enabled: z.boolean().optional(),
  position: z.number().int().min(0).max(100).optional(),
  price: z.object({ amount: z.number().positive(), currency: z.string().length(3) }).nullable().optional(),
});
