import { Card, CardHeader, Pill } from '@/components/ui';

/** Situation-based live vs post-meeting naming (APP07-F014) — what applies to this meeting on the web. */
export function SituationCard({
  situation,
  recognition,
}: {
  situation: { situation: string; live: string[]; after: string[]; note: string };
  recognition: { enabled: boolean; message: string };
}) {
  return (
    <Card>
      <CardHeader title="How speakers get their names" subtitle={situation.note} />
      <div className="grid gap-4 px-5 pb-5 pt-4 sm:grid-cols-2">
        <div>
          <div className="label-caps mb-2">While recording</div>
          {situation.live.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {situation.live.map((x) => (
                <li key={x}>
                  <Pill>{x}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-fg-2">No live phase.</p>
          )}
        </div>
        <div>
          <div className="label-caps mb-2">After the meeting</div>
          <ul className="flex flex-wrap gap-1.5">
            {situation.after.map((x) => (
              <li key={x}>
                <Pill tone="info">{x}</Pill>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[12.5px] text-fg-2 sm:col-span-2">
          Unknown speakers always stay “Speaker N” — names are never guessed. {recognition.enabled ? recognition.message : 'Recognising returning speakers across meetings is not available yet (pending legal sign-off).'}
        </p>
      </div>
    </Card>
  );
}
