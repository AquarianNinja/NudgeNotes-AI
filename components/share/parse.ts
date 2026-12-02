/**
 * Pasted recipient lists (APP07-F033.2): commas, semicolons, spaces or new lines, and
 * "Name <email>" forms from mail clients. Returns lower-cased unique addresses plus anything unparseable.
 */
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function isEmail(s: string) {
  return s.length <= 254 && EMAIL_RE.test(s);
}

export function parseEmailList(input: string): { emails: string[]; invalid: string[] } {
  const emails: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  // Pull out bracketed addresses first so display names with spaces do not split into junk.
  const bracketed = [...input.matchAll(/<([^<>\s]+)>/g)].map((m) => m[1]);
  const rest = input.replace(/"[^"]*"\s*<[^<>]*>|[^,;\n<>]*<[^<>]*>/g, ' ');
  const tokens = [...bracketed, ...rest.split(/[\s,;]+/)].map((t) => t.trim().replace(/^mailto:/i, '').replace(/[.)]+$/, '')).filter(Boolean);
  for (const t of tokens) {
    const e = t.toLowerCase();
    if (!isEmail(e)) {
      invalid.push(t);
      continue;
    }
    if (!seen.has(e)) {
      seen.add(e);
      emails.push(e);
    }
  }
  return { emails, invalid };
}

export function domainOf(email: string) {
  return email.split('@')[1]?.toLowerCase() ?? '';
}
