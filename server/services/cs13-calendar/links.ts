import 'server-only';

/**
 * Smart meeting-link detection (APP02-F004) for the five supported platforms (APP02-F007).
 * - Real meeting links placed in the invite (location / description) are prioritised over the
 *   provider's default conference link (Google adds Meet, Outlook adds Teams automatically).
 * - Passcodes are read from the invite text near the link.
 * - Only allow-listed services are followed; anything else is rejected with a reason.
 * - The user can override the chosen link (the override still has to pass the allow-list).
 * Invite text is untrusted: it is parsed, never executed, and links are never fetched here.
 */
export type Platform = 'zoom' | 'google_meet' | 'microsoft_teams' | 'webex' | 'goto';

export const PLATFORM_LABEL: Record<Platform, string> = {
  zoom: 'Zoom',
  google_meet: 'Google Meet',
  microsoft_teams: 'Microsoft Teams',
  webex: 'Webex',
  goto: 'GoTo Meeting',
};

export const SUPPORTED_PLATFORMS = Object.keys(PLATFORM_LABEL) as Platform[];

export type LinkSource = 'override' | 'location' | 'description' | 'conference';

export interface DetectedLink {
  url: string;
  platform: Platform;
  /** Stable key for "one bot per meeting" (APP02-F012). */
  key: string;
  passcode: string | null;
  source: LinkSource;
}

export interface RejectedLink {
  url: string;
  reason: string;
}

export interface DetectionResult {
  chosen: DetectedLink | null;
  candidates: DetectedLink[];
  rejected: RejectedLink[];
  /** Why nothing was chosen (shown in the Upcoming list and Paste Meeting Link). */
  reason: string | null;
}

export type Classified = { ok: true; url: string; platform: Platform; key: string } | { ok: false; reason: string };

const UNSUPPORTED = 'Not a supported meeting service. Supported: Zoom, Google Meet, Microsoft Teams, Webex and GoTo Meeting.';

function hostIs(host: string, domain: string) {
  return host === domain || host.endsWith(`.${domain}`);
}

/** Unwrap Outlook Safe Links and Google redirect wrappers so the real target is classified. */
export function unwrapLink(raw: string): string {
  try {
    const u = new URL(raw);
    if (hostIs(u.hostname, 'safelinks.protection.outlook.com')) {
      const inner = u.searchParams.get('url');
      if (inner) return unwrapLink(inner);
    }
    if ((u.hostname === 'www.google.com' || u.hostname === 'google.com') && u.pathname === '/url') {
      const inner = u.searchParams.get('q') ?? u.searchParams.get('url');
      if (inner) return unwrapLink(inner);
    }
    return u.toString();
  } catch {
    return raw;
  }
}

/** Classify a single URL against the allow-list (APP02-F004 / APP02-F007). */
export function classifyMeetingUrl(input: string): Classified {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, reason: 'No link was provided.' };
  let u: URL;
  try {
    u = new URL(unwrapLink(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`));
  } catch {
    return { ok: false, reason: 'This is not a valid web link.' };
  }
  if (u.protocol !== 'https:') return { ok: false, reason: 'Only secure (https) meeting links are followed.' };
  if (u.username || u.password) return { ok: false, reason: 'Links with embedded credentials are not followed.' };
  const host = u.hostname.toLowerCase();
  const path = u.pathname.replace(/\/+$/, '');
  const lower = path.toLowerCase();

  // ── Zoom ──
  if (hostIs(host, 'zoomgov.com')) return { ok: false, reason: 'Zoom for Government meetings are not supported.' };
  if (hostIs(host, 'zoom.us') || hostIs(host, 'zoom.com')) {
    let m = /^\/(?:j|w)\/(\d{9,12})$/.exec(lower);
    if (m) return { ok: true, url: u.toString(), platform: 'zoom', key: `zoom:${m[1]}` };
    m = /^\/my\/([a-z0-9._-]{2,64})$/.exec(lower);
    if (m) return { ok: true, url: u.toString(), platform: 'zoom', key: `zoom:my:${m[1]}` };
    if (/^\/s\//.test(lower)) return { ok: false, reason: 'This is a Zoom host start link. Use the join link instead.' };
    if (/^\/meeting\/register\//.test(lower) || /^\/webinar\/register\//.test(lower))
      return { ok: false, reason: 'Zoom registration links need a person to register; the bot cannot use them.' };
    if (/^\/rec\//.test(lower)) return { ok: false, reason: 'This is a Zoom recording link, not a meeting.' };
    return { ok: false, reason: 'This Zoom link is not a meeting join link.' };
  }

  // ── Google Meet ──
  if (host === 'meet.google.com') {
    const m = /^\/([a-z]{3}-[a-z]{4}-[a-z]{3})$/.exec(lower);
    if (m) return { ok: true, url: `https://meet.google.com/${m[1]}`, platform: 'google_meet', key: `meet:${m[1]}` };
    const lookup = /^\/lookup\/([a-z0-9_-]{4,64})$/.exec(lower);
    if (lookup) return { ok: true, url: u.toString(), platform: 'google_meet', key: `meet:lookup:${lookup[1]}` };
    return { ok: false, reason: 'This Google Meet link does not point to a meeting.' };
  }

  // ── Microsoft Teams ──
  if (host === 'teams.microsoft.com' || host === 'teams.live.com' || host === 'gov.teams.microsoft.us') {
    if (host === 'gov.teams.microsoft.us') return { ok: false, reason: 'Microsoft Teams government cloud meetings are not supported.' };
    if (/^\/l\/meetup-join\//.test(lower)) {
      return { ok: true, url: u.toString(), platform: 'microsoft_teams', key: `teams:${decodeURIComponent(lower).slice(0, 200)}` };
    }
    const meet = /^\/meet\/(\d{6,20})$/.exec(lower);
    if (meet) return { ok: true, url: u.toString(), platform: 'microsoft_teams', key: `teams:meet:${meet[1]}` };
    if (/^\/l\/(channel|chat|team|message|entity)\//.test(lower)) return { ok: false, reason: 'This is a Teams channel or chat link, not a meeting.' };
    return { ok: false, reason: 'This Microsoft Teams link is not a meeting join link.' };
  }

  // ── Webex ──
  if (hostIs(host, 'webex.com')) {
    if (/^\/(meet|join)\/[a-z0-9._-]+$/.test(lower) || /\/j\.php$/.test(lower) || /^\/wbxmjs\/joinservice\//.test(lower) || /^\/[a-z0-9-]+\/j\.php$/.test(lower)) {
      const mtid = u.searchParams.get('MTID') ?? u.searchParams.get('mtid');
      return { ok: true, url: u.toString(), platform: 'webex', key: `webex:${host}:${mtid ?? lower}` };
    }
    return { ok: false, reason: 'This Webex link is not a meeting join link.' };
  }

  // ── GoTo Meeting ──
  if (host === 'meet.goto.com' || host === 'global.gotomeeting.com' || host === 'app.goto.com' || host === 'gotomeet.me') {
    const m = /^\/(?:join\/|meeting\/)?(\d{9,10})$/.exec(lower);
    if (m && host !== 'gotomeet.me') return { ok: true, url: u.toString(), platform: 'goto', key: `goto:${m[1]}` };
    const room = /^\/([a-z0-9._-]{2,64})$/.exec(lower);
    if (host === 'gotomeet.me' && room) return { ok: true, url: u.toString(), platform: 'goto', key: `goto:room:${room[1]}` };
    return { ok: false, reason: 'This GoTo link is not a meeting join link.' };
  }

  return { ok: false, reason: UNSUPPORTED };
}

/** Strip HTML (Google/Outlook descriptions are often HTML) but keep href targets as text. */
export function inviteText(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<a\s[^>]*href\s*=\s*"([^"]+)"[^>]*>/gi, ' $1 ')
    .replace(/<a\s[^>]*href\s*=\s*'([^']+)'[^>]*>/gi, ' $1 ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;

export function extractUrls(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(URL_RE)) {
    const cleaned = m[0].replace(/[).,;:!?\]}>]+$/, '');
    if (!out.includes(cleaned)) out.push(cleaned);
  }
  return out;
}

const PASSCODE_RE = /\b(?:meeting\s+)?(?:pass\s?code|password|pwd|passwort|mot de passe|code secret|pin)\b\s*[:=#]?\s*([A-Za-z0-9!@#$%^*_\-.]{3,32})/i;

/** Read a passcode from invite text (APP02-F004). Prefers the occurrence nearest after the link. */
export function findPasscode(text: string, nearUrl?: string): string | null {
  if (!text) return null;
  let scope = text;
  if (nearUrl) {
    const at = text.indexOf(nearUrl);
    if (at >= 0) scope = text.slice(at, at + 600);
  }
  const m = PASSCODE_RE.exec(scope) ?? (scope !== text ? PASSCODE_RE.exec(text) : null);
  if (!m) return null;
  const value = m[1].replace(/[.,;:]+$/, '');
  if (/^(is|the|for|and|required|none)$/i.test(value)) return null;
  return value;
}

function withPasscode(link: { url: string; platform: Platform }, passcode: string | null): string {
  if (!passcode) return link.url;
  // Teams short links carry the passcode as ?p=… — add it when the invite gives it separately.
  if (link.platform === 'microsoft_teams' && /\/meet\/\d+/.test(link.url)) {
    const u = new URL(link.url);
    if (!u.searchParams.get('p')) u.searchParams.set('p', passcode);
    return u.toString();
  }
  return link.url;
}

export interface DetectInput {
  overrideUrl?: string | null;
  location?: string | null;
  description?: string | null;
  /** Provider default conference entry points (Google conferenceData / hangoutLink, Outlook onlineMeeting). */
  conference?: { uri: string; passcode?: string | null }[];
}

export function detectMeetingLink(input: DetectInput): DetectionResult {
  const rejected: RejectedLink[] = [];
  const candidates: DetectedLink[] = [];
  const description = inviteText(input.description);
  const location = inviteText(input.location);
  const fullText = `${location}\n${description}`;

  const consider = (raw: string, source: LinkSource, passcodeHint?: string | null) => {
    const c = classifyMeetingUrl(raw);
    if (!c.ok) {
      if (rejected.length < 10 && !rejected.some((r) => r.url === raw)) rejected.push({ url: raw, reason: c.reason });
      return null;
    }
    if (candidates.some((x) => x.key === c.key)) return candidates.find((x) => x.key === c.key)!;
    const passcode = passcodeHint ?? findPasscode(fullText, raw) ?? passcodeFromUrl(c.url);
    const link: DetectedLink = { url: withPasscode(c, passcode), platform: c.platform, key: c.key, passcode, source };
    candidates.push(link);
    return link;
  };

  if (input.overrideUrl) {
    const c = classifyMeetingUrl(input.overrideUrl);
    if (!c.ok) {
      return { chosen: null, candidates: [], rejected: [{ url: input.overrideUrl, reason: c.reason }], reason: `Your chosen link can't be used: ${c.reason}` };
    }
    const passcode = findPasscode(fullText, input.overrideUrl) ?? passcodeFromUrl(c.url);
    const chosen: DetectedLink = { url: withPasscode(c, passcode), platform: c.platform, key: c.key, passcode, source: 'override' };
    return { chosen, candidates: [chosen], rejected: [], reason: null };
  }

  // Explicit links typed into the invite come first (location, then description in order).
  for (const url of extractUrls(location)) consider(url, 'location');
  for (const url of extractUrls(description)) consider(url, 'description');
  // Default conference links added automatically by the calendar provider come last.
  for (const cp of input.conference ?? []) if (cp.uri) consider(cp.uri, 'conference', cp.passcode ?? null);

  const chosen = candidates[0] ?? null;
  let reason: string | null = null;
  if (!chosen) reason = rejected.length ? rejected[0].reason : 'No meeting link was found in this invite.';
  return { chosen, candidates, rejected, reason };
}

function passcodeFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.searchParams.get('p') ?? null;
  } catch {
    return null;
  }
}
