import 'server-only';
import { env } from '@/server/config/env';
import { ProviderHttpError, providerFetch, type AdapterInput, type AdapterResult, type ProviderSegment, type SttAdapter } from './types';

/**
 * Google Cloud Speech-to-Text v2, Chirp models, synchronous `recognize`
 * (POST https://{location}-speech.googleapis.com/v2/projects/{p}/locations/{l}/recognizers/_:recognize).
 * Sync recognize accepts audio up to about a minute, so the job cuts channels into ≤ 55 s sections at
 * natural pauses. The "key" is a service-account JSON (vault provider google_stt) exchanged for an OAuth
 * access token with google-auth-library. Chirp 3 runs in multi-region `us`/`eu`; Chirp 2 in regions such as
 * us-central1 (configurable). Diarization is not requested: section-scoped speaker labels would not stay
 * consistent across sections, so the job uses one speaker per channel instead.
 */
interface ServiceAccount {
  project_id?: string;
  client_email?: string;
  private_key?: string;
}

export function chirpLocation(model: string) {
  if (model === 'chirp_2') return process.env.NUDGE_CHIRP2_LOCATION || 'us-central1';
  return env().GOOGLE_STT_LOCATION || 'us';
}

export function chirpUrl(project: string, location: string) {
  return `https://${location}-speech.googleapis.com/v2/projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/recognizers/_:recognize`;
}

/** Overridable for tests (no network to Google's OAuth endpoint). */
export const googleAuth = {
  async accessToken(sa: ServiceAccount): Promise<string> {
    const { GoogleAuth } = await import('google-auth-library');
    const auth = new GoogleAuth({ credentials: sa, scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
    const token = await auth.getAccessToken();
    if (!token) throw new ProviderHttpError('google_stt', 401, 'auth');
    return token;
  },
};

interface ChirpWord {
  word: string;
  startOffset?: string;
  endOffset?: string;
  confidence?: number;
}

export interface ChirpResponse {
  results?: { alternatives?: { transcript?: string; confidence?: number; words?: ChirpWord[] }[]; resultEndOffset?: string; languageCode?: string }[];
  metadata?: { totalBilledDuration?: string };
}

/** "1.500s" → 1500 */
export function durationToMs(d: string | undefined | null): number | null {
  if (!d) return null;
  const m = /^(-?\d+(?:\.\d+)?)s$/.exec(d.trim());
  return m ? Math.round(Number(m[1]) * 1000) : null;
}

/** Pure mapping — exported for tests. */
export function mapChirpResponse(body: ChirpResponse, durationMs: number, model: string): AdapterResult {
  const segments: ProviderSegment[] = [];
  let prevEnd = 0;
  for (const r of body.results ?? []) {
    const alt = r.alternatives?.[0];
    const text = (alt?.transcript ?? '').trim();
    const end = durationToMs(r.resultEndOffset) ?? durationMs;
    if (!text) {
      prevEnd = end;
      continue;
    }
    const words = (alt?.words ?? [])
      .map((w) => ({ w: w.word, s: durationToMs(w.startOffset) ?? prevEnd, e: durationToMs(w.endOffset) ?? end, c: w.confidence || undefined }))
      .filter((w) => w.w);
    const start = words[0]?.s ?? prevEnd;
    segments.push({
      startMs: start,
      endMs: Math.max(start, words.length ? words[words.length - 1].e : end),
      text,
      words: words.length ? words : undefined,
      // Chirp 3 does not return meaningful confidence; 0 means "not set" in the v2 API.
      confidence: alt?.confidence ? alt.confidence : null,
    });
    prevEnd = end;
  }
  const billed = durationToMs(body.metadata?.totalBilledDuration);
  return { segments, audioSeconds: (billed ?? durationMs) / 1000, model };
}

export const chirpAdapter: SttAdapter = {
  async transcribe(input: AdapterInput) {
    let sa: ServiceAccount;
    try {
      sa = JSON.parse(input.ticket.apiKey) as ServiceAccount;
    } catch {
      throw new ProviderHttpError('google_stt', 401, 'auth');
    }
    const project = sa.project_id || env().GOOGLE_STT_PROJECT_ID;
    if (!project) throw new ProviderHttpError('google_stt', 400, 'bad_request');
    let token: string;
    try {
      token = await googleAuth.accessToken(sa);
    } catch (err) {
      if (err instanceof ProviderHttpError) throw err;
      throw new ProviderHttpError('google_stt', 401, 'auth');
    }
    const location = chirpLocation(input.model);
    const phrases = input.vocabulary.slice(0, 1000).map((value) => ({ value }));
    const body = {
      config: {
        autoDecodingConfig: {},
        model: input.model,
        languageCodes: [input.language.length === 2 ? `${input.language}-US` : input.language],
        features: { enableWordTimeOffsets: true, enableAutomaticPunctuation: true },
        ...(phrases.length ? { adaptation: { phraseSets: [{ inlinePhraseSet: { phrases } }] } } : {}),
      },
      content: input.audio.toBuffer().toString('base64'),
    };
    const res = await providerFetch('google_stt', chirpUrl(project, location), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: input.signal,
    });
    return mapChirpResponse((await res.json()) as ChirpResponse, input.audio.durationMs, input.model);
  },
};
