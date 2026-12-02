import 'server-only';

/**
 * APP01-F078.1 navigation deeplinks. `web+nudge:` targets (registered with
 * navigator.registerProtocolHandler) resolve to in-app URLs ONLY — they never perform an action.
 * Action links (APP01-F078.2) are a later release and are not accepted here.
 *   web+nudge:meeting/<id>   → /meetings/<id>
 *   web+nudge:record         → /record
 *   web+nudge:search?q=…     → /search?q=…
 *   web+nudge:upcoming       → /upcoming
 */
export const DEEPLINK_SCHEME = 'web+nudge';
const ID_RE = /^[0-9a-f-]{8,64}$/i;

export function resolveDeeplink(raw: string | null | undefined): string {
  if (!raw) return '/home';
  let target = raw.trim();
  try {
    target = decodeURIComponent(target);
  } catch {
    return '/home';
  }
  target = target.replace(/^web\+nudge:(\/\/)?/i, '').replace(/^\/+/, '');
  const [pathPart, query = ''] = target.split('?', 2);
  const segments = pathPart.split('/').filter(Boolean);
  const head = (segments[0] ?? '').toLowerCase();
  if (head === 'meeting' || head === 'meetings') {
    const id = segments[1];
    return id && ID_RE.test(id) ? `/meetings/${id}` : '/meetings';
  }
  if (head === 'record') return '/record';
  if (head === 'upcoming') return '/upcoming';
  if (head === 'search') {
    const q = new URLSearchParams(query).get('q')?.slice(0, 200) ?? '';
    return q ? `/search?q=${encodeURIComponent(q)}` : '/search';
  }
  return '/home';
}
