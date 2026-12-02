import 'server-only';
import { env } from '@/server/config/env';

/**
 * MCP permission scopes (APP01-F077 granular permissions). Read-only by construction: there is no
 * write scope and no tool that changes data. There is deliberately NO audio scope — raw audio is
 * never exposed over MCP (APP01-F077 "no raw audio by default"; opt-in audio is an open question).
 */
export const MCP_SCOPES = [
  { scope: 'meetings:read', label: 'Meeting list and search', description: 'See meeting titles and dates, and search your meetings.' },
  { scope: 'summary:read', label: 'Summaries', description: 'Read the short summary of each meeting.' },
  { scope: 'notes:read', label: 'Full notes', description: 'Read full meeting notes (includes summaries).' },
  { scope: 'transcript:read', label: 'Transcripts', description: 'Read transcripts and saved passages. Speaker names you keep private show as “Speaker N”.' },
  { scope: 'actions:read', label: 'Action Center', description: 'Read your action items and follow-ups.' },
  { scope: 'calendar:read', label: 'Upcoming calendar events', description: 'See upcoming meeting titles and times. Works only while the calendar option is on.' },
] as const;

export type McpScope = (typeof MCP_SCOPES)[number]['scope'];
export const ALL_SCOPES = MCP_SCOPES.map((s) => s.scope) as McpScope[];
/** Advertised in protected-resource metadata: everything needed for basic use (calendar is opt-in). */
export const DEFAULT_SCOPES: McpScope[] = ['meetings:read', 'summary:read', 'notes:read', 'transcript:read', 'actions:read'];

/** Scope hierarchy: a broader scope implies narrower ones (MCP spec: servers MUST account for this). */
const IMPLIES: Partial<Record<McpScope, McpScope[]>> = { 'notes:read': ['summary:read'] };

export function parseScopes(raw: string | null | undefined): McpScope[] {
  const known = new Set<string>(ALL_SCOPES);
  return [...new Set(String(raw ?? '').split(/\s+/).filter((s) => known.has(s)))] as McpScope[];
}

export function expandScopes(scopes: Iterable<string>): Set<McpScope> {
  const out = new Set<McpScope>();
  for (const s of scopes) {
    if (!(ALL_SCOPES as string[]).includes(s)) continue;
    out.add(s as McpScope);
    for (const i of IMPLIES[s as McpScope] ?? []) out.add(i);
  }
  return out;
}

export function scopeString(scopes: Iterable<string>) {
  return [...new Set(scopes)].filter((s) => (ALL_SCOPES as string[]).includes(s)).join(' ');
}

// ───────────── Endpoint URLs (issuer = APP_URL; resource = <APP_URL>/api/mcp) ─────────────
export function issuer() {
  return env().APP_URL.replace(/\/+$/, '');
}
export function mcpResource() {
  return `${issuer()}/api/mcp`;
}
export function protectedResourceMetadataUrl() {
  return `${issuer()}/.well-known/oauth-protected-resource/api/mcp`;
}

/** RFC 8707 canonical form for comparison: lowercase scheme/host, no fragment, no trailing slash. */
export function canonicalResource(uri: string | null | undefined): string | null {
  if (!uri) return null;
  try {
    const u = new URL(uri);
    if (u.hash) return null;
    const path = u.pathname.replace(/\/+$/, '');
    return `${u.protocol.toLowerCase()}//${u.host.toLowerCase()}${path}${u.search}`;
  } catch {
    return null;
  }
}

export function isOwnResource(uri: string | null | undefined) {
  const c = canonicalResource(uri);
  return !!c && (c === canonicalResource(mcpResource()) || c === canonicalResource(issuer()));
}
