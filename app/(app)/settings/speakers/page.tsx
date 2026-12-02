import { InsetGroup } from '@/components/ui';
import { SettingSelect, SettingSwitch } from '@/components/app/SettingControls';
import { ContactsManager } from '@/components/speakers/ContactsManager';
import { RecognitionSection } from '@/components/speakers/RecognitionSection';
import { requireUser } from '@/server/lib/page-auth';

export const metadata = { title: 'Speaker settings' };

/**
 * Settings → Speakers (CS-08): APP07-F008 suggestions switch (auto-apply placeholder OQ-38),
 * APP07-F010 export default for contact names (OQ-39), APP07-F003.1 private contacts,
 * APP07-F012 Speaker Recognition and Learning (flag-gated, RG-02), APP07-F014 web rules.
 */
export default async function SpeakerSettingsPage() {
  await requireUser();
  return (
    <div className="flex flex-col gap-8">
      <InsetGroup
        title="Names from the conversation"
        footer="Suggestions use cloud AI on the transcript (never your contacts) and are metered like other AI work. Local Only meetings are never sent. Unknown speakers always stay “Speaker N”."
      >
        <SettingSwitch k="speakerClueSuggestions" label="Suggest speaker names from the conversation" description="Self-introductions and people addressed by name, with confidence and excerpts to review." />
        <SettingSwitch
          k="speakerClueAutoApply"
          label="Apply very confident names automatically"
          description="Off by default. The confidence threshold is a placeholder pending a product decision (OQ-38); names applied this way are marked and can be undone."
        />
      </InsetGroup>

      <InsetGroup title="Exports" footer="When you export a meeting that shows private contact names, you are asked whether to include them. This sets the default answer (placeholder pending OQ-39).">
        <SettingSelect
          k="contactNameExportDefault"
          label="Contact names in exports"
          options={[
            { value: 'ask', label: 'Ask me each time' },
            { value: 'speaker_n', label: 'Use “Speaker N”' },
          ]}
        />
      </InsetGroup>

      <section aria-labelledby="contacts-heading" className="flex flex-col gap-2">
        <h2 id="contacts-heading" className="sr-only">
          Private contacts
        </h2>
        <ContactsManager />
      </section>

      <RecognitionSection />

      <InsetGroup title="How naming works in the web app" footer="Live names from the meeting window are a desktop-app feature (APP07-F002); the web app cannot read other windows.">
        <div className="px-4 py-3 text-[13.5px] text-fg-2">
          <p>
            <span className="font-medium text-fg">Recording in the browser:</span> speakers are numbered live (“Speaker 1”, “Speaker 2”). After the meeting, names are suggested from conversation clues and your private
            contacts, and you confirm them.
          </p>
          <p className="mt-2">
            <span className="font-medium text-fg">Online calls joined from the browser:</span> the same — plus speaker labels from cloud engines that provide them.
          </p>
        </div>
      </InsetGroup>
    </div>
  );
}
