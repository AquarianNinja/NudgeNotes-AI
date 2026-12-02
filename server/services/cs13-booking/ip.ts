import 'server-only';

/** Best-effort client address for spam limits only (never stored or logged). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64) || 'unknown';
  return req.headers.get('x-real-ip')?.slice(0, 64) ?? 'local';
}
