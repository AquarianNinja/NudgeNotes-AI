import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { capturePrefsFor } from '@/server/services/cs04-capture/prefs';
import { PageHeader } from '@/components/ui';
import { RecordStart, type ResumeInfo } from '@/components/recording/RecordStart';

export const metadata = { title: 'Record' };

/** APP07-F023: resume window (setting resumeWindowDays, OQ-43 placeholder default). */
function resumeInfo(meetingId: string, userId: string, windowDays: number): ResumeInfo | null {
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== userId || m.lifecycle_state !== 'active') return null;
  const lastEnd = m.ended_at ?? m.started_at ?? m.created_at;
  const allowed = Date.now() - lastEnd <= windowDays * 86_400_000;
  return {
    meetingId: m.id,
    title: m.title,
    endedAt: m.ended_at,
    durationMs: m.duration_ms,
    allowed,
    reason: allowed ? null : `Meetings can be resumed for ${windowDays} days after they end (adjustable in Recording settings). Start a new meeting instead.`,
    windowDays,
    calendarEndsAt: null,
  };
}

/** /record — start screen (APP02-F039), resume a saved meeting via ?resume=<meetingId> (APP07-F023). */
export default async function RecordPage({ searchParams }: { searchParams: Promise<{ resume?: string; separate?: string; join?: string; meeting?: string; event?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser(sp.resume ? `/record?resume=${encodeURIComponent(sp.resume)}` : '/record');
  const prefs = capturePrefsFor(user.id);

  const resume = sp.resume ? resumeInfo(sp.resume, user.id, prefs.resumeWindowDays) : null;
  const resumeMissing = !!sp.resume && !resume;

  return (
    <div>
      <PageHeader
        eyebrow="Capture"
        title={resume ? 'Resume recording' : 'Record'}
        subtitle={
          resumeMissing
            ? 'That meeting could not be found, so you can start a new one instead.'
            : 'Record with this device’s microphone. Audio is saved continuously on this device and uploaded to your private cloud library.'
        }
      />
      <RecordStart
        ownerId={user.id}
        wording={{ version: CONSENT_WORDING.version, recording: CONSENT_WORDING.recording, legalStatus: CONSENT_WORDING.legalStatus }}
        initialPrefs={prefs}
        resume={resume}
        separate={sp.separate === '1'}
        joinMeetingId={sp.join === 'channel' ? (sp.meeting ?? null) : (sp.join ?? null)}
        initialEventId={sp.event ?? null}
      />
    </div>
  );
}
