'use client';

import * as React from 'react';
import { Banner, InsetGroup } from '@/components/ui';
import { SettingSelect } from '@/components/app/SettingControls';
import { useSettings } from '@/components/app/useSettings';
import { CLEANUP_MODES, cleanText, cleanupNotice, type CleanupMode, type CleanupTone } from '@/lib/text/cleanup-rules';
import { PARAGRAPH_RULE } from '@/lib/text/paragraphs';

/**
 * Clean-up defaults (APP01-F034 modes, APP01-F035 tone, APP01-F036 smart paragraphs). The live example
 * runs the same deterministic rules the server uses, in this browser.
 */
const EXAMPLE = "um so, you know, we're gonna ship the the release on Friday, uh, and the budget is $5,000";

export function CleanupDefaults() {
  const { settings } = useSettings();
  const mode = (settings?.cleanupMode as CleanupMode) ?? 'standard';
  const tone = (settings?.cleanupTone as CleanupTone) ?? 'neutral';
  const notice = cleanupNotice(mode, tone);
  const example = React.useMemo(() => cleanText(EXAMPLE, mode, { endSentence: true }).text, [mode]);
  return (
    <div className="flex flex-col gap-6">
      <InsetGroup title="Default clean-up" footer="Runs on your transcripts after word replacements. Every clean-up is a new version: the original is always kept and you can compare or undo it per meeting.">
        <SettingSelect k="cleanupMode" label="Mode" options={CLEANUP_MODES.map((m) => ({ value: m.value, label: m.label }))} description={CLEANUP_MODES.find((m) => m.value === mode)?.description} />
        <SettingSelect
          k="cleanupTone"
          label="Tone"
          description="A separate setting. How tone and mode combine is still open (OQ-22); tone needs an on-device language model."
          options={[
            { value: 'neutral', label: 'Neutral (as spoken)' },
            { value: 'formal', label: 'Formal' },
            { value: 'friendly', label: 'Friendly' },
            { value: 'concise', label: 'Concise' },
          ]}
        />
      </InsetGroup>
      {notice.message && (
        <Banner tone="info" title="Some of this needs an on-device model">
          {notice.message}
        </Banner>
      )}
      <section aria-labelledby="cleanup-example" className="rounded-[20px] border border-divider bg-surface p-5">
        <h3 id="cleanup-example" className="label-caps mb-3">
          Example
        </h3>
        <dl className="grid gap-3 text-[14px] sm:grid-cols-2">
          <div>
            <dt className="text-[12.5px] text-fg-2">As transcribed</dt>
            <dd className="mt-1">{EXAMPLE}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-fg-2">{CLEANUP_MODES.find((m) => m.value === mode)?.label}</dt>
            <dd className="mt-1">{example}</dd>
          </div>
        </dl>
        <p className="mt-3 text-[12.5px] text-fg-2">Figures, dates, names, commitments and “not” are never changed — if a clean-up would alter one, that line is left as transcribed.</p>
      </section>
      <section className="rounded-[20px] border border-divider bg-surface p-5">
        <h3 className="label-caps mb-2">Smart paragraphs</h3>
        <p className="text-[13.5px] text-fg-2">
          A new paragraph starts whenever the speaker changes. Long stretches from one speaker are broken into paragraphs of about {PARAGRAPH_RULE.maxWords} words or {PARAGRAPH_RULE.maxSentences} sentences, always at the end of
          a sentence.
        </p>
      </section>
    </div>
  );
}
