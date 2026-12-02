import { PageHeader } from '@/components/ui';
import { DictionaryView } from '@/components/text/DictionaryView';
import { requireUser } from '@/server/lib/page-auth';

export const metadata = { title: 'Dictionary' };

const TABS = ['vocabulary', 'learned', 'replacements', 'cleanup'] as const;

/** Dictionary (CS-09): vocabulary categories, learned words, word replacements, clean-up. */
export default async function DictionaryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireUser('/dictionary');
  const { tab } = await searchParams;
  const initial = TABS.find((t) => t === tab);
  return (
    <div>
      <PageHeader
        title="Dictionary"
        subtitle="Teach transcription your words, fix what it keeps getting wrong, and choose how transcripts are tidied. Everything here is personal to you."
      />
      <DictionaryView initialTab={initial} />
    </div>
  );
}
