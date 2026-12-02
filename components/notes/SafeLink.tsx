'use client';

/**
 * Safe-link rule (APP07-F048): the full real address is shown before anything opens, opening needs an
 * explicit confirmation (always in shared / web-viewer notes; also used in the owner view), and nothing
 * ever opens automatically. Exported for reuse by the recipient viewer (CS-15) and chat.
 */
import * as React from 'react';
import { ExternalLink, Copy, ShieldAlert } from 'lucide-react';
import { Button, Dialog, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface SafeUrl {
  /** Normalised absolute address (punycode hostnames, so look-alike domains are visible). */
  href: string;
  host: string;
  protocol: string;
  /** Link text differs from the real destination (e.g. "[click here](…)" or a different domain). */
  mismatch: boolean;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export function parseSafeUrl(raw: string, text?: string | null): SafeUrl | null {
  try {
    const u = new URL(raw.trim());
    if (!ALLOWED_PROTOCOLS.has(u.protocol)) return null;
    const label = (text ?? '').trim();
    let mismatch = false;
    if (label && label !== raw && label !== u.href) {
      // If the visible text looks like a different address/domain, flag it.
      const m = /([a-z0-9-]+\.)+[a-z]{2,}/i.exec(label);
      mismatch = !m || !u.hostname.toLowerCase().endsWith(m[0].toLowerCase().replace(/^www\./, ''));
    }
    return { href: u.href, host: u.host || u.pathname, protocol: u.protocol, mismatch };
  } catch {
    return null;
  }
}

type Ctx = { request: (href: string, text?: string | null) => void };
const SafeLinkCtx = React.createContext<Ctx | null>(null);

/** Provides one confirmation dialog for all links inside (NotesMarkdown uses it). */
export function SafeLinkProvider({ children, shared = false }: { children: React.ReactNode; shared?: boolean }) {
  const [pending, setPending] = React.useState<SafeUrl | null>(null);
  const [invalid, setInvalid] = React.useState(false);
  const toast = useToast();
  const request = React.useCallback((href: string, text?: string | null) => {
    const parsed = parseSafeUrl(href, text);
    setInvalid(!parsed);
    setPending(parsed ?? { href, host: '', protocol: '', mismatch: true });
  }, []);
  const close = () => setPending(null);
  return (
    <SafeLinkCtx.Provider value={{ request }}>
      {children}
      <Dialog
        open={!!pending}
        onClose={close}
        size="sm"
        title={invalid ? 'This link cannot be opened' : 'Open this link?'}
        description={
          invalid
            ? 'Only web and email links can be opened from notes.'
            : shared
              ? 'This link comes from shared meeting notes. Check the full address before you open it.'
              : 'Check the full address before you open it. Links in notes never open automatically.'
        }
        footer={
          invalid ? (
            <Button onClick={close}>Close</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                icon={<Copy className="size-4" aria-hidden />}
                onClick={() => {
                  if (pending) void navigator.clipboard?.writeText(pending.href).then(() => toast('Address copied'));
                }}
              >
                Copy address
              </Button>
              <Button
                variant="primary"
                icon={<ExternalLink className="size-4" aria-hidden />}
                onClick={() => {
                  if (pending) window.open(pending.href, '_blank', 'noopener,noreferrer');
                  close();
                }}
              >
                Open
              </Button>
            </>
          )
        }
      >
        {pending && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-divider bg-surface-2 px-3 py-2.5">
              <div className="label-caps mb-1">Full address</div>
              <p className="break-all font-mono text-[13px] text-fg" data-testid="safe-link-address">
                {pending.href}
              </p>
            </div>
            {!invalid && pending.mismatch && (
              <p className="flex items-start gap-2 text-[13px] text-warning">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                The link text does not match where it goes. Only open it if you trust {pending.host}.
              </p>
            )}
          </div>
        )}
      </Dialog>
    </SafeLinkCtx.Provider>
  );
}

export function useSafeLink() {
  const ctx = React.useContext(SafeLinkCtx);
  if (!ctx) throw new Error('useSafeLink must be used inside <SafeLinkProvider>');
  return ctx;
}

/** A single safe link. Shows the destination host inline and asks before opening. */
export function SafeLink({ href, children, className, shared }: { href: string; children?: React.ReactNode; className?: string; shared?: boolean }) {
  const ctx = React.useContext(SafeLinkCtx);
  const inner = <SafeLinkInner href={href} className={className}>{children}</SafeLinkInner>;
  return ctx ? inner : <SafeLinkProvider shared={shared}>{inner}</SafeLinkProvider>;
}

function SafeLinkInner({ href, children, className }: { href: string; children?: React.ReactNode; className?: string }) {
  const { request } = useSafeLink();
  const parsed = parseSafeUrl(href, typeof children === 'string' ? children : null);
  return (
    <a
      href={parsed?.href ?? '#'}
      title={parsed?.href ?? href}
      rel="noopener noreferrer nofollow"
      onClick={(e) => {
        e.preventDefault();
        request(href, typeof children === 'string' ? children : null);
      }}
      className={cn('break-words text-accent-fg underline underline-offset-2 hover:opacity-80', className)}
    >
      {children ?? parsed?.href ?? href}
      {parsed && <span className="ml-1 text-[0.85em] text-fg-3">({parsed.host})</span>}
    </a>
  );
}
