'use client';

/**
 * Rich clipboard writer (APP01-F023.2): `text/html` + `text/plain` where the browser supports
 * ClipboardItem, plain text elsewhere. Content may be a promise so a keyboard shortcut can start
 * the write inside the user gesture while the server prepares the text.
 */
export interface CopyContent {
  html?: string | null;
  plain: string;
}

function legacyCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export async function copyRich(content: CopyContent | Promise<CopyContent>): Promise<'rich' | 'plain' | 'failed'> {
  const canRich = typeof window !== 'undefined' && 'ClipboardItem' in window && !!navigator.clipboard?.write;
  if (canRich) {
    try {
      const p = Promise.resolve(content);
      const item = new ClipboardItem({
        'text/plain': p.then((c) => new Blob([c.plain], { type: 'text/plain' })),
        'text/html': p.then((c) => new Blob([c.html ?? escapeToHtml(c.plain)], { type: 'text/html' })),
      });
      await navigator.clipboard.write([item]);
      return 'rich';
    } catch {
      /* fall through to plain text */
    }
  }
  const c = await content;
  try {
    await navigator.clipboard.writeText(c.plain);
    return 'plain';
  } catch {
    return legacyCopy(c.plain) ? 'plain' : 'failed';
  }
}

function escapeToHtml(s: string) {
  return `<pre>${s.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]!)}</pre>`;
}
