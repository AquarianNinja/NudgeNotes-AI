import { requireUser } from '@/server/lib/page-auth';
import { getSession, sessionView } from '@/server/services/cs04-capture/sessions';
import { capturePrefsFor } from '@/server/services/cs04-capture/prefs';
import { RecorderWorkspace } from '@/components/recording/RecorderWorkspace';

export const metadata = { title: 'Recording' };

/**
 * /record/[sessionId] — recorder workspace. The id is the server session id, or this device's local
 * recording key when the recording started offline (the session is created when back online).
 */
export default async function RecordingPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const user = await requireUser(`/record/${sessionId}`);
  const s = getSession(sessionId);
  const view = s && s.owner_id === user.id ? sessionView(s, user.id) : null;
  return (
    <RecorderWorkspace
      ownerId={user.id}
      routeId={sessionId}
      initialPrefs={capturePrefsFor(user.id)}
      initialSession={
        view
          ? {
              id: view.id,
              meetingId: view.meetingId,
              role: view.role,
              state: view.state,
              baseSample: view.baseSample,
              hostState: view.hostState,
              meeting: view.meeting ? { id: view.meeting.id, title: view.meeting.title, status: view.meeting.status, lifecycleState: view.meeting.lifecycleState } : null,
              devices: view.devices,
              timeline: view.timeline,
            }
          : null
      }
    />
  );
}
