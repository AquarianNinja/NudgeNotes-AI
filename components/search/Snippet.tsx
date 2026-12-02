'use client';

import type { SnippetPart } from './model';
import { cn } from '@/lib/cn';

/** Renders search snippets as text with <mark> for matched terms — never as HTML (APP07-F047). */
export function Snippet({ parts, className }: { parts: SnippetPart[]; className?: string }) {
  if (!parts.length) return null;
  return (
    <p className={cn('text-[13.5px] leading-relaxed text-fg-2', className)}>
      {parts.map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded bg-sand px-0.5 font-medium text-fg">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </p>
  );
}
