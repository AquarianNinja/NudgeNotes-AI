import Link from 'next/link';
import { Mic, Upload, CalendarDays, CheckSquare, Activity, ArrowRight } from 'lucide-react';
import { requireUser } from '@/server/lib/page-auth';
import { listMeetings } from '@/server/services/cs02-core/meetings';
import { upcomingEvents } from '@/server/services/cs13-calendar/now';
import { listJobs } from '@/server/services/cs05-processing/queue';
import { listActions } from '@/server/services/cs12-actions/actions';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { PageHeader, ButtonLink, EmptyState, Card, CardHeader, Pill } from '@/components/ui';
import { dayGroupLabel, formatDuration } from '@/lib/format';
import { PRODUCT_NAME } from '@/lib/brand';

export const metadata = { title: 'Home' };

const JOB_LABEL: Record<string, string> = {
  'capture.finalize': 'Saving recording',
  'media.import': 'Importing media',
  'media.enhance': 'Enhancing audio',
  'transcription.run': 'Transcribing',
  'text.post_transcription': 'Applying word replacements',
  'speakers.suggest': 'Finding speaker names',
  'knowledge.index_meeting': 'Indexing for search',
  'notes.generate': 'Generating notes',
};

function greeting(tz: string) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(new Date()));
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Active jobs, plus failures from the last 24 h (older failures live in the Processing Center). */
function visibleJobs(userId: string, now = Date.now()) {
  return listJobs(userId, { active: true, limit: 50 }).filter((j) => j.status !== 'failed' || now - j.updated_at < 86400_000);
}

export default async function HomePage() {
  const user = await requireUser();
  const meetings = listMeetings(user.id, { limit: 12 });
  let events: ReturnType<typeof upcomingEvents> = [];
  try {
    events = upcomingEvents(user.id, 5).slice(0, 4);
  } catch {
    events = [];
  }
  const active = visibleJobs(user.id);
  // Same definition as the Action Center's "Needs your attention" view (APP01-F052).
  const attention = listActions(user.id, { view: 'attention', limit: 1 }).counts.attention;
  const tz = getSettings(user.id).timezone || 'UTC';

  const groups = new Map<string, typeof meetings>();
  for (const m of meetings) {
    const l = dayGroupLabel(m.started_at ?? m.created_at);
    if (!groups.has(l)) groups.set(l, []);
    groups.get(l)!.push(m);
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(new Date())}
        title={<span className="font-serif">{greeting(tz)}, {user.displayName.split(' ')[0]}</span>}
        subtitle={`Your meetings in ${PRODUCT_NAME} are private unless you choose to share them.`}
        actions={
          <>
            <ButtonLink href="/import" icon={<Upload className="size-4" />}>
              Import
            </ButtonLink>
            <ButtonLink href="/record" variant="primary" icon={<Mic className="size-4" />}>
              Record
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={<span className="flex items-center gap-2"><CalendarDays className="size-4" aria-hidden /> Coming up</span>}
            actions={
              <Link href="/upcoming" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-fg">
                Show more <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <div className="px-5 pb-5 pt-3">
            {events.length === 0 ? (
              <div className="rounded-2xl bg-mint px-4 py-4 text-[13.5px]">
                <div className="font-medium">All set for the day</div>
                <div className="mt-0.5 text-fg-2">
                  No calendar meetings coming up.{' '}
                  <Link href="/settings/calendar" className="underline">
                    Connect a calendar
                  </Link>{' '}
                  to send a bot or start recording from an event.
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-divider">
                {events.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-medium">{e.title}</div>
                      <div className="text-[12.5px] text-fg-2">
                        {new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(e.startsAt))} · {e.attendees.length} invited
                      </div>
                    </div>
                    <ButtonLink href={`/record?event=${e.id}`} size="sm">
                      Record here
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Link href="/actions" className="block">
            <Card className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-surface-2">
              <span className="flex items-center gap-2 text-[14px] font-medium">
                <CheckSquare className="size-4" aria-hidden /> Needs your attention
              </span>
              <Pill tone={attention ? 'warning' : 'neutral'}>{attention}</Pill>
            </Card>
          </Link>
          <Link href="/processing" className="block">
            <Card className="px-5 py-4 hover:bg-surface-2">
              <span className="flex items-center gap-2 text-[14px] font-medium">
                <Activity className="size-4" aria-hidden /> Processing
              </span>
              {active.length === 0 ? (
                <p className="mt-1 text-[12.5px] text-fg-2">Nothing in progress.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1 text-[12.5px] text-fg-2">
                  {active.slice(0, 4).map((j) => (
                    <li key={j.id} className="flex justify-between gap-2">
                      <span className="truncate">{JOB_LABEL[j.kind] ?? j.kind}</span>
                      <span className="capitalize">{j.status === 'waiting' ? 'needs you' : j.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </Link>
        </div>
      </div>

      <section className="flex flex-col gap-3" aria-label="Past meetings">
        <div className="flex items-center gap-5 border-b border-divider">
          <span className="-mb-px border-b-2 border-fg pb-2.5 text-[14px] font-medium">Past</span>
          <Link href="/shared" className="-mb-px border-b-2 border-transparent pb-2.5 text-[14px] font-medium text-fg-2 hover:text-fg">
            Shared with me
          </Link>
        </div>
        {meetings.length === 0 ? (
          <EmptyState icon={<Mic className="size-5" />} title="No meetings yet" description="Record in the browser or import an audio or video file to get a transcript and notes." />
        ) : (
          [...groups.entries()].map(([label, items]) => (
            <div key={label} className="flex flex-col gap-2">
              <h3 className="label-caps px-1 pt-2">{label}</h3>
              {items.map((m) => (
                <Link key={m.id} href={`/meetings/${m.id}`} className="block">
                  <Card className="px-5 py-4 transition-colors hover:bg-surface-2">
                    <div className="truncate font-medium">{m.title}</div>
                    <div className="text-[12.5px] text-fg-2">
                      {m.started_at ? new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(m.started_at)) : ''}
                      {m.duration_ms > 0 ? ` · ${formatDuration(m.duration_ms)}` : ''}
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ))
        )}
        {meetings.length >= 12 && (
          <Link href="/meetings" className="text-[13.5px] font-medium text-accent-fg">
            All meetings →
          </Link>
        )}
      </section>
    </div>
  );
}
