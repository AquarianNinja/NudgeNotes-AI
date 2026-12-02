import Link from 'next/link';
import { ArrowUpRight, Trash2, UserX } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { InsetGroup, InsetRow } from '@/components/ui';
import { SettingNumber, SettingSelect, SettingSwitch } from '@/components/app/SettingControls';
import { TrainingOptIn } from '@/components/lifecycle/TrainingOptIn';
import { ArchivePanel } from '@/components/lifecycle/ArchivePanel';
import { ClosureGraceBanner } from '@/components/lifecycle/ClosureGraceBanner';

export const metadata = { title: 'Privacy & data' };

const linkCls = 'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-divider px-4 text-[13.5px] font-medium hover:bg-surface-2';

/**
 * Privacy & data (APP02-F035 AI training, APP05-F003.1 suggestions, APP07-F010 export default,
 * APP01-F060 retention, APP01-F023.3 archive, APP02-F037 where data goes, APP02-F036 closure).
 */
export default async function PrivacySettingsPage() {
  await requireUser('/settings/privacy');
  return (
    <div className="flex flex-col gap-8">
      <ClosureGraceBanner />

      <TrainingOptIn />

      <InsetGroup title="Sensitive content" footer="Suggestions are always marked unconfirmed and are never applied automatically. The pattern check runs without AI; the optional AI pass uses your plan or key and respects your budgets.">
        <SettingSwitch k="sensitiveSuggestions" label="Suggest sensitive content to redact" description="Card numbers, bank details, IDs, passwords and keys." />
      </InsetGroup>

      <InsetGroup title="Exports" footer="Exports are free on every plan. My Thoughts are never included unless you turn them on for that export. Default for private contact names is a placeholder pending product decision (OQ-39).">
        <SettingSelect
          k="contactNameExportDefault"
          label="Private contact names in exports"
          description="What the export prompt starts with."
          options={[
            { value: 'ask', label: 'Ask me every time' },
            { value: 'speaker_n', label: 'Use “Speaker 1, 2…”' },
          ]}
        />
      </InsetGroup>

      <InsetGroup title="Discarded meetings" footer="Discarded meetings are hidden from search, AI answers and the Action Center straight away, and their shared links are revoked.">
        <SettingNumber k="recentlyDiscardedDays" label="Keep in Recently Discarded for" min={1} max={30} suffix="days" />
        <InsetRow
          label="Recently Discarded"
          description="Restore meetings or delete them permanently."
          control={
            <Link href="/recently-discarded" className={linkCls}>
              <Trash2 className="size-4" aria-hidden /> Open
            </Link>
          }
        />
      </InsetGroup>

      <ArchivePanel />

      <InsetGroup title="Where your data goes">
        <InsetRow
          label="Providers and what they keep"
          description="Which services process your meetings, when, and under whose terms."
          control={
            <Link href="/where-your-data-goes" className={linkCls}>
              View <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          }
        />
      </InsetGroup>

      <InsetGroup title="Account">
        <InsetRow
          label="Close account"
          description="Export first, then a 30-day grace period with restore."
          control={
            <Link href="/settings/close-account" className={`${linkCls} text-danger-fg`}>
              <UserX className="size-4" aria-hidden /> Close account
            </Link>
          }
        />
      </InsetGroup>
    </div>
  );
}
