import { requireUser } from '@/server/lib/page-auth';
import { PageHeader } from '@/components/ui';
import { ActionCenter } from '@/components/actions/ActionCenter';

export const metadata = { title: 'Action Center' };

const VIEWS = ['attention', 'open', 'closed', 'all'] as const;

/** Unified AI Action and Follow-Up Center (APP01-F052). */
export default async function ActionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser('/actions');
  const sp = await searchParams;
  const view = typeof sp.view === 'string' && (VIEWS as readonly string[]).includes(sp.view) ? (sp.view as (typeof VIEWS)[number]) : undefined;
  const focus = typeof sp.focus === 'string' && /^[0-9a-f-]{36}$/i.test(sp.focus) ? sp.focus : undefined;
  return (
    <div>
      <PageHeader
        title="Action Center"
        subtitle="Questions, decisions, approvals and follow-ups from every meeting — attended, bot-attended or imported. Nothing is sent or committed until you choose."
      />
      <ActionCenter initialView={focus ? 'all' : view} focusId={focus} />
    </div>
  );
}
