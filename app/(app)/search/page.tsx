import { requireUser } from '@/server/lib/page-auth';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { PageHeader } from '@/components/ui';
import { SearchView, type SearchState, type SearchTab } from '@/components/search/SearchView';

export const metadata = { title: 'Search' };

const TABS: SearchTab[] = ['results', 'timeline', 'passages', 'thoughts'];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(',')).filter(Boolean);
const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');

/** Search (APP07-F047, APP02-F019/F020): library-wide and in-meeting keyword search, topic timeline, saved passages, My Thoughts. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser('/search');
  const sp = await searchParams;
  const meetingId = one(sp.meetingId) || null;
  const scoped = meetingId ? getMeeting(meetingId) : null;
  const ownScoped = scoped && scoped.owner_id === user.id && scoped.lifecycle_state === 'active' ? scoped : null;
  const tab = one(sp.tab) as SearchTab;
  const initial: SearchState = {
    q: one(sp.q).slice(0, 200),
    mode: one(sp.mode) === 'exact' ? 'exact' : 'approximate',
    tab: TABS.includes(tab) ? tab : 'results',
    sources: many(sp.source),
    kinds: many(sp.kind),
    tags: many(sp.tag),
    from: date(one(sp.from)),
    to: date(one(sp.to)),
    speaker: one(sp.speaker).slice(0, 80),
    meetingId: ownScoped ? ownScoped.id : null,
  };
  return (
    <div>
      <PageHeader title="Search" subtitle="Find anything said or written in your meetings — and jump straight to the moment in the recording." />
      <SearchView initial={initial} scopedMeetingTitle={ownScoped?.title ?? null} />
    </div>
  );
}
