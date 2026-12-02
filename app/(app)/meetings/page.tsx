import { MeetingsLibrary } from './MeetingsLibrary';
import { PageHeader, ButtonLink } from '@/components/ui';
import { Mic, Upload, Trash2 } from 'lucide-react';

export const metadata = { title: 'Meetings' };

/**
 * Personal cloud meeting library (APP01-F067.1). On the web every meeting that is not Local Only is stored
 * in the account and listed here (Local Only is unavailable on the web, APP02-F039). Launch sync safeguards:
 * offline capture/upload queues (CS-04/CS-05), version conflict checks on every edit (CS-02 versioning,
 * meetings.row_version) and no silent overwrites.
 */
export default function MeetingsPage() {
  return (
    <div>
      <PageHeader
        title="Meetings"
        subtitle="Everything you've recorded, imported or had a bot attend. Private unless you share it."
        actions={
          <>
            <ButtonLink href="/recently-discarded" variant="ghost" size="sm" icon={<Trash2 className="size-4" />}>
              Recently discarded
            </ButtonLink>
            <ButtonLink href="/import" icon={<Upload className="size-4" />}>
              Import
            </ButtonLink>
            <ButtonLink href="/record" variant="primary" icon={<Mic className="size-4" />}>
              Record
            </ButtonLink>
          </>
        }
      />
      <MeetingsLibrary />
    </div>
  );
}
