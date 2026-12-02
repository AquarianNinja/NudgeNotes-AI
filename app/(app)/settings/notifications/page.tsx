'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { Banner, Button, InsetGroup, InsetRow, Skeleton, Switch, useToast } from '@/components/ui';

interface Kind {
  kind: string;
  label: string;
  inApp: boolean;
  push: boolean;
  email: boolean;
}

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Permission changes are rare; re-read when the tab regains focus (Permissions API events are not universal). */
function subscribePermission(onChange: () => void) {
  window.addEventListener('focus', onChange);
  return () => window.removeEventListener('focus', onChange);
}

export default function NotificationsSettingsPage() {
  const q = useQuery({ queryKey: ['push-prefs'], queryFn: () => api<{ vapidPublicKey: string; kinds: Kind[] }>('/api/push') });
  const qc = useQueryClient();
  const toast = useToast();
  const [permission, setPermission] = React.useState<NotificationPermission | 'unsupported' | null>(null);
  // Read the browser permission after hydration (no server value exists); subscribing keeps it current.
  const browserPermission = React.useSyncExternalStore(
    subscribePermission,
    () => (typeof Notification === 'undefined' || !('serviceWorker' in navigator) ? 'unsupported' : Notification.permission),
    () => 'default' as const,
  );
  const effectivePermission = permission ?? browserPermission;

  async function enablePush() {
    if (!q.data) return;
    const perm = await Notification.requestPermission();
    setPermission(perm);
    if (perm !== 'granted') return;
    const reg = await navigator.serviceWorker.register('/sw.js');
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(q.data.vapidPublicKey) });
    const json = sub.toJSON() as { endpoint: string; keys: Record<string, string> };
    await post('/api/push', { action: 'subscribe', subscription: { endpoint: json.endpoint, keys: json.keys } });
    toast('Notifications enabled on this device', 'success');
  }

  async function update(k: Kind, patch: Partial<Kind>) {
    const next = { ...k, ...patch };
    await post('/api/push', { action: 'prefs', kind: k.kind, inApp: next.inApp, push: next.push, email: next.email });
    qc.invalidateQueries({ queryKey: ['push-prefs'] });
  }

  return (
    <div className="flex flex-col gap-6">
      {effectivePermission === 'unsupported' ? (
        <Banner tone="warning">This browser doesn&apos;t support push notifications. You&apos;ll still see them in the app.</Banner>
      ) : effectivePermission !== 'granted' ? (
        <Banner tone="info" title="Get notified when notes are ready" action={<Button size="sm" variant="primary" onClick={enablePush}>Enable</Button>}>
          Notifications only show titles and links — never meeting content.
        </Banner>
      ) : (
        <Banner tone="success">Push notifications are on for this device.</Banner>
      )}
      <InsetGroup title="What to notify" footer="Email is off by default. Bot failure alerts are sent at most once per meeting and cause every 30 minutes.">
        {!q.data && <Skeleton className="m-4 h-10" />}
        {q.data?.kinds.map((k) => (
          <InsetRow
            key={k.kind}
            label={k.label}
            control={
              <div className="flex items-center gap-4 text-[12px] text-fg-2">
                <span className="flex items-center gap-1.5">In app <Switch label={`${k.label} in app`} checked={k.inApp} onChange={(v) => update(k, { inApp: v })} /></span>
                <span className="flex items-center gap-1.5">Push <Switch label={`${k.label} push`} checked={k.push} onChange={(v) => update(k, { push: v })} /></span>
                <span className="flex items-center gap-1.5">Email <Switch label={`${k.label} email`} checked={k.email} onChange={(v) => update(k, { email: v })} /></span>
              </div>
            }
          />
        ))}
      </InsetGroup>
    </div>
  );
}
