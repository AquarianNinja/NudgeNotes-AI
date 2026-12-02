import 'server-only';

/**
 * Capture constants (CS-04). Values marked "placeholder" are implementation thresholds that are
 * not product decisions; they are listed in docs/open-questions/capture.md.
 */
export const CAPTURE = {
  /** Canonical capture format: 16 kHz mono PCM16 (APP01-F007). */
  sampleRate: 16_000,
  /** Largest accepted chunk body (raw PCM16). */
  maxChunkBytes: 8 * 1024 * 1024,
  /** Largest accepted photo moment (APP13-F001). */
  maxPhotoBytes: 15 * 1024 * 1024,
  /** A live session with no heartbeat for this long is treated as interrupted (APP01-F007.4). */
  staleHeartbeatMs: 90_000,
  /** A joined mic channel with no heartbeat for this long no longer blocks finalize. */
  staleChannelMs: 90_000,
  /** Join codes for a phone/second-device microphone (APP01-F058, APP07-F018). */
  joinCodeTtlMs: 10 * 60_000,
  /** Placeholder: below this the recording is final "too short" (APP01-F007.5). */
  minProcessableMs: 1_000,
  /** Placeholder: if no sample ever exceeds this peak (≈ −40 dBFS) the audio has no meaningful sound. */
  meaningfulPeak: 330,
  /** A started-but-never-recording session (failed start) is cleaned up after this long. */
  abandonedReadyMs: 24 * 3600_000,
  /** Gaps inside a channel longer than this are recorded as recording_gaps (missing audio). */
  reportGapSamples: 16_000,
} as const;

export const msToSamples = (ms: number) => Math.round(ms * (CAPTURE.sampleRate / 1000));
export const samplesToMs = (samples: number) => Math.round(samples / (CAPTURE.sampleRate / 1000));
