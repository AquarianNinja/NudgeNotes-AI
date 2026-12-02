'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useLive } from '@/client/live';
import type { BotView } from '@/server/services/cs13-bot/service';

export type { BotView };

export interface BotCenterData {
  bots: BotView[];
  limit: number;
  activeCount: number;
  pendingCharges: { id: string; amount: number; unit: string; minutes: number; meetingId: string | null; createdAt: number }[];
  available: boolean;
  unavailableHint: string | null;
  webhooks: boolean;
  standingConsent: boolean;
  consent: { version: string; botNotice: string; recording: string; legalStatus: string };
  defaultBotName: string;
}

/** Bot Center data with live refresh (bot state changes arrive as 'recording.updated' with kind 'bot'). */
export function useBots() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['bots'], queryFn: () => api<BotCenterData>('/api/bots'), refetchInterval: 30_000 });
  const onLive = React.useCallback(
    (d: Record<string, unknown>) => {
      if (d.kind === 'bot') {
        qc.invalidateQueries({ queryKey: ['bots'] });
        qc.invalidateQueries({ queryKey: ['upcoming'] });
      }
    },
    [qc],
  );
  useLive('recording.updated', onLive);
  return q;
}
