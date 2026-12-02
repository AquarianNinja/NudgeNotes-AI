import 'server-only';
import type { NextRequest } from 'next/server';
import { z, type ZodType } from 'zod';
import { env } from '@/server/config/env';
import { log } from './log';
import { currentUser, type SessionUser } from '@/server/services/cs01-identity/auth';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
    public details?: Record<string, unknown>,
  ) {
    super(message ?? code);
  }
}

export const notFound = (what = 'Not found') => new ApiError(404, 'not_found', what);
export const forbidden = (what = 'Forbidden') => new ApiError(403, 'forbidden', what);
export const badRequest = (what: string, details?: Record<string, unknown>) => new ApiError(400, 'bad_request', what, details);
export const conflict = (what: string, details?: Record<string, unknown>) => new ApiError(409, 'conflict', what, details);

export function json(data: unknown, init?: ResponseInit) {
  return Response.json(data, init);
}

/** CSRF defence for cookie-authenticated mutations: Origin must match this app. */
function checkOrigin(req: Request) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
  if (req.headers.get('authorization')?.startsWith('Bearer ')) return; // token clients (CLI/MCP) carry no cookies
  const origin = req.headers.get('origin');
  if (!origin) throw new ApiError(403, 'origin_required', 'Missing Origin header');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const allowed = new Set([new URL(env().APP_URL).host, host ?? '']);
  if (!allowed.has(new URL(origin).host)) throw new ApiError(403, 'bad_origin', 'Cross-site request blocked');
}

type HandlerArgs<B, P> = { req: NextRequest; params: P; user: SessionUser; body: B };
type PublicArgs<B, P> = { req: NextRequest; params: P; user: SessionUser | null; body: B };

interface Opts<B> {
  body?: ZodType<B>;
}

async function parseBody<B>(req: Request, schema?: ZodType<B>): Promise<B> {
  if (!schema) return undefined as B;
  let raw: unknown = {};
  const text = await req.text();
  if (text) {
    try {
      raw = JSON.parse(text);
    } catch {
      throw badRequest('Invalid JSON body');
    }
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw badRequest('Invalid request', { issues: z.treeifyError(parsed.error) });
  return parsed.data;
}

function toResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return json({ error: { code: err.code, message: err.message, ...(err.details ?? {}) } }, { status: err.status });
  }
  log.errorOf('api.unhandled', err);
  return json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } }, { status: 500 });
}

/** Authenticated route handler wrapper: origin check, session, zod body, error mapping. */
export function authed<B = undefined, P = Record<string, string>>(
  opts: Opts<B>,
  fn: (a: HandlerArgs<B, P>) => Promise<Response | unknown>,
) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      checkOrigin(req);
      const user = await currentUser(req);
      if (!user) throw new ApiError(401, 'unauthenticated', 'Please sign in');
      const params = ctx?.params ? await ctx.params : ({} as P);
      const body = await parseBody(req, opts.body);
      const result = await fn({ req, params, user, body });
      return result instanceof Response ? result : json(result ?? { ok: true });
    } catch (err) {
      return toResponse(err);
    }
  };
}

/** Public route handler wrapper (user optional). */
export function publicRoute<B = undefined, P = Record<string, string>>(
  opts: Opts<B>,
  fn: (a: PublicArgs<B, P>) => Promise<Response | unknown>,
) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      checkOrigin(req);
      const user = await currentUser(req);
      const params = ctx?.params ? await ctx.params : ({} as P);
      const body = await parseBody(req, opts.body);
      const result = await fn({ req, params, user, body });
      return result instanceof Response ? result : json(result ?? { ok: true });
    } catch (err) {
      return toResponse(err);
    }
  };
}
