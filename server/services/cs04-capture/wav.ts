import 'server-only';
import fs from 'node:fs';

/**
 * Canonical audio: 16 kHz mono 16-bit PCM WAV per channel (APP01-F007, APP01-F020 input).
 * Assembly streams chunk files into place so a 3-hour meeting never sits in memory.
 */
export const WAV_HEADER_BYTES = 44;

export function wavHeader(dataBytes: number, sampleRate = 16_000, channels = 1, bitsPerSample = 16): Buffer {
  const b = Buffer.alloc(WAV_HEADER_BYTES);
  const blockAlign = (channels * bitsPerSample) / 8;
  b.write('RIFF', 0, 'ascii');
  b.writeUInt32LE(36 + dataBytes, 4);
  b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii');
  b.writeUInt32LE(16, 16); // PCM fmt chunk size
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * blockAlign, 28);
  b.writeUInt16LE(blockAlign, 32);
  b.writeUInt16LE(bitsPerSample, 34);
  b.write('data', 36, 'ascii');
  b.writeUInt32LE(dataBytes, 40);
  return b;
}

export interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  dataOffset: number;
  dataBytes: number;
}

/** Parse RIFF chunks properly (fmt/data may not be at fixed offsets in files from other tools). */
export function readWavInfo(file: string): WavInfo {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    if (head.toString('ascii', 0, 4) !== 'RIFF' || head.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not_wav');
    const size = fs.fstatSync(fd).size;
    let pos = 12;
    let fmt: Omit<WavInfo, 'dataOffset' | 'dataBytes'> | null = null;
    const hdr = Buffer.alloc(8);
    while (pos + 8 <= size) {
      fs.readSync(fd, hdr, 0, 8, pos);
      const id = hdr.toString('ascii', 0, 4);
      const len = hdr.readUInt32LE(4);
      if (id === 'fmt ') {
        const f = Buffer.alloc(16);
        fs.readSync(fd, f, 0, 16, pos + 8);
        fmt = { channels: f.readUInt16LE(2), sampleRate: f.readUInt32LE(4), bitsPerSample: f.readUInt16LE(14) };
      } else if (id === 'data') {
        if (!fmt) throw new Error('wav_no_fmt');
        return { ...fmt, dataOffset: pos + 8, dataBytes: Math.min(len, size - pos - 8) };
      }
      pos += 8 + len + (len % 2);
    }
    throw new Error('wav_no_data');
  } finally {
    fs.closeSync(fd);
  }
}

export interface AssemblyChunk {
  absPath: string;
  startSample: number;
  samples: number;
}

export interface AssemblyResult {
  startSample: number;
  endSample: number;
  dataBytes: number;
  /** Holes filled with silence (sample ranges on the meeting timeline). */
  holes: { startSample: number; endSample: number }[];
  /** Overlapping samples dropped (clock re-anchoring on joined devices). */
  overlapSamples: number;
}

const ZERO = Buffer.alloc(64 * 1024);

function writeZeros(fd: number, samples: number) {
  let bytes = samples * 2;
  while (bytes > 0) {
    const n = Math.min(bytes, ZERO.length);
    fs.writeSync(fd, ZERO, 0, n);
    bytes -= n;
  }
}

/**
 * Write one channel's WAV: an optional earlier canonical file (resume, APP07-F023) followed by the
 * new chunks in timeline order. Holes become silence (and are reported); overlaps are trimmed.
 */
export function assembleChannelWav(outPath: string, opts: { base?: { path: string; startSample: number } | null; chunks: AssemblyChunk[]; sampleRate?: number }): AssemblyResult {
  const sampleRate = opts.sampleRate ?? 16_000;
  const chunks = [...opts.chunks].sort((a, b) => a.startSample - b.startSample);
  const holes: AssemblyResult['holes'] = [];
  let overlap = 0;
  const fd = fs.openSync(outPath, 'w');
  try {
    fs.writeSync(fd, wavHeader(0, sampleRate));
    let start: number | null = null;
    let cursor = 0;
    if (opts.base) {
      const info = readWavInfo(opts.base.path);
      if (info.sampleRate !== sampleRate || info.channels !== 1 || info.bitsPerSample !== 16) throw new Error('base_format_mismatch');
      start = opts.base.startSample;
      const rfd = fs.openSync(opts.base.path, 'r');
      try {
        const buf = Buffer.alloc(256 * 1024);
        let remaining = info.dataBytes - (info.dataBytes % 2);
        let pos = info.dataOffset;
        while (remaining > 0) {
          const n = fs.readSync(rfd, buf, 0, Math.min(buf.length, remaining), pos);
          if (n <= 0) break;
          fs.writeSync(fd, buf, 0, n);
          pos += n;
          remaining -= n;
        }
      } finally {
        fs.closeSync(rfd);
      }
      cursor = start + Math.floor(info.dataBytes / 2);
    }
    for (const c of chunks) {
      if (c.samples <= 0) continue;
      if (start === null) {
        start = c.startSample;
        cursor = c.startSample;
      }
      let skip = 0;
      if (c.startSample > cursor) {
        holes.push({ startSample: cursor, endSample: c.startSample });
        writeZeros(fd, c.startSample - cursor);
        cursor = c.startSample;
      } else if (c.startSample < cursor) {
        skip = Math.min(c.samples, cursor - c.startSample);
        overlap += skip;
      }
      if (skip >= c.samples) continue;
      const data = fs.readFileSync(c.absPath);
      const usable = Math.min(c.samples, Math.floor(data.length / 2));
      if (usable <= skip) continue;
      fs.writeSync(fd, data, skip * 2, (usable - skip) * 2);
      cursor += usable - skip;
    }
    const startSample = start ?? 0;
    const dataBytes = (cursor - startSample) * 2;
    fs.writeSync(fd, wavHeader(dataBytes, sampleRate), 0, WAV_HEADER_BYTES, 0);
    return { startSample, endSample: cursor, dataBytes, holes, overlapSamples: overlap };
  } finally {
    fs.closeSync(fd);
  }
}
