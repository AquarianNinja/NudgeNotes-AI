'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { Banner } from '@/components/ui';
import { AnchorButton } from '@/components/booking/AnchorButton';

/**
 * APP02-F011 expired calendar detection — banner only (no proactive health check):
 * "Calendar disconnected" or "Blocked by your organisation's policy", with one-tap Reconnect.
 * Exported for any page that depends on the calendar (Home, Record, Upcoming).
 */
export interface CalendarHealth {
  banner: { kind: 'disconnected' | 'blocked'; provider: 'google' | 'microsoft' } | null;
}

const PROVIDER: Record<'google' | 'microsoft', string> = { google: 'Google Calendar', microsoft: 'Outlook calendar' };

export function CalendarBanner({ health, className }: { health?: CalendarHealth | null; className?: string }) {
  const pathname = usePathname();
  const q = useQuery({
    queryKey: ['calendar', 'status'],
    queryFn: () => api<CalendarHealth>('/api/calendar/status'),
    enabled: health === undefined,
    staleTime: 60_000,
  });
  const banner = (health ?? q.data)?.banner;
  if (!banner) return null;
  const reconnect = `/api/integrations/oauth/${banner.provider}/start?purpose=calendar&returnTo=${encodeURIComponent(pathname || '/upcoming')}`;
  return (
    <Banner
      className={className}
      tone={banner.kind === 'blocked' ? 'danger' : 'warning'}
      title={banner.kind === 'blocked' ? "Blocked by your organisation's policy" : 'Calendar disconnected'}
      action={
        <AnchorButton href={reconnect} size="sm" variant="primary" icon={<RefreshCw className="size-4" aria-hidden />}>
          Reconnect
        </AnchorButton>
      }
    >
      {banner.kind === 'blocked'
        ? `${PROVIDER[banner.provider]} access is blocked by your organisation's policy. Ask your administrator, or reconnect with another account.`
        : `${PROVIDER[banner.provider]} needs to be reconnected. Upcoming meetings and bots may be out of date until you do.`}
    </Banner>
  );
}
