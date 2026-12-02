import 'server-only';
import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import { env } from '@/server/config/env';

/**
 * ffmpeg runner for export conversions (APP01-F023) and redaction silencing / verification
 * (APP05-F003). Spawned as a child process with an argument array (never a shell string).
 * stderr is kept in memory for parsing only and is never logged (it can contain file metadata).
 */
export class FfmpegError extends Error {
  constructor(
    public code: 'ffmpeg_missing' | 'ffmpeg_failed' | 'ffmpeg_aborted',
    public exitCode: number | null = null,
    public stderrTail = '',
  ) {
    super(code);
  }
}

export function ffmpegBinary(): string | null {
  return env().FFMPEG_PATH || ffmpegStatic || null;
}

export function ffmpegAvailable() {
  return !!ffmpegBinary();
}

export function runFfmpeg(args: string[], opts: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<{ stderr: string }> {
  const bin = ffmpegBinary();
  if (!bin) return Promise.reject(new FfmpegError('ffmpeg_missing'));
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ['-hide_banner', '-nostdin', ...args], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (d: Buffer) => {
      stderr += d.toString('utf8');
      if (stderr.length > 2_000_000) stderr = stderr.slice(-1_000_000);
    });
    const timer = opts.timeoutMs ? setTimeout(() => child.kill('SIGKILL'), opts.timeoutMs) : null;
    const onAbort = () => child.kill('SIGKILL');
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    child.on('error', () => reject(new FfmpegError('ffmpeg_missing')));
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
      if (opts.signal?.aborted) return reject(new FfmpegError('ffmpeg_aborted', code));
      if (code === 0) resolve({ stderr });
      else reject(new FfmpegError('ffmpeg_failed', code, stderr.slice(-4000)));
    });
  });
}

/** Run ffmpeg and collect stdout (e.g. raw PCM for waveform peaks). */
export function ffmpegStdout(args: string[], opts: { timeoutMs?: number; maxBytes?: number } = {}): Promise<Buffer> {
  const bin = ffmpegBinary();
  if (!bin) return Promise.reject(new FfmpegError('ffmpeg_missing'));
  return new Promise((resolve, reject) => {
    const child = spawn(bin, ['-hide_banner', '-nostdin', '-loglevel', 'error', ...args], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    const chunks: Buffer[] = [];
    let total = 0;
    const max = opts.maxBytes ?? 256 * 1024 * 1024;
    child.stdout.on('data', (d: Buffer) => {
      total += d.length;
      if (total > max) child.kill('SIGKILL');
      else chunks.push(d);
    });
    const timer = opts.timeoutMs ? setTimeout(() => child.kill('SIGKILL'), opts.timeoutMs) : null;
    child.on('error', () => reject(new FfmpegError('ffmpeg_missing')));
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolve(Buffer.concat(chunks));
      else reject(new FfmpegError('ffmpeg_failed', code));
    });
  });
}

/** Audio encoders per export format (APP01-F023). */
export const AUDIO_FORMATS = {
  mp3: { mime: 'audio/mpeg', ext: 'mp3', args: ['-c:a', 'libmp3lame', '-b:a', '128k'] },
  wav: { mime: 'audio/wav', ext: 'wav', args: ['-c:a', 'pcm_s16le'] },
  m4a: { mime: 'audio/mp4', ext: 'm4a', args: ['-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'] },
  flac: { mime: 'audio/flac', ext: 'flac', args: ['-c:a', 'flac'] },
} as const;
export type AudioFormat = keyof typeof AUDIO_FORMATS;

/** Encoder arguments that keep a file's own container/codec family when it is rewritten in place. */
export function sameFormatEncoderArgs(ext: string): string[] {
  switch (ext.toLowerCase()) {
    case 'wav':
      return ['-c:a', 'pcm_s16le'];
    case 'mp3':
      return ['-c:a', 'libmp3lame', '-q:a', '2'];
    case 'm4a':
    case 'aac':
    case 'mp4':
    case 'mov':
      return ['-c:a', 'aac', '-b:a', '160k', '-c:v', 'copy'];
    case 'flac':
      return ['-c:a', 'flac'];
    case 'ogg':
      return ['-c:a', 'libvorbis', '-q:a', '5'];
    case 'opus':
    case 'webm':
      return ['-c:a', 'libopus', '-b:a', '96k', '-c:v', 'copy'];
    default:
      return [];
  }
}

/**
 * RMS level (dBFS) of a time window, via `astats`. Returns -Infinity for digital silence.
 * Used to verify that redacted ranges are silent (APP05-F003 verification).
 */
export async function measureRmsDb(absPath: string, startSec: number, durationSec: number): Promise<number> {
  const { stderr } = await runFfmpeg([
    '-ss',
    startSec.toFixed(3),
    '-t',
    Math.max(0.01, durationSec).toFixed(3),
    '-i',
    absPath,
    '-vn',
    '-af',
    'astats=measure_perchannel=none:measure_overall=RMS_level',
    '-f',
    'null',
    '-',
  ]);
  const m = [...stderr.matchAll(/RMS level dB:\s*(-?inf|-?[\d.]+)/gi)].pop();
  if (!m) return Number.NaN;
  return /inf/i.test(m[1]) ? -Infinity : Number(m[1]);
}

/** Probe the duration (ms) by decoding headers (no ffprobe in ffmpeg-static). */
export async function probeDurationMs(absPath: string): Promise<number | null> {
  try {
    await runFfmpeg(['-i', absPath]);
  } catch (err) {
    // `ffmpeg -i x` with no output exits 1 but prints the input info.
    const tail = err instanceof FfmpegError ? err.stderrTail : '';
    const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(tail);
    if (m) return Math.round((Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000);
  }
  return null;
}
