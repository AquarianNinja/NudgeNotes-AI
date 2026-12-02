import 'server-only';
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import type { LookupFunction } from 'node:net';

/**
 * OAuth Client ID Metadata Documents (MCP authorization 2026-07-28: AS SHOULD support).
 * A client_id that is an https URL points at the client's own metadata JSON. Fetching it is a
 * server-side request to a user-influenced URL, so it is SSRF-hardened:
 *  - https only, path required, no credentials/fragment; default or explicit port 443 only
 *  - every resolved address must be public (DNS answers are checked inside the socket lookup,
 *    so the connection is pinned to a validated address — no rebinding window)
 *  - no redirects, 5 s timeout, 16 KiB cap, JSON only
 */
const MAX_BYTES = 16 * 1024;
const TIMEOUT_MS = 5000;

export function isPublicAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || b === 0)) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v.startsWith('::ffff:')) return isPublicAddress(v.slice(7));
    if (v === '::' || v === '::1') return false;
    if (/^(fe[89ab]|fc|fd|ff)/.test(v)) return false;
    if (v.startsWith('64:ff9b:') || v.startsWith('2001:db8')) return false;
    return true;
  }
  return false;
}

/** Is this client_id a metadata-document URL we are willing to fetch? */
export function metadataDocumentUrl(clientId: string): URL | null {
  if (!clientId.startsWith('https://') || clientId.length > 500) return null;
  try {
    const u = new URL(clientId);
    if (u.protocol !== 'https:' || u.username || u.password || u.hash) return null;
    if (u.port && u.port !== '443') return null;
    if (!u.pathname || u.pathname === '/') return null;
    if (u.pathname.split('/').some((seg) => seg === '.' || seg === '..')) return null;
    if (u.href !== clientId) return null;
    const host = u.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(host) && !isPublicAddress(host)) return null;
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) return null;
    return u;
  } catch {
    return null;
  }
}

const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return (callback as (e: Error | null, a: string, f: number) => void)(err, '', 4);
    const list = Array.isArray(addresses) ? addresses : [];
    if (!list.length || list.some((a) => !isPublicAddress(a.address))) {
      return (callback as (e: Error | null, a: string, f: number) => void)(new Error('blocked_address'), '', 4);
    }
    if ((options as { all?: boolean }).all) return (callback as (e: Error | null, a: { address: string; family: number }[]) => void)(null, list);
    return (callback as (e: Error | null, a: string, f: number) => void)(null, list[0].address, list[0].family);
  });
};

export function fetchMetadataDocument(url: URL): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      { method: 'GET', headers: { accept: 'application/json', 'user-agent': 'NudgeNotes-OAuth/1.0' }, timeout: TIMEOUT_MS, lookup: guardedLookup },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error('bad_status'));
        }
        const type = String(res.headers['content-type'] ?? '');
        if (!/json/i.test(type)) {
          res.resume();
          return reject(new Error('not_json'));
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy(new Error('too_large'));
            return;
          }
          chunks.push(c);
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch {
            reject(new Error('bad_json'));
          }
        });
        res.on('error', reject);
      },
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}
