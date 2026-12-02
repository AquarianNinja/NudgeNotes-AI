import { afterEach, describe, expect, it } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import type { MeteringTicket } from '@/server/services/cs01-identity/metering';
import { AudioRef, ProviderHttpError } from '@/server/services/cs07-transcription/adapters/types';
import { mapOpenAiResponse, openAiAdapter } from '@/server/services/cs07-transcription/adapters/openai';
import { assemblyAdapter, assemblyTiming } from '@/server/services/cs07-transcription/adapters/assemblyai';
import { deepgramAdapter, mapDeepgramResponse } from '@/server/services/cs07-transcription/adapters/deepgram';
import { chirpAdapter, durationToMs, googleAuth } from '@/server/services/cs07-transcription/adapters/google-chirp';
import { jsonResponse, mockFetch, writeWav } from './media-helpers';

const wav = path.join(os.tmpdir(), `nudge-adapter-${process.pid}.wav`);
const { durationMs } = writeWav(wav, [{ tone: 440, sec: 2 }]);
const ticket = (apiKey: string) => ({ apiKey }) as unknown as MeteringTicket;
const audio = () => new AudioRef(wav, 0, durationMs);
let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

describe('[APP01-F001][APP01-F008] OpenAI adapter (audio/transcriptions)', () => {
  it('sends multipart with whisper-1 verbose_json + word/segment timestamps and maps segments with words', async () => {
    const m = mockFetch(() =>
      jsonResponse({
        text: 'Hello Acme team.',
        segments: [{ start: 0.1, end: 1.4, text: ' Hello Acme team.', avg_logprob: -0.1, no_speech_prob: 0.01 }],
        words: [
          { word: 'Hello', start: 0.1, end: 0.4 },
          { word: 'Acme', start: 0.5, end: 0.9 },
          { word: 'team', start: 1.0, end: 1.4 },
        ],
        usage: { type: 'duration', seconds: 2 },
      }),
    );
    restore = m.restore;
    const r = await openAiAdapter.transcribe({ ticket: ticket('sk-test'), model: 'whisper-1', audio: audio(), language: 'en', vocabulary: ['Acme'], diarize: false });
    expect(m.calls[0].url).toBe('https://api.openai.com/v1/audio/transcriptions');
    expect((m.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test');
    const form = m.calls[0].init.body as FormData;
    expect(form.get('model')).toBe('whisper-1');
    expect(form.get('response_format')).toBe('verbose_json');
    expect(form.getAll('timestamp_granularities[]')).toEqual(['segment', 'word']);
    expect(form.get('prompt')).toBe('Glossary: Acme.');
    expect(form.get('language')).toBe('en');
    expect(r.segments).toEqual([{ startMs: 100, endMs: 1400, text: 'Hello Acme team.', words: [{ w: 'Hello', s: 100, e: 400 }, { w: 'Acme', s: 500, e: 900 }, { w: 'team', s: 1000, e: 1400 }], confidence: expect.any(Number) }]);
    expect(r.audioSeconds).toBe(2);
  });

  it('gpt-4o-transcribe (json, no timestamps) becomes one segment spanning the section', () => {
    const r = mapOpenAiResponse('gpt-4o-transcribe', { text: ' Short section. ', usage: { type: 'tokens', input_tokens: 10 } }, 25_000);
    expect(r.segments).toEqual([{ startMs: 0, endMs: 25_000, text: 'Short section.', confidence: null }]);
    expect(r.audioSeconds).toBe(25);
  });

  it('classifies provider errors without leaking bodies', async () => {
    const m = mockFetch(() => new Response('{"error":"bad key sk-secret"}', { status: 401 }));
    restore = m.restore;
    const err = await openAiAdapter.transcribe({ ticket: ticket('sk-x'), model: 'whisper-1', audio: audio(), language: 'en', vocabulary: [], diarize: false }).catch((e) => e);
    expect(err).toBeInstanceOf(ProviderHttpError);
    expect((err as ProviderHttpError).kind).toBe('auth');
    expect(String((err as Error).message)).not.toContain('sk-secret');
  });
});

describe('[APP01-F020] AssemblyAI adapter (upload → transcript → poll, speaker_labels)', () => {
  it('uploads raw bytes, requests speaker labels + keyterms, polls and maps utterances (ms)', async () => {
    assemblyTiming.pollMs = 1;
    const m = mockFetch((url, init, n) => {
      if (url.endsWith('/v2/upload')) return jsonResponse({ upload_url: 'https://cdn.assemblyai.com/upload/abc' });
      if (url.endsWith('/v2/transcript') && init.method === 'POST') return jsonResponse({ id: 'tr_1', status: 'queued' });
      if (n < 5) return jsonResponse({ id: 'tr_1', status: 'processing' });
      return jsonResponse({
        id: 'tr_1',
        status: 'completed',
        audio_duration: 2,
        utterances: [
          { speaker: 'A', start: 0, end: 900, text: 'Morning.', confidence: 0.9, words: [{ text: 'Morning.', start: 0, end: 900, confidence: 0.9, speaker: 'A' }] },
          { speaker: 'B', start: 1000, end: 1900, text: 'Hi there.', confidence: 0.8, words: [] },
        ],
      });
    });
    restore = m.restore;
    const r = await assemblyAdapter.transcribe({ ticket: ticket('aai-key'), model: 'universal', audio: audio(), language: 'en', vocabulary: ['Nudge Notes', 'a b c d e f g'], diarize: true });
    expect(m.calls[0].url).toBe('https://api.assemblyai.com/v2/upload');
    expect((m.calls[0].init.headers as Record<string, string>).authorization).toBe('aai-key');
    const create = JSON.parse(String(m.calls[1].init.body));
    expect(create).toMatchObject({ audio_url: 'https://cdn.assemblyai.com/upload/abc', speaker_labels: true, language_code: 'en', keyterms_prompt: ['Nudge Notes'] });
    expect(m.calls.slice(2).every((c) => c.url === 'https://api.assemblyai.com/v2/transcript/tr_1')).toBe(true);
    expect(r.segments.map((s) => [s.speaker, s.startMs, s.endMs, s.text])).toEqual([
      ['A', 0, 900, 'Morning.'],
      ['B', 1000, 1900, 'Hi there.'],
    ]);
    expect(r.audioSeconds).toBe(2);
  });

  it('surfaces a provider-side failure as provider_failed', async () => {
    assemblyTiming.pollMs = 1;
    const m = mockFetch((url, init) => (url.endsWith('/upload') ? jsonResponse({ upload_url: 'u' }) : init.method === 'POST' ? jsonResponse({ id: 't', status: 'queued' }) : jsonResponse({ id: 't', status: 'error', error: 'x' })));
    restore = m.restore;
    const err = await assemblyAdapter.transcribe({ ticket: ticket('k'), model: 'universal', audio: audio(), language: 'en', vocabulary: [], diarize: false }).catch((e) => e);
    expect((err as ProviderHttpError).kind).toBe('provider_failed');
  });
});

describe('[APP01-F020] Deepgram adapter (nova-3, diarize, keyterm)', () => {
  it('posts raw audio with Token auth and maps utterances (seconds → ms) with speakers', async () => {
    const m = mockFetch(() =>
      jsonResponse({
        metadata: { duration: 2.0, channels: 1 },
        results: {
          channels: [{ alternatives: [{ transcript: 'hello there general', words: [] }] }],
          utterances: [
            { start: 0.2, end: 0.9, confidence: 0.97, channel: 0, transcript: 'Hello there.', speaker: 0, words: [{ word: 'hello', punctuated_word: 'Hello', start: 0.2, end: 0.5, confidence: 0.99, speaker: 0 }] },
            { start: 1.0, end: 1.8, confidence: 0.9, channel: 0, transcript: 'General update.', speaker: 1 },
          ],
        },
      }),
    );
    restore = m.restore;
    const r = await deepgramAdapter.transcribe({ ticket: ticket('dg-key'), model: 'nova-3', audio: audio(), language: 'en', vocabulary: ['Acme Corp'], diarize: true });
    const u = new URL(m.calls[0].url);
    expect(u.origin + u.pathname).toBe('https://api.deepgram.com/v1/listen');
    expect(u.searchParams.get('model')).toBe('nova-3');
    expect(u.searchParams.get('diarize')).toBe('true');
    expect(u.searchParams.get('utterances')).toBe('true');
    expect(u.searchParams.getAll('keyterm')).toEqual(['Acme Corp']);
    expect((m.calls[0].init.headers as Record<string, string>).Authorization).toBe('Token dg-key');
    expect(r.segments).toEqual([
      { startMs: 200, endMs: 900, text: 'Hello there.', speaker: '0', channelIndex: null, confidence: 0.97, words: [{ w: 'Hello', s: 200, e: 500, c: 0.99 }] },
      { startMs: 1000, endMs: 1800, text: 'General update.', speaker: '1', channelIndex: null, confidence: 0.9, words: undefined },
    ]);
  });

  it('maps multichannel responses with their channel index', () => {
    const r = mapDeepgramResponse(
      {
        metadata: { duration: 3 },
        results: {
          channels: [
            { alternatives: [{ transcript: 'left', words: [{ word: 'left', start: 0.1, end: 0.4 }] }] },
            { alternatives: [{ transcript: 'right', words: [{ word: 'right', start: 0.05, end: 0.3 }] }] },
          ],
        },
      },
      3000,
      'nova-3',
    );
    expect(r.segments.map((s) => [s.channelIndex, s.text, s.startMs])).toEqual([
      [1, 'right', 50],
      [0, 'left', 100],
    ]);
  });
});

describe('[APP01-F001] Google Chirp adapter (Speech-to-Text v2 recognize)', () => {
  it('exchanges the service account for a token, sends a WAV recognize request and maps offsets', async () => {
    const orig = googleAuth.accessToken;
    googleAuth.accessToken = async () => 'ya29.token';
    const m = mockFetch(() =>
      jsonResponse({
        results: [
          { alternatives: [{ transcript: 'Budget review', confidence: 0.92, words: [{ word: 'Budget', startOffset: '0.300s', endOffset: '0.800s' }, { word: 'review', startOffset: '0.900s', endOffset: '1.500s' }] }], resultEndOffset: '1.600s' },
          { alternatives: [{ transcript: '' }], resultEndOffset: '2s' },
        ],
        metadata: { totalBilledDuration: '2s' },
      }),
    );
    restore = () => {
      m.restore();
      googleAuth.accessToken = orig;
    };
    const sa = JSON.stringify({ project_id: 'proj-1', client_email: 'x@y', private_key: 'k' });
    const r = await chirpAdapter.transcribe({ ticket: ticket(sa), model: 'chirp_3', audio: audio(), language: 'en', vocabulary: ['Kubernetes'], diarize: false });
    expect(m.calls[0].url).toBe('https://us-speech.googleapis.com/v2/projects/proj-1/locations/us/recognizers/_:recognize');
    expect((m.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer ya29.token');
    const body = JSON.parse(String(m.calls[0].init.body));
    expect(body.config).toMatchObject({ model: 'chirp_3', languageCodes: ['en-US'], autoDecodingConfig: {}, features: { enableWordTimeOffsets: true } });
    expect(body.config.adaptation.phraseSets[0].inlinePhraseSet.phrases).toEqual([{ value: 'Kubernetes' }]);
    expect(Buffer.from(body.content, 'base64').toString('ascii', 0, 4)).toBe('RIFF');
    expect(r.segments).toEqual([{ startMs: 300, endMs: 1500, text: 'Budget review', words: [{ w: 'Budget', s: 300, e: 800, c: undefined }, { w: 'review', s: 900, e: 1500, c: undefined }], confidence: 0.92 }]);
    expect(r.audioSeconds).toBe(2);
    expect(durationToMs('12.25s')).toBe(12250);
  });

  it('rejects malformed service-account JSON as an auth problem (never sent to Google)', async () => {
    const m = mockFetch(() => jsonResponse({}));
    restore = m.restore;
    const err = await chirpAdapter.transcribe({ ticket: ticket('not json'), model: 'chirp_2', audio: audio(), language: 'en', vocabulary: [], diarize: false }).catch((e) => e);
    expect((err as ProviderHttpError).kind).toBe('auth');
    expect(m.calls).toHaveLength(0);
  });
});
