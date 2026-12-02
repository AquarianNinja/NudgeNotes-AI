'use client';

import { usePathname } from 'next/navigation';
import { LinkTabs } from '@/components/ui';

export const MEETING_TABS = [
  { key: 'summary', seg: '', label: 'Summary' },
  { key: 'transcript', seg: 'transcript', label: 'Transcript' },
  { key: 'thoughts', seg: 'thoughts', label: 'My thoughts' },
  { key: 'actions', seg: 'actions', label: 'Actions' },
  { key: 'mindnote', seg: 'mindnote', label: 'MindNote' },
  { key: 'insights', seg: 'insights', label: 'Insights' },
  { key: 'speakers', seg: 'speakers', label: 'Speakers' },
  { key: 'audio', seg: 'audio', label: 'Audio' },
  { key: 'photos', seg: 'photos', label: 'Photos' },
  { key: 'versions', seg: 'versions', label: 'Versions' },
  { key: 'share', seg: 'share', label: 'Share' },
  { key: 'export', seg: 'export', label: 'Export' },
] as const;

export function MeetingTabs({ meetingId }: { meetingId: string }) {
  const pathname = usePathname();
  const base = `/meetings/${meetingId}`;
  const rest = pathname.slice(base.length).replace(/^\//, '').split('/')[0] ?? '';
  const active = MEETING_TABS.find((t) => t.seg === rest)?.key ?? 'summary';
  return (
    <LinkTabs
      ariaLabel="Meeting sections"
      active={active}
      className="mt-5"
      tabs={MEETING_TABS.map((t) => ({ key: t.key, label: t.label, href: t.seg ? `${base}/${t.seg}` : base }))}
    />
  );
}
