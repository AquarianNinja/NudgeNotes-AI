'use client';

/**
 * Sanitised Markdown renderer for AI notes, MindNote details, reports and personal summaries (CS-10).
 * - Speaker tokens resolve to the audience's labels at render time (APP01-F017.1).
 * - marked → sanitize-html allow-list: no raw HTML, scripts, images, iframes or event handlers.
 * - Every external link goes through the safe-link dialog (APP07-F048): full address shown, explicit
 *   confirmation, never opened automatically. In-app links (e.g. transcript jumps) navigate normally.
 * Exported for reuse by the recipient viewer.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { cn } from '@/lib/cn';
import { resolveSpeakerTokens } from './tokens';
import { SafeLinkProvider, useSafeLink } from './SafeLink';

const escapeMd = (s: string) => s.replace(/([\\`*_[\]<>#|])/g, '\\$1');

export function renderNotesHtml(markdown: string, speakers?: Record<string, { label: string }>): string {
  const md = resolveSpeakerTokens(markdown ?? '', (id) => (speakers?.[id] ? escapeMd(speakers[id].label) : undefined), 'a speaker');
  const raw = marked.parse(md, { async: false, gfm: true, breaks: false }) as string;
  const clean = sanitizeHtml(raw, {
    allowedTags: ['p', 'br', 'hr', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'del', 'code', 'pre', 'blockquote', 'h2', 'h3', 'h4', 'a'],
    allowedAttributes: { a: ['href', 'title', 'data-host', 'data-internal'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesAppliedToAttributes: ['href'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      h1: 'h2',
      h5: 'h4',
      h6: 'h4',
      a: (_tag: string, attribs: sanitizeHtml.Attributes): sanitizeHtml.Tag => {
        const href = (attribs.href ?? '').trim();
        if (href.startsWith('/') && !href.startsWith('//')) return { tagName: 'a', attribs: { href, 'data-internal': '1' } };
        try {
          const u = new URL(href);
          if (!['http:', 'https:', 'mailto:'].includes(u.protocol)) return { tagName: 'a', attribs: {} };
          return { tagName: 'a', attribs: { href: u.href, title: u.href, 'data-host': u.host || u.pathname } };
        } catch {
          return { tagName: 'a', attribs: {} };
        }
      },
    },
  });
  // Show the real destination host next to every external link text (full address on confirm).
  return clean.replace(/<a ([^>]*?)data-host="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (_m, pre: string, host: string, post: string, text: string) => `<a ${pre}data-host="${host}"${post}>${text}</a><span class="safe-host"> (${host})</span>`);
}

const PROSE =
  'text-[15px] leading-relaxed text-fg [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-[17px] [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:font-semibold [&_blockquote]:border-l-2 [&_blockquote]:border-divider-strong [&_blockquote]:pl-3 [&_blockquote]:text-fg-2 [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13px] [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-surface-2 [&_pre]:p-3 [&_a]:text-accent-fg [&_a]:underline [&_a]:underline-offset-2 [&_.safe-host]:text-[0.85em] [&_.safe-host]:text-fg-3 [&_hr]:my-4 [&_hr]:border-divider';

function Inner({ markdown, speakers, className }: { markdown: string; speakers?: Record<string, { label: string }>; className?: string }) {
  const router = useRouter();
  const { request } = useSafeLink();
  const html = React.useMemo(() => renderNotesHtml(markdown, speakers), [markdown, speakers]);
  return (
    <div
      className={cn(PROSE, className)}
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest('a');
        if (!a) return;
        e.preventDefault();
        const href = a.getAttribute('href');
        if (!href) return;
        if (a.dataset.internal) router.push(href);
        else request(href, a.textContent);
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** `shared` = recipient / web-viewer context (confirmation wording for shared notes). */
export function NotesMarkdown(props: { markdown: string; speakers?: Record<string, { label: string }>; className?: string; shared?: boolean }) {
  return (
    <SafeLinkProvider shared={props.shared}>
      <Inner {...props} />
    </SafeLinkProvider>
  );
}
