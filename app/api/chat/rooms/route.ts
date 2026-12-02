import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { createRoom, roomForMeeting } from '@/server/services/cs18-chat/conversations';

/** Meeting Rooms (UF-02 R1): one per meeting, created by the meeting owner. */
export const GET = authed({}, async ({ req, user }) => {
  const meetingId = req.nextUrl.searchParams.get('meetingId');
  if (!meetingId) throw badRequest('meetingId is required');
  const room = roomForMeeting(meetingId, user.id);
  return { room: room ? { id: room.id, title: room.title } : null };
});

const Body = z.object({
  meetingId: z.string().max(64),
  title: z.string().max(120).nullish(),
  memberIds: z.array(z.string().max(64)).max(49).default([]),
});

export const POST = authed({ body: Body }, async ({ user, body }) => {
  const r = createRoom({ ownerId: user.id, meetingId: body.meetingId, title: body.title, memberIds: body.memberIds });
  return { id: r.room.id, created: r.created };
});
