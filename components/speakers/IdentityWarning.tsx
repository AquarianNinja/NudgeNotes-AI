'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Banner } from '@/components/ui';
import type { ReminderDto } from './speaker-ui';

/**
 * Speaker identity warning (APP07-F011). Use `variant="notice"` in the transcript / speakers view and
 * `variant="reminder"` on export and share screens. The reminder also tells the owner that private
 * contact names show as "Speaker N" to others (APP07-F010).
 */
export interface IdentityReminderResponse {
  reminder: ReminderDto;
  contactOnly: { speakerId: string; ownerLabel: string; sharedLabel: string }[];
  contactNameExportDefault: 'ask' | 'speaker_n';
}

export function useIdentityReminder(meetingId: string) {
  return useQuery({
    queryKey: ['meeting', meetingId, 'speakers', 'reminder'],
    queryFn: () => api<IdentityReminderResponse>(`/api/meetings/${meetingId}/speakers/reminder`),
  });
}

export function IdentityWarning({ meetingId, variant = 'notice', reminder, className }: { meetingId: string; variant?: 'notice' | 'reminder'; reminder?: ReminderDto; className?: string }) {
  const q = useIdentityReminder(meetingId);
  const r = reminder ?? q.data?.reminder;
  if (!r) return null;
  if (variant === 'reminder' && !r.show) return null;
  return (
    <Banner
      tone={variant === 'reminder' || r.show ? 'warning' : 'info'}
      title={variant === 'reminder' ? 'Check speaker names before you continue' : 'Speaker names can be wrong'}
      className={className}
      action={
        variant === 'reminder' ? (
          <Link href={`/meetings/${meetingId}/speakers`} className="text-[13px] font-medium text-accent-fg underline-offset-2 hover:underline">
            Review speakers
          </Link>
        ) : undefined
      }
    >
      {r.message}
    </Banner>
  );
}
