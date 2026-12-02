import { InsetGroup } from '@/components/ui';
import { SettingNumber, SettingSelect, SettingSwitch } from '@/components/app/SettingControls';

export const metadata = { title: 'Recording settings' };

/** Recording defaults (APP01-F007.3, F060, F061, F062, APP07-F022, APP07-F023). Values marked OQ-xx are placeholders. */
export default function RecordingSettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <InsetGroup title="Capture" footer="Recording limits can be extended during a meeting without interrupting it (APP07-F022).">
        <SettingNumber k="maxRecordingMinutes" label="Default recording limit" min={5} max={600} suffix="min" description="Warns before the limit; you can extend." />
        <SettingSelect
          k="feedbackProfile"
          label="Sounds and haptics"
          description="Played only after the recorder confirms a state change."
          options={[
            { value: 'silent', label: 'Silent' },
            { value: 'haptics_only', label: 'Haptics only' },
            { value: 'sounds_only', label: 'Sounds only' },
            { value: 'sounds_haptics', label: 'Sounds + haptics' },
          ]}
        />
        <SettingNumber k="shortRecordingSeconds" label="Ask Keep or Discard for recordings shorter than" min={3} max={120} suffix="sec" />
      </InsetGroup>

      <InsetGroup title="Forgot to stop" footer="Default thresholds are placeholders pending product decision (OQ-31). Recordings always save.">
        <SettingNumber k="silencePromptMinutes" label="Ask “Still recording?” after silence of" min={1} max={120} suffix="min" />
        <SettingNumber k="stillRecordingTimeoutSeconds" label="Stop automatically if nobody answers within" min={30} max={1800} suffix="sec" />
      </InsetGroup>

      <InsetGroup title="Interruptions" footer="Automatic resume never reactivates your microphone after a crash, reboot or closed tab (APP01-F007.6). Default threshold pending OQ-51.">
        <SettingSwitch k="autoResumeShortInterruptions" label="Resume automatically after short interruptions" description="Only in the same session, with valid consent and an available microphone. Gaps are marked." />
        <SettingNumber k="autoResumeThresholdSeconds" label="Short interruption means up to" min={5} max={300} suffix="sec" />
        <SettingNumber k="resumeWindowDays" label="Saved meetings can be resumed for" min={1} max={90} suffix="days" description="Placeholder default (OQ-43)." />
      </InsetGroup>

      <InsetGroup title="Uploads" footer="Browsers expose the connection type only on some devices. Where it is unknown, Wi‑Fi only behaves like Wi‑Fi and mobile data and we tell you so in the Processing Center.">
        <SettingSelect
          k="uploadPreference"
          label="Upload recordings for cloud processing"
          options={[
            { value: 'wifi_only', label: 'Wi‑Fi only (recommended)' },
            { value: 'wifi_and_mobile', label: 'Wi‑Fi and mobile data' },
            { value: 'manual', label: 'Manual upload only' },
          ]}
        />
      </InsetGroup>

      <InsetGroup title="Discarded recordings">
        <SettingNumber k="recentlyDiscardedDays" label="Keep in Recently Discarded for" min={1} max={30} suffix="days" />
      </InsetGroup>
    </div>
  );
}
