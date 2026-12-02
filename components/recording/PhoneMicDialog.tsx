'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { Smartphone, RefreshCw, AlertTriangle } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { Banner, Button, Dialog, Pill, Spinner } from '@/components/ui';
import { useNow } from '@/client/audio/hooks';

/**
 * APP01-F058 (web) / APP07-F018: show a join code + QR so a phone signed in to the same account can
 * join this meeting as a separate microphone channel that feeds multichannel transcription (F020).
 */
function QrSvg({ text, label }: { text: string; label: string }) {
  const path = React.useMemo(() => {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    let d = '';
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (qr.modules.get(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { d, size: size + 8 };
  }, [text]);
  // A QR code needs dark modules on a light field in both themes for cameras to read it.
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${path.size} ${path.size}`} className="size-56 rounded-2xl bg-white text-black" shapeRendering="crispEdges">
      <path d={path.d} fill="currentColor" />
    </svg>
  );
}

export interface DeviceRow {
  sessionId: string;
  role: 'host' | 'channel';
  kind: string | null;
  deviceLabel: string | null;
  connected: boolean;
  state: string;
}

export function PhoneMicDialog({ open, onClose, sessionId, devices }: { open: boolean; onClose: () => void; sessionId: string | null; devices: DeviceRow[] }) {
  const [code, setCode] = React.useState<{ code: string; expiresAt: number } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const now = useNow(1000);

  const issue = React.useCallback(async () => {
    if (!sessionId) return;
    try {
      const c = await post<{ code: string; expiresAt: number }>(`/api/recordings/${sessionId}/join-code`);
      setError(null);
      setCode(c);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'You are offline. A phone can join once this device is back online.');
    }
  }, [sessionId]);

  const needsCode = open && (!code || code.expiresAt < now + 30_000);
  React.useEffect(() => {
    if (!needsCode) return;
    const t = setTimeout(() => void issue(), 0);
    return () => clearTimeout(t);
  }, [needsCode, issue]);
  const loading = open && !code && !error;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = code ? `${origin}/join?code=${code.code}` : '';
  const insecure = typeof window !== 'undefined' && window.location.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
  const left = code ? Math.max(0, Math.round((code.expiresAt - now) / 1000)) : 0;
  const joined = devices.filter((d) => d.role === 'channel');

  return (
    <Dialog open={open} onClose={onClose} size="md" title="Add a phone as a microphone" description="Each phone becomes its own audio channel in this meeting — useful in a larger room.">
      <div className="flex flex-col items-center gap-4 text-center">
        {error && (
          <Banner tone="warning" className="w-full text-left">
            {error}
          </Banner>
        )}
        {insecure && (
          <Banner tone="warning" className="w-full text-left" title="Phones need a secure link">
            Browsers only allow the microphone on https:// pages. Open Nudge Notes over https for phones to join.
          </Banner>
        )}
        {loading && !code ? (
          <Spinner label="Creating a join code" />
        ) : code ? (
          <>
            <QrSvg text={url} label={`QR code to join with code ${code.code.split('').join(' ')}`} />
            <div>
              <p className="text-[13px] text-fg-2">Or open Nudge Notes on the phone, go to Join, and enter</p>
              <p className="mt-1 font-mono text-[30px] font-semibold tracking-[0.3em] text-fg" aria-label={`Join code ${code.code.split('').join(' ')}`}>
                {code.code}
              </p>
              <p className="mt-1 text-[12.5px] text-fg-2" aria-live="polite">
                {left > 0 ? `Expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Expired'}
              </p>
            </div>
            {left < 60 && (
              <Button size="sm" variant="secondary" onClick={() => void issue()} icon={<RefreshCw className="size-4" aria-hidden />}>
                New code
              </Button>
            )}
          </>
        ) : null}
        <ul className="w-full space-y-1.5 text-left text-[13px] text-fg-2">
          <li className="flex gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            The phone must be signed in to this same account. It confirms recording consent itself.
          </li>
          <li className="flex gap-2">
            <Smartphone className="mt-0.5 size-4 shrink-0" aria-hidden />
            Keep the phone’s screen on and the page open while it records.
          </li>
        </ul>
        {joined.length > 0 && (
          <div className="w-full text-left">
            <h3 className="label-caps mb-2">Joined microphones</h3>
            <ul className="divide-y divide-divider rounded-2xl border border-divider">
              {joined.map((d) => (
                <li key={d.sessionId} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-[14px]">
                  <span>{d.deviceLabel ?? (d.kind === 'phone_mic' ? 'Phone' : 'Microphone')}</span>
                  <Pill tone={d.connected ? 'success' : 'warning'}>{d.connected ? 'Connected' : 'Not connected'}</Pill>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}
