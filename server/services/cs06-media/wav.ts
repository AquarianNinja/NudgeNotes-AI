import 'server-only';
import fs from 'node:fs';

/**
 * Minimal PCM WAV reader/writer for canonical audio (16-bit PCM). Lets the server slice sections,
 * compute waveform peaks and serve exact time ranges without re-running ffmpeg.
 */
export interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  dataOffset: number;
  dataBytes: number;
  durationMs: number;
}

export function readWavInfo(file: string): WavInfo {
  const fd = fs.openSync(file, 'r');
  try {
    const head = Buffer.alloc(12);
    fs.readSync(fd, head, 0, 12, 0);
    if (head.toString('ascii', 0, 4) !== 'RIFF' || head.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not_wav');
    let pos = 12;
    let fmt: { sampleRate: number; channels: number; bits: number; format: number } | null = null;
    const size = fs.fstatSync(fd).size;
    const hdr = Buffer.alloc(8);
    while (pos + 8 <= size) {
      fs.readSync(fd, hdr, 0, 8, pos);
      const id = hdr.toString('ascii', 0, 4);
      let len = hdr.readUInt32LE(4);
      if (id === 'fmt ') {
        const b = Buffer.alloc(Math.min(len, 40));
        fs.readSync(fd, b, 0, b.length, pos + 8);
        fmt = { format: b.readUInt16LE(0), channels: b.readUInt16LE(2), sampleRate: b.readUInt32LE(4), bits: b.readUInt16LE(14) };
      } else if (id === 'data') {
        if (!fmt) throw new Error('wav_no_fmt');
        // ffmpeg writes 0xFFFFFFFF / 0 for streamed output: fall back to the file size.
        if (len === 0 || len === 0xffffffff || pos + 8 + len > size) len = size - (pos + 8);
        const bytesPerSec = fmt.sampleRate * fmt.channels * (fmt.bits / 8);
        return {
          sampleRate: fmt.sampleRate,
          channels: fmt.channels,
          bitsPerSample: fmt.bits,
          dataOffset: pos + 8,
          dataBytes: len,
          durationMs: Math.round((len / bytesPerSec) * 1000),
        };
      }
      pos += 8 + len + (len % 2);
    }
    throw new Error('wav_no_data');
  } finally {
    fs.closeSync(fd);
  }
}

export function wavHeader(dataBytes: number, sampleRate: number, channels = 1, bits = 16): Buffer {
  const b = Buffer.alloc(44);
  const blockAlign = channels * (bits / 8);
  b.write('RIFF', 0, 'ascii');
  b.writeUInt32LE(36 + dataBytes, 4);
  b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii');
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * blockAlign, 28);
  b.writeUInt16LE(blockAlign, 32);
  b.writeUInt16LE(bits, 34);
  b.write('data', 36, 'ascii');
  b.writeUInt32LE(dataBytes, 40);
  return b;
}

/** Byte range of [startMs, endMs) inside the data chunk, aligned to whole sample frames. */
export function sliceRange(info: WavInfo, startMs: number, endMs: number) {
  const frame = info.channels * (info.bitsPerSample / 8);
  const toByte = (ms: number) => Math.min(info.dataBytes, Math.max(0, Math.floor((ms / 1000) * info.sampleRate) * frame));
  const start = toByte(startMs);
  const end = Math.max(start, toByte(endMs));
  return { start: info.dataOffset + start, length: end - start };
}

/** A standalone WAV buffer for a time range (section upload, on-device phased transcription). */
export function readWavSlice(file: string, startMs: number, endMs: number): Buffer {
  const info = readWavInfo(file);
  const r = sliceRange(info, startMs, endMs);
  const data = Buffer.alloc(r.length);
  const fd = fs.openSync(file, 'r');
  try {
    fs.readSync(fd, data, 0, r.length, r.start);
  } finally {
    fs.closeSync(fd);
  }
  return Buffer.concat([wavHeader(r.length, info.sampleRate, info.channels, info.bitsPerSample), data]);
}

export interface Peaks {
  version: 1;
  sampleRate: number;
  durationMs: number;
  bucketMs: number;
  /** Max absolute amplitude per bucket, 0..255. */
  peaks: number[];
}

/** Waveform peaks, streamed in blocks so long meetings never load into memory at once. */
export function computePeaks(file: string, targetBuckets = 3000): Peaks {
  const info = readWavInfo(file);
  if (info.bitsPerSample !== 16) throw new Error('peaks_require_pcm16');
  const frame = info.channels * 2;
  const totalFrames = Math.floor(info.dataBytes / frame);
  const minBucketFrames = Math.floor(info.sampleRate / 100); // ≥ 10 ms per bucket
  const bucketFrames = Math.max(minBucketFrames, Math.ceil(totalFrames / targetBuckets));
  const peaks: number[] = [];
  const fd = fs.openSync(file, 'r');
  try {
    const blockFrames = bucketFrames * 64;
    const buf = Buffer.alloc(blockFrames * frame);
    let framePos = 0;
    let cur = 0;
    let inBucket = 0;
    while (framePos < totalFrames) {
      const want = Math.min(blockFrames, totalFrames - framePos);
      const read = fs.readSync(fd, buf, 0, want * frame, info.dataOffset + framePos * frame);
      const frames = Math.floor(read / frame);
      if (!frames) break;
      for (let i = 0; i < frames; i++) {
        const v = Math.abs(buf.readInt16LE(i * frame));
        if (v > cur) cur = v;
        if (++inBucket === bucketFrames) {
          peaks.push(Math.min(255, Math.round((cur / 32768) * 255)));
          cur = 0;
          inBucket = 0;
        }
      }
      framePos += frames;
    }
    if (inBucket > 0) peaks.push(Math.min(255, Math.round((cur / 32768) * 255)));
  } finally {
    fs.closeSync(fd);
  }
  return { version: 1, sampleRate: info.sampleRate, durationMs: info.durationMs, bucketMs: (bucketFrames / info.sampleRate) * 1000, peaks };
}
