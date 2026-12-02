import { Banner, InsetGroup, InsetRow, Pill } from '@/components/ui';

export const metadata = { title: 'Local Only' };

/**
 * APP01-F004 Local Only Mode. On the web app, recordings are stored in your cloud library, so
 * Local Only is not available here (APP02-F039 / known R1 limitation). The capability list is shown
 * so the choice is transparent; the desktop and mobile apps will offer it.
 */
const CAPABILITIES = [
  { name: 'Transcription', web: 'On-device engine available in this browser; audio is still stored in your cloud library.' },
  { name: 'Meeting notes', web: 'Needs an on-device AI model (OQ-02, not yet selected).' },
  { name: 'Live transcription', web: 'On-device engine available in this browser.' },
  { name: 'Speaker identification', web: 'On-device diarization available in this browser.' },
  { name: 'Search', web: 'Keyword search runs on the server for web meetings.' },
  { name: 'Text clean-up', web: 'Rule-based clean-up runs without AI.' },
];

export default function LocalOnlyPage() {
  return (
    <div className="flex flex-col gap-6">
      <Banner tone="info" title="Local Only isn't available on the web">
        Meetings recorded or imported in the browser are saved to your private cloud library so you can open them anywhere. Choose an on-device engine to keep
        transcription inside your browser. Local Only mode — where nothing leaves your device — comes with the desktop and mobile apps.
      </Banner>
      <InsetGroup title="What Local Only covers" footer="Settings are defaults; you can override them for each meeting. There is no admin lock.">
        {CAPABILITIES.map((c) => (
          <InsetRow key={c.name} label={c.name} description={c.web} control={<Pill>Web: limited</Pill>} />
        ))}
      </InsetGroup>
    </div>
  );
}
