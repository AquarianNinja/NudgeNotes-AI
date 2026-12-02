import { requireUser } from '@/server/lib/page-auth';
import { TranscriptWorkspace } from '@/components/transcript/TranscriptWorkspace';

export const metadata = { title: 'Transcript' };

/** Transcript tab (CS-07: APP01-F021 editor, APP01-F008 versions, APP01-F020 multichannel, APP01-F002 on-device). */
export default async function TranscriptPage({ params, searchParams }: { params: Promise<{ meetingId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const { meetingId } = await params;
  const sp = await searchParams;
  // ?t=<ms> deep links (search results, My Thoughts, evidence chips) open the transcript at that moment.
  const t = typeof sp.t === 'string' ? Number(sp.t) : NaN;
  return <TranscriptWorkspace meetingId={meetingId} openRetranscribe={sp.retranscribe === '1'} initialMs={Number.isFinite(t) && t >= 0 ? Math.round(t) : null} />;
}
