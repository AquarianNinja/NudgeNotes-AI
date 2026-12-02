import { requireUser } from '@/server/lib/page-auth';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { capturePrefsFor } from '@/server/services/cs04-capture/prefs';
import { JoinAsMicrophone } from '@/components/recording/JoinAsMicrophone';

export const metadata = { title: 'Join as a microphone' };

/** /join — a phone (or second computer) joins the running meeting as a mic channel (APP01-F058 web, APP07-F018). */
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ code?: string; meeting?: string }> }) {
  const sp = await searchParams;
  const next = sp.code ? `/join?code=${encodeURIComponent(sp.code)}` : '/join';
  const user = await requireUser(next);
  return (
    <JoinAsMicrophone
      ownerId={user.id}
      initialCode={sp.code ?? ''}
      initialMeetingId={sp.meeting ?? null}
      initialPrefs={capturePrefsFor(user.id)}
      wording={{ version: CONSENT_WORDING.version, recording: CONSENT_WORDING.recording, legalStatus: CONSENT_WORDING.legalStatus }}
    />
  );
}
