import { Suspense } from 'react';
import { requireUser } from '@/server/lib/page-auth';
import { Skeleton } from '@/components/ui';
import { IntegrationsSettings } from '@/components/calendar/IntegrationsSettings';

export const metadata = { title: 'Calendar & integrations' };

/** Calendars, Zoom, Notion, Google Docs, meeting-bot preferences and deeplinks (CS-13 / CS-19). */
export default async function CalendarSettingsPage() {
  await requireUser('/settings/calendar');
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <IntegrationsSettings />
    </Suspense>
  );
}
