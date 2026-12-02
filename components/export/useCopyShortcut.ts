'use client';

import * as React from 'react';
import { copyRich, type CopyContent } from './clipboard';

/**
 * Cmd/Ctrl+C copies the ACTIVE TAB when nothing is selected (APP01-F023.2). Any meeting tab can use it:
 *
 *   useCopyShortcut({ getContent: () => ({ html, plain }), onCopied: (r) => toast('Copied') });
 *
 * - A real text selection always wins (native copy, including touch-and-hold selection on mobile).
 * - Focus inside inputs, textareas, selects or contenteditable is left alone.
 * - Rich formatting (text/html) where supported, plain text elsewhere.
 * - `getContent` may return a promise (e.g. POST /api/meetings/[id]/copy with `{ tab }`).
 */
export interface UseCopyShortcutOptions {
  getContent: () => CopyContent | Promise<CopyContent> | null;
  enabled?: boolean;
  onCopied?: (result: 'rich' | 'plain' | 'failed') => void;
}

function isEditable(el: Element | null) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable;
}

export function hasTextSelection() {
  const sel = typeof window !== 'undefined' ? window.getSelection() : null;
  return !!sel && !sel.isCollapsed && sel.toString().trim().length > 0;
}

export function useCopyShortcut({ getContent, enabled = true, onCopied }: UseCopyShortcutOptions) {
  const ref = React.useRef({ getContent, onCopied });
  React.useEffect(() => {
    ref.current = { getContent, onCopied };
  }, [getContent, onCopied]);

  React.useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'c') return;
      if (e.defaultPrevented || hasTextSelection() || isEditable(document.activeElement)) return;
      const content = ref.current.getContent();
      if (!content) return;
      e.preventDefault();
      void copyRich(content).then((r) => ref.current.onCopied?.(r));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
