import { SharingSettings } from '@/components/share/SharingSettings';

export const metadata = { title: 'Sharing settings' };

/** Personal sharing settings (C-10, APP07-F031). They govern sharing until organisation policy (APP07-F030, Later) ships. */
export default function SharingSettingsPage() {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="mb-2 text-[20px] font-semibold tracking-tight">Sharing</h2>
      <p className="mb-4 max-w-2xl text-[13.5px] text-fg-2">Meetings are private by default. You choose who sees what, meeting by meeting.</p>
      <SharingSettings />
    </div>
  );
}
