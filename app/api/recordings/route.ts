import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import {
  activeHostSession,
  createRecordingSession,
  listRecentSessions,
  meetingDevices,
  sessionView,
} from '@/server/services/cs04-capture/sessions';
import { resolveJoinCode } from '@/server/services/cs04-capture/join-codes';
import { db } from '@/server/db';

/**
 * Recording sessions (CS-04).
 * GET  ?active=1 → the account's running meeting (APP07-F018 "Join this meeting as a microphone, or start a separate meeting?")
 * GET           → recent sessions
 * POST          → create a session after consent (APP07-F016 Rule A) — new, resume (APP07-F023) or join (APP01-F058)
 */
export const GET = authed({}, async ({ req, user }) => {
  if (req.nextUrl.searchParams.get('active')) {
    const s = activeHostSession(user.id);
    if (!s) return { active: null };
    const m = getMeeting(s.meeting_id);
    return {
      active: {
        sessionId: s.id,
        meetingId: s.meeting_id,
        title: m?.title ?? 'Meeting',
        state: s.state,
        startedAt: s.started_at,
        deviceLabel: s.device_label,
        devices: meetingDevices(s.meeting_id),
      },
    };
  }
  return {
    sessions: listRecentSessions(user.id, 30).map((s) => ({
      id: s.id,
      meetingId: s.meeting_id,
      state: s.state,
      deviceLabel: s.device_label,
      startedAt: s.started_at,
      endedAt: s.ended_at,
      createdAt: s.created_at,
    })),
  };
});

const Create = z.object({
  mode: z.enum(['new', 'resume', 'join']),
  clientRequestId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  consent: z.object({
    wordingVersion: z.string().min(1).max(64),
    confirmedAtClient: z.number().int().nullable().optional(),
  }),
  title: z.string().max(200).nullable().optional(),
  calendarEventId: z.string().max(200).nullable().optional(),
  calendarTitle: z.string().max(200).nullable().optional(),
  calendarEndsAt: z.number().int().nullable().optional(),
  templateId: z.string().max(100).nullable().optional(),
  processingMode: z.enum(['on_device', 'cloud']).optional(),
  resumeMeetingId: z.string().max(64).nullable().optional(),
  joinCode: z.string().max(16).nullable().optional(),
  joinMeetingId: z.string().max(64).nullable().optional(),
  allowConcurrent: z.boolean().optional(),
  deviceLabel: z.string().max(120).nullable().optional(),
  deviceKind: z.enum(['computer', 'phone']).default('computer'),
  clockOffsetMs: z.number().nullable().optional(),
  context: z.record(z.string(), z.unknown()).optional(),
});

export const POST = authed<z.infer<typeof Create>>({ body: Create }, async ({ user, body }) => {
  let hostSessionId: string | null = null;
  if (body.mode === 'join') {
    if (body.joinCode) {
      hostSessionId = resolveJoinCode(user.id, body.joinCode).host.id;
    } else if (body.joinMeetingId) {
      const host = activeHostSession(user.id);
      if (!host || host.meeting_id !== body.joinMeetingId) {
        const live = db().get<{ id: string }>(
          `SELECT s.id FROM recording_sessions s JOIN capture_session_meta m ON m.session_id = s.id
            WHERE s.meeting_id = ? AND s.owner_id = ? AND m.role = 'host' AND s.state IN ('recording','paused','interrupted') ORDER BY s.created_at DESC LIMIT 1`,
          [body.joinMeetingId, user.id],
        );
        hostSessionId = live?.id ?? null;
      } else {
        hostSessionId = host.id;
      }
      if (!hostSessionId) throw badRequest('That meeting is not recording right now.');
    } else {
      throw badRequest('Enter the join code shown on the recording device.');
    }
  }
  // APP01-F055.1: the start context (template, mode, preferences) is kept with the session; small by design.
  if (body.context && JSON.stringify(body.context).length > 4000) throw badRequest('Recording preferences are too large.');
  const context = body.context;
  const s = createRecordingSession({
    userId: user.id,
    mode: body.mode,
    clientRequestId: body.clientRequestId,
    consent: body.consent,
    title: body.title,
    calendarEventId: body.calendarEventId,
    calendarTitle: body.calendarTitle,
    calendarEndsAt: body.calendarEndsAt,
    templateId: body.templateId,
    processingMode: body.processingMode,
    resumeMeetingId: body.resumeMeetingId,
    hostSessionId,
    allowConcurrent: body.allowConcurrent,
    deviceLabel: body.deviceLabel,
    deviceKind: body.deviceKind,
    clockOffsetMs: body.clockOffsetMs,
    context,
  });
  return { session: sessionView(s, user.id) };
});
