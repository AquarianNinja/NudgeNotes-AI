/**
 * Local sensitive-content pre-pass (APP05-F003.1). Runs without AI and without network: payment
 * card numbers (Luhn-checked), IBANs (mod-97 checked), email addresses, phone numbers and
 * API-key-like strings. Results are SUGGESTIONS — always marked unconfirmed, never auto-applied.
 * Pure module (no server imports) so it can be unit-tested and reused.
 */
export type SensitiveCategory = 'credential' | 'personal_id' | 'financial' | 'contact' | 'other';

export interface Detection {
  kind: 'card_number' | 'iban' | 'email' | 'phone' | 'api_key' | 'secret_assignment';
  category: SensitiveCategory;
  text: string;
  index: number;
}

export function luhnValid(digits: string) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (alt) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function ibanValid(raw: string) {
  const s = raw.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + (d.charCodeAt(0) - 48)) % 97;
  }
  return rem === 1;
}

const CARD_RE = /(?<![\d-])(?:\d[ -]?){12,18}\d(?![\d-])/g;
const IBAN_RE = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/gi;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}\b/gi;
const PHONE_RE = /(?<![\w+])(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,5}\)[ .-]?)?\d{2,5}(?:[ .-]?\d{2,5}){1,3}(?![\w])/g;
const KEY_RES: RegExp[] = [
  /\bsk-(?:ant-|proj-|live-|test-)?[A-Za-z0-9_-]{16,}\b/g, // Anthropic / OpenAI / Stripe-style
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, // AWS access key id
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g, // GitHub tokens
  /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, // Slack tokens
  /\bAIza[0-9A-Za-z_-]{35}\b/g, // Google API keys
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, // JWT
  /\b[A-Fa-f0-9]{32,64}\b/g, // long hex secrets
];
const SECRET_ASSIGN_RE = /\b(?:password|passcode|pin|api[ _-]?key|secret|token)\b\s*(?:is|=|:)\s*["']?([^\s"',.;]{4,64})/gi;

function digitsOf(s: string) {
  return s.replace(/\D/g, '');
}

export function detectSensitive(text: string): Detection[] {
  const out: Detection[] = [];
  const taken: [number, number][] = [];
  const overlaps = (a: number, b: number) => taken.some(([x, y]) => a < y && b > x);
  const push = (d: Detection) => {
    const end = d.index + d.text.length;
    if (overlaps(d.index, end)) return;
    taken.push([d.index, end]);
    out.push(d);
  };
  for (const re of KEY_RES) {
    for (const m of text.matchAll(re)) {
      // Long hex strings only count when they are not plain numbers.
      if (re.source.startsWith('\\b[A-Fa-f0-9]') && !/[A-Fa-f]/.test(m[0])) continue;
      push({ kind: 'api_key', category: 'credential', text: m[0], index: m.index! });
    }
  }
  for (const m of text.matchAll(SECRET_ASSIGN_RE)) {
    const value = m[1];
    push({ kind: 'secret_assignment', category: 'credential', text: value, index: m.index! + m[0].lastIndexOf(value) });
  }
  for (const m of text.matchAll(IBAN_RE)) if (ibanValid(m[0])) push({ kind: 'iban', category: 'financial', text: m[0].trim(), index: m.index! });
  for (const m of text.matchAll(CARD_RE)) {
    const d = digitsOf(m[0]);
    if (d.length >= 13 && d.length <= 19 && luhnValid(d)) push({ kind: 'card_number', category: 'financial', text: m[0].trim(), index: m.index! });
  }
  for (const m of text.matchAll(EMAIL_RE)) push({ kind: 'email', category: 'contact', text: m[0], index: m.index! });
  for (const m of text.matchAll(PHONE_RE)) {
    const d = digitsOf(m[0]);
    // Plausible phone numbers only: 8–15 digits, not a year range or a bare amount.
    if (d.length < 8 || d.length > 15) continue;
    if (/^\d{4}\s*-\s*\d{4}$/.test(m[0].trim())) continue;
    push({ kind: 'phone', category: 'contact', text: m[0].trim(), index: m.index! });
  }
  return out.sort((a, b) => a.index - b.index);
}
