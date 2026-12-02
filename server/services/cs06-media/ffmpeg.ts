import 'server-only';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import ffmpegStatic from 'ffmpeg-static';
import { env } from '@/server/config/env';
import { CANONICAL, SECTIONING } from './config';

/**
 * ffmpeg wrapper (CS-06). ffmpeg-static 6.1.1 runs as a child process; arguments are built here only,
 * file paths are server-generated (never user input) and stderr is parsed, never logged (it can contain
 * file metadata such as titles).
 */
export class FfmpegError extends Error {
  constructor(
    public code: 'ffmpeg_missing' | 'ffmpeg_failed' | 'aborted' | 'no_audio',
    public exitCode: number | null,
    /** Last lines of stderr, kept in memory for parsing/diagnosis only — never logged. */
    public detail: string,
  ) {
    super(code);
  }
}

export function ffmpegPath(): string {
  const p = env().FFMPEG_PATH || (ffmpegStatic as unknown as string | null);
  if (!p || !fs.existsSync(p)) throw new FfmpegError('ffmpeg_missing', null, '');
  return p;
}

export interface RunOpts {
  signal?: AbortSignal;
  /** Called with processed media time (ms) when `-progress pipe:1` is part of the args. */
  onProgressMs?: (ms: number) => void;
  /** Accept non-zero exit (probing with `-i` alone exits 1 by design). */
  allowFailure?: boolean;
}

export function runFfmpeg(args: string[], opts: RunOpts = {}): Promise<{ stderr: string; code: number | null }> {
  const bin = ffmpegPath();
  return new Promise((resolve, reject) => {
    if (opts.signal?.aborted) return reject(new FfmpegError('aborted', null, ''));
    const child = spawn(bin, ['-hide_banner', '-nostdin', ...args], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let stderr = '';
    let stdoutBuf = '';
    const onAbort = () => child.kill('SIGKILL');
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (d: string) => {
      stderr += d;
      // Keep memory bounded for very long jobs: analysis summaries print at the end.
      if (stderr.length > 4_000_000) stderr = stderr.slice(-2_000_000);
    });
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d: string) => {
      if (!opts.onProgressMs) return;
      stdoutBuf += d;
      const lines = stdoutBuf.split(/\r?\n/);
      stdoutBuf = lines.pop() ?? '';
      for (const line of lines) {
        const m = /^out_time_us=(\d+)/.exec(line) ?? /^out_time_ms=(\d+)/.exec(line);
        if (m) opts.onProgressMs(Math.round(Number(m[1]) / 1000));
      }
    });
    child.on('error', (err) => {
      opts.signal?.removeEventListener('abort', onAbort);
      reject(new FfmpegError('ffmpeg_failed', null, String((err as Error).message ?? '')));
    });
    child.on('close', (code) => {
      opts.signal?.removeEventListener('abort', onAbort);
      if (opts.signal?.aborted) return reject(new FfmpegError('aborted', code, ''));
      if (code !== 0 && !opts.allowFailure) return reject(new FfmpegError('ffmpeg_failed', code, stderr.slice(-4000)));
      resolve({ stderr, code });
    });
  });
}

// ───────────────────────── Probe ─────────────────────────
export interface ProbeStream {
  index: number;
  type: 'audio' | 'video' | 'other';
  codec: string;
  sampleRate?: number;
  channels?: number;
  channelLayout?: string;
}

export interface ProbeResult {
  container: string | null;
  durationMs: number | null;
  bitrateKbps: number | null;
  streams: ProbeStream[];
  hasAudio: boolean;
  hasVideo: boolean;
}

const LAYOUT_CHANNELS: Record<string, number> = { mono: 1, stereo: 2, '2.1': 3, quad: 4, '5.0': 5, '5.1': 6, '7.1': 8 };

/** Parse `ffmpeg -i <file>` stderr (ffmpeg-static ships without ffprobe). Pure — exported for tests. */
export function parseProbe(stderr: string): ProbeResult {
  const container = /Input #0, ([^,]+(?:,[^,]+)*?), from /.exec(stderr)?.[1]?.split(',')[0]?.trim() ?? null;
  const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr);
  const durationMs = d ? Math.round((Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3])) * 1000) : null;
  const br = /Duration:[^\n]*bitrate: (\d+) kb\/s/.exec(stderr);
  const streams: ProbeStream[] = [];
  const re = /Stream #0:(\d+)[^:]*: (Audio|Video|Data|Subtitle|Attachment): ([^\n]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stderr))) {
    const type = m[2] === 'Audio' ? 'audio' : m[2] === 'Video' ? 'video' : 'other';
    const rest = m[3];
    const codec = rest.split(/[\s,(]/)[0] ?? 'unknown';
    const s: ProbeStream = { index: Number(m[1]), type, codec };
    if (type === 'audio') {
      const hz = /(\d+) Hz/.exec(rest);
      if (hz) s.sampleRate = Number(hz[1]);
      const ch = /Hz, ([^,]+)/.exec(rest)?.[1]?.trim();
      if (ch) {
        s.channelLayout = ch;
        const n = /^(\d+) channels?/.exec(ch);
        s.channels = n ? Number(n[1]) : (LAYOUT_CHANNELS[ch.replace(/\(.*\)/, '')] ?? undefined);
      }
    }
    streams.push(s);
  }
  return {
    container,
    durationMs,
    bitrateKbps: br ? Number(br[1]) : null,
    streams,
    hasAudio: streams.some((s) => s.type === 'audio'),
    hasVideo: streams.some((s) => s.type === 'video' && !/mjpeg|png|bmp/.test(s.codec)),
  };
}

export async function probe(file: string, signal?: AbortSignal): Promise<ProbeResult> {
  const { stderr } = await runFfmpeg(['-i', file], { signal, allowFailure: true });
  return parseProbe(stderr);
}

// ───────────────────────── Conversion ─────────────────────────
/**
 * Extract audio → canonical 16 kHz mono PCM WAV (APP02-F033 conversion). `channel` picks one input
 * channel (stereo split); otherwise all channels are mixed down. Video streams are dropped.
 */
export async function toCanonicalWav(
  input: string,
  output: string,
  opts: { channel?: number; signal?: AbortSignal; onProgressMs?: (ms: number) => void; audioStream?: number } = {},
) {
  const filters: string[] = [];
  if (opts.channel !== undefined) filters.push(`pan=mono|c0=c${opts.channel}`);
  const args = [
    '-y',
    '-i',
    input,
    '-map',
    `0:a:${opts.audioStream ?? 0}`,
    '-vn',
    '-sn',
    '-dn',
    ...(filters.length ? ['-af', filters.join(',')] : []),
    '-ac',
    String(CANONICAL.channels),
    '-ar',
    String(CANONICAL.sampleRate),
    '-c:a',
    CANONICAL.codec,
    '-f',
    'wav',
    '-progress',
    'pipe:1',
    '-nostats',
    output,
  ];
  try {
    await runFfmpeg(args, { signal: opts.signal, onProgressMs: opts.onProgressMs });
  } catch (err) {
    if (err instanceof FfmpegError && /matches no streams|does not contain any stream/i.test(err.detail)) {
      throw new FfmpegError('no_audio', err.exitCode, '');
    }
    throw err;
  }
}

// ───────────────────────── Analysis ─────────────────────────
export interface Silence {
  startMs: number;
  endMs: number;
}

/** Parse silencedetect output. Pure — exported for tests. */
export function parseSilences(stderr: string, durationMs?: number | null): Silence[] {
  const out: Silence[] = [];
  let open: number | null = null;
  for (const line of stderr.split(/\r?\n/)) {
    const s = /silence_start: (-?\d+(?:\.\d+)?)/.exec(line);
    if (s) {
      open = Math.max(0, Math.round(Number(s[1]) * 1000));
      continue;
    }
    const e = /silence_end: (\d+(?:\.\d+)?)/.exec(line);
    if (e && open !== null) {
      out.push({ startMs: open, endMs: Math.round(Number(e[1]) * 1000) });
      open = null;
    }
  }
  if (open !== null && durationMs) out.push({ startMs: open, endMs: durationMs });
  return out;
}

export async function detectSilences(file: string, opts: { noiseDb?: number; minSec?: number; signal?: AbortSignal; durationMs?: number | null } = {}) {
  const noise = opts.noiseDb ?? SECTIONING.silenceNoiseDb;
  const d = opts.minSec ?? SECTIONING.silenceMinSec;
  const { stderr } = await runFfmpeg(['-i', file, '-af', `silencedetect=noise=${noise}dB:d=${d}`, '-f', 'null', '-'], { signal: opts.signal });
  return parseSilences(stderr, opts.durationMs);
}

export interface LevelStats {
  integratedLufs: number | null;
  loudnessRangeLu: number | null;
  truePeakDb: number | null;
  rmsDb: number | null;
  peakDb: number | null;
  noiseFloorDb: number | null;
  flatFactor: number | null;
  /** Samples at or near full scale (clipping indicator). */
  peakCount: number | null;
  samples: number | null;
}

const num = (s: string | undefined) => {
  if (s === undefined) return null;
  if (/^-?inf$/i.test(s.trim())) return s.trim().startsWith('-') ? -120 : 120;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

/** Parse astats (Overall) + ebur128 summary. Pure — exported for tests. */
export function parseLevelStats(stderr: string): LevelStats {
  const overall = stderr.includes('] Overall') ? stderr.slice(stderr.lastIndexOf('] Overall')) : stderr;
  const pick = (label: string) => num(new RegExp(`${label}: (-?(?:\\d+(?:\\.\\d+)?|inf))`, 'i').exec(overall)?.[1]);
  const summary = stderr.includes('Summary:') ? stderr.slice(stderr.lastIndexOf('Summary:')) : '';
  const pickSum = (re: RegExp) => num(re.exec(summary)?.[1]);
  return {
    integratedLufs: pickSum(/I:\s+(-?\d+(?:\.\d+)?) LUFS/),
    loudnessRangeLu: pickSum(/LRA:\s+(-?\d+(?:\.\d+)?) LU/),
    truePeakDb: pickSum(/Peak:\s+(-?(?:\d+(?:\.\d+)?|inf)) dBFS/),
    rmsDb: pick('RMS level dB'),
    peakDb: pick('Peak level dB'),
    noiseFloorDb: pick('Noise floor dB'),
    flatFactor: pick('Flat factor'),
    peakCount: pick('Peak count'),
    samples: pick('Number of samples'),
  };
}

export async function measureLevels(file: string, signal?: AbortSignal): Promise<{ levels: LevelStats; silences: Silence[] }> {
  const { stderr } = await runFfmpeg(
    [
      '-nostats',
      '-i',
      file,
      '-af',
      `silencedetect=noise=${SECTIONING.silenceNoiseDb}dB:d=${SECTIONING.silenceMinSec},astats=metadata=0:measure_perchannel=none,ebur128=peak=true:framelog=quiet`,
      '-f',
      'null',
      '-',
    ],
    { signal },
  );
  return { levels: parseLevelStats(stderr), silences: parseSilences(stderr) };
}

/** Apply an audio filter chain → canonical WAV output (enhancement). */
export async function filterToWav(input: string, output: string, chain: string, opts: { signal?: AbortSignal; onProgressMs?: (ms: number) => void } = {}) {
  await runFfmpeg(
    ['-y', '-i', input, '-af', chain, '-ac', '1', '-ar', String(CANONICAL.sampleRate), '-c:a', CANONICAL.codec, '-f', 'wav', '-progress', 'pipe:1', '-nostats', output],
    opts,
  );
}

/** Test/dev helper: generate a WAV from a lavfi graph (sine + anullsrc). */
export async function generateTestWav(output: string, pieces: ({ tone: number; sec: number; volume?: number } | { silenceSec: number })[], sampleRate = 16_000) {
  const inputs: string[] = [];
  const labels: string[] = [];
  pieces.forEach((p, i) => {
    if ('silenceSec' in p) inputs.push('-f', 'lavfi', '-i', `anullsrc=r=${sampleRate}:cl=mono:d=${p.silenceSec}`);
    else inputs.push('-f', 'lavfi', '-i', `sine=frequency=${p.tone}:sample_rate=${sampleRate}:duration=${p.sec}`);
    labels.push(`[${i}]`);
  });
  const vol = pieces.map((p, i) => ('silenceSec' in p ? `[${i}]anull[p${i}]` : `[${i}]volume=${p.volume ?? 0.5}[p${i}]`)).join(';');
  const graph = `${vol};${pieces.map((_, i) => `[p${i}]`).join('')}concat=n=${pieces.length}:v=0:a=1[a]`;
  await runFfmpeg(['-y', ...inputs, '-filter_complex', graph, '-map', '[a]', '-ac', '1', '-ar', String(sampleRate), '-c:a', 'pcm_s16le', output]);
}
