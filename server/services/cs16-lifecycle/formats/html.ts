import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Markdown → sanitised HTML (APP01-F023 HTML export, APP01-F023.2 rich clipboard). Notes markdown is
 * AI-written from untrusted meeting content (RG-01), so raw HTML, scripts, event handlers and
 * non-http(s) links are stripped. Exported HTML carries no colours, so it reads well anywhere.
 */
const ALLOWED = {
  allowedTags: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'del', 'code', 'pre', 'blockquote', 'hr', 'br', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'input'],
  allowedAttributes: { a: ['href', 'rel'], input: ['type', 'checked', 'disabled'], ol: ['start'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
};

export function markdownToSafeHtml(md: string): string {
  const raw = marked.parse(md, { gfm: true, async: false }) as string;
  return sanitizeHtml(raw, ALLOWED);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function htmlDocument(title: string, bodyHtml: string, lang = 'en') {
  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Nudge Notes">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.55; max-width: 46rem; margin: 2.5rem auto; padding: 0 1rem; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-size: 1.9rem; line-height: 1.2; }
  h2 { margin-top: 2rem; border-bottom: 1px solid; padding-bottom: .25rem; font-size: 1.25rem; }
  h3 { margin-top: 1.4rem; font-size: 1.05rem; }
  table { border-collapse: collapse; } th, td { border: 1px solid; padding: .3rem .5rem; text-align: left; }
  code, pre { font-family: ui-monospace, Consolas, monospace; }
  blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid; }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>
`;
}
