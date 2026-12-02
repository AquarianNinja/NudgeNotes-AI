import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, forbidden, notFound } from '@/server/lib/http';
import { authorize, MeteringError, release, settle, type MeteringTicket } from '@/server/services/cs01-identity/metering';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getProviderVocabulary } from '@/server/services/cs09-text/vocabulary';
import { getEngine } from '@/client/transcription/engines';
import { DEEPGRAM_BASE } from './adapters/deepgram';
import { classifyStatus, ProviderHttpError } from './adapters/types';

/**
 * Live cloud transcription (APP01-F006) over Deepgram's streaming websocket. The browser never sees the
 * user's key: the server mints a short-lived token (POST /v1/auth/grant) that is only good for opening the
 * socket. Usage is metered: authorize() reserves a window before streaming; settle() records the actual
 * seconds once when the recording stops (capped by wall-clock time). Tickets live in server memory.
 */
const LIVE_RESERVE_SECONDS = 15 * 60;
const TOKEN_TTL_SECONDS = 60;

type G = { __nudgeLiveTickets?: Map<string, MeteringTicket> };
const g = globalThis as unknown as G;
const tickets = (g.__nudgeLiveTickets ??= new Map<string, MeteringTicket>());

interface LiveSessionRow {
  id: string;
  owner_id: string;
  meeting_id: string | null;
  engine: string;
  started_at: number;
  settled_at: number | null;
  audio_seconds: number | null;
}

export interface LiveTokenResult {
  sessionId: string;
  accessToken: string;
  expiresIn: number;
  url: string;
  keyterms: string[];
}

function meteringToApi(err: MeteringError): ApiError {
  if (err.code === 'not_configured') return new ApiError(409, 'stt_not_configured', err.hint);
  if (err.code === 'insufficient_credits') return new ApiError(402, 'insufficient_credits', err.hint);
  return new ApiError(409, 'needs_approval', err.hint, err.estimate ? { estimate: err.estimate } : undefined);
}

export async function grantDeepgramToken(apiKey: string, ttlSeconds = TOKEN_TTL_SECONDS): Promise<{ accessToken: string; expiresIn: number }> {
  let res: Response;
  try {
    res = await fetch(`${DEEPGRAM_BASE}/auth/grant`, {
      method: 'POST',
      headers: { Authorization: `Token ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl_seconds: ttlSeconds }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ProviderHttpError('deepgram', 0, 'network');
  }
  if (!res.ok) {
    await res.text().catch(() => '');
    throw classifyStatus('deepgram', res.status, res.headers.get('retry-after'));
  }
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new ProviderHttpError('deepgram', 200, 'provider_failed');
  return { accessToken: body.access_token, expiresIn: body.expires_in ?? ttlSeconds };
}

/** Start (or reconnect) a live session and return a short-lived streaming token. */
export async function mintLiveToken(input: { userId: string; meetingId: string; engine: string; sessionId?: string | null; approved?: boolean }): Promise<LiveTokenResult> {
  const m = getOwnedMeeting(input.meetingId, input.userId);
  if (m.local_only) throw forbidden('This meeting is Local Only, so live audio is never sent to cloud engines.');
  const def = getEngine(input.engine);
  if (!def || def.provider !== 'deepgram' || !def.live || !def.vaultProvider) throw new ApiError(400, 'live_unsupported', 'This engine cannot stream a live transcript.');

  let session: LiveSessionRow | undefined;
  if (input.sessionId) {
    session = db().get<LiveSessionRow>('SELECT * FROM live_stt_sessions WHERE id = ? AND owner_id = ?', [input.sessionId, input.userId]);
    if (!session || session.settled_at) throw notFound('Live session not found');
  }
  let ticket = session ? tickets.get(session.id) : undefined;
  if (!ticket) {
    try {
      ticket = authorize({
        userId: input.userId,
        activity: 'live_transcription',
        provider: def.vaultProvider,
        quantities: { audioSeconds: LIVE_RESERVE_SECONDS },
        meetingId: m.id,
        userApproved: !!input.approved,
      });
    } catch (err) {
      if (err instanceof MeteringError) throw meteringToApi(err);
      throw err;
    }
  }
  if (!session) {
    const id = newId();
    db().run('INSERT INTO live_stt_sessions (id, owner_id, meeting_id, engine, started_at) VALUES (?, ?, ?, ?, ?)', [id, input.userId, m.id, def.id, Date.now()]);
    session = db().get<LiveSessionRow>('SELECT * FROM live_stt_sessions WHERE id = ?', [id])!;
  }
  tickets.set(session.id, ticket);
  let granted: { accessToken: string; expiresIn: number };
  try {
    granted = await grantDeepgramToken(ticket.apiKey);
  } catch (err) {
    if (!input.sessionId) {
      release(ticket);
      tickets.delete(session.id);
      db().run('DELETE FROM live_stt_sessions WHERE id = ?', [session.id]);
    }
    if (err instanceof ProviderHttpError) {
      if (err.kind === 'auth') throw new ApiError(409, 'stt_key_rejected', 'Deepgram rejected the key. Update it in Settings → Your API keys.');
      throw new ApiError(502, 'provider_unreachable', 'Could not reach Deepgram. Live transcript is unavailable; the recording continues.');
    }
    throw err;
  }
  const vocab = getProviderVocabulary(input.userId, m.id, def.vaultProvider, def.vocabularyLimit);
  return { sessionId: session.id, accessToken: granted.accessToken, expiresIn: granted.expiresIn, url: 'wss://api.deepgram.com/v1/listen', keyterms: vocab.terms };
}

/** Record actual usage exactly once (idempotent per session). */
export function settleLiveSession(input: { userId: string; sessionId: string; audioSeconds: number }) {
  const s = db().get<LiveSessionRow>('SELECT * FROM live_stt_sessions WHERE id = ? AND owner_id = ?', [input.sessionId, input.userId]);
  if (!s) throw notFound('Live session not found');
  if (s.settled_at) return { audioSeconds: s.audio_seconds ?? 0, alreadySettled: true };
  const elapsed = (Date.now() - s.started_at) / 1000 + 5;
  const seconds = Math.max(0, Math.min(Number(input.audioSeconds) || 0, elapsed));
  const def = getEngine(s.engine);
  let ticket = tickets.get(s.id);
  if (!ticket && def?.vaultProvider) {
    // Server restarted mid-session: re-authorize for the actual usage (the user already chose this engine).
    try {
      ticket = authorize({ userId: input.userId, activity: 'live_transcription', provider: def.vaultProvider, quantities: { audioSeconds: seconds }, meetingId: s.meeting_id, userApproved: true });
    } catch {
      ticket = undefined;
    }
  }
  if (ticket) settle(ticket, { audioSeconds: seconds, model: def?.model, idempotencyKey: `live:${s.id}` });
  tickets.delete(s.id);
  db().run('UPDATE live_stt_sessions SET settled_at = ?, audio_seconds = ? WHERE id = ?', [Date.now(), seconds, s.id]);
  return { audioSeconds: seconds, alreadySettled: false };
}
