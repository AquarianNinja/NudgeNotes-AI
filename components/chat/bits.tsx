'use client';

import * as React from 'react';
import { Lock, Users, Video } from 'lucide-react';
import { cn } from '@/lib/cn';
import { PRODUCT_NAME } from '@/lib/brand';

/** Small shared pieces for Team Chat (CS-18). Tokens only; decorative icons are aria-hidden. */
const TONES = ['bg-lavender', 'bg-mint', 'bg-sky', 'bg-sand', 'bg-rose'] as const;

function toneFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return TONES[Math.abs(h) % TONES.length];
}

export function Avatar({ id, name, kind, size = 'md' }: { id: string; name: string; kind?: 'direct' | 'group' | 'room'; size?: 'sm' | 'md' }) {
  const cls = cn('flex shrink-0 items-center justify-center rounded-full font-semibold text-fg', toneFor(id), size === 'md' ? 'size-10 text-[14px]' : 'size-7 text-[12px]');
  if (kind === 'group') return <span className={cls} aria-hidden><Users className="size-4" /></span>;
  if (kind === 'room') return <span className={cls} aria-hidden><Video className="size-4" /></span>;
  return (
    <span className={cls} aria-hidden>
      {(name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}

/** Renders FTS snippets: \u0002…\u0003 mark matches. Text is rendered as text, never HTML. */
export function Snippet({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\u0002[^\u0003]*\u0003)/g).filter(Boolean);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.startsWith('\u0002') ? (
          <mark key={i} className="rounded bg-sand px-0.5 text-fg">
            {p.slice(1, -1)}
          </mark>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </span>
  );
}

/** OQ-52 is open: say plainly that chat is not end-to-end encrypted. */
export function PrivacyNote({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 text-[12.5px] text-fg-2', className)}>
      <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>
        Messages and files are not end-to-end encrypted: the {PRODUCT_NAME} server stores them and can read them. Only conversation members can see them in the app. Meeting
        content is shared only when you confirm it, and only the parts you choose.
      </span>
    </p>
  );
}

export function kindLabel(kind: 'direct' | 'group' | 'room') {
  return kind === 'direct' ? 'Direct message' : kind === 'group' ? 'Group chat' : 'Meeting Room';
}
