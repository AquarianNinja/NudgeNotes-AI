/**
 * On-device speaker detection core (APP01-F016 / APP01-F018 local engine). Pure functions used by
 * client/workers/diarize.worker.ts — no DOM, no network, no storage.
 *
 * Pipeline: pyannote segmentation-3.0 (powerset classes, ≤ 3 local speakers per 10 s window) →
 * per-window local speakers → lightweight voice statistics (MFCC mean + std) computed IN MEMORY →
 * constrained agglomerative clustering within ONE meeting → global speaker turns.
 * The statistics exist only inside the worker for the duration of the run; they are never posted,
 * stored or reused across meetings (cross-meeting recognition is APP07-F012, flag-gated).
 */
export const SAMPLE_RATE = 16_000;
export const WINDOW_SECONDS = 10;
/** pyannote/segmentation-3.0 powerset: ∅, {1}, {2}, {3}, {1,2}, {1,3}, {2,3}. */
export const POWERSET: number[][] = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2]];
export const DEFAULT_CLUSTER_THRESHOLD = 0.55;
export const MIN_ITEM_SECONDS = 1.0;

export interface WindowSegment {
  id: number;
  start: number;
  end: number;
  confidence: number;
}

export interface LocalTurn {
  window: number;
  local: number;
  startS: number;
  endS: number;
  confidence: number;
  overlap: boolean;
}

/** Window-relative powerset segments → local single-speaker turns (absolute seconds). Overlap goes to the speaker who was already talking. */
export function powersetToLocalTurns(window: number, offsetS: number, segs: WindowSegment[]): LocalTurn[] {
  const out: LocalTurn[] = [];
  let prevLocal: number | null = null;
  for (const s of segs) {
    const speakers = POWERSET[s.id] ?? [];
    if (!speakers.length || s.end <= s.start) {
      prevLocal = null;
      continue;
    }
    const local: number = speakers.length === 1 ? speakers[0] : prevLocal !== null && speakers.includes(prevLocal) ? prevLocal : speakers[0];
    const last = out[out.length - 1];
    const startS = offsetS + s.start;
    const endS = offsetS + s.end;
    if (last && last.local === local && last.window === window && startS - last.endS < 0.05) {
      last.endS = endS;
      last.overlap = last.overlap || speakers.length > 1;
    } else {
      out.push({ window, local, startS, endS, confidence: s.confidence, overlap: speakers.length > 1 });
    }
    prevLocal = local;
  }
  return out;
}

// ───────────── Voice statistics (MFCC mean/std), computed in memory only ─────────────
const FFT_N = 512;
const FRAME = 400; // 25 ms
const HOP = 160; // 10 ms
const MELS = 26;
const CEPS = 13;

let tables: { cos: Float64Array; sin: Float64Array; rev: Uint32Array; hamming: Float64Array; mel: Float64Array[]; dct: Float64Array[] } | null = null;

function initTables() {
  if (tables) return tables;
  const cos = new Float64Array(FFT_N / 2);
  const sin = new Float64Array(FFT_N / 2);
  for (let i = 0; i < FFT_N / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / FFT_N);
    sin[i] = -Math.sin((2 * Math.PI * i) / FFT_N);
  }
  const bits = Math.log2(FFT_N);
  const rev = new Uint32Array(FFT_N);
  for (let i = 0; i < FFT_N; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    rev[i] = r;
  }
  const hamming = new Float64Array(FRAME);
  for (let i = 0; i < FRAME; i++) hamming[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (FRAME - 1));
  const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
  const mel2hz = (m: number) => 700 * (10 ** (m / 2595) - 1);
  const lo = hz2mel(60);
  const hi = hz2mel(SAMPLE_RATE / 2);
  const points = Array.from({ length: MELS + 2 }, (_, i) => Math.floor(((FFT_N + 1) * mel2hz(lo + ((hi - lo) * i) / (MELS + 1))) / SAMPLE_RATE));
  const mel: Float64Array[] = [];
  for (let m = 1; m <= MELS; m++) {
    const f = new Float64Array(FFT_N / 2 + 1);
    for (let k = points[m - 1]; k < points[m]; k++) f[k] = (k - points[m - 1]) / Math.max(1, points[m] - points[m - 1]);
    for (let k = points[m]; k < points[m + 1]; k++) f[k] = (points[m + 1] - k) / Math.max(1, points[m + 1] - points[m]);
    mel.push(f);
  }
  const dct: Float64Array[] = [];
  for (let c = 1; c <= CEPS; c++) {
    const row = new Float64Array(MELS);
    for (let m = 0; m < MELS; m++) row[m] = Math.cos((Math.PI * c * (m + 0.5)) / MELS);
    dct.push(row);
  }
  tables = { cos, sin, rev, hamming, mel, dct };
  return tables;
}

function powerSpectrum(re: Float64Array, im: Float64Array, out: Float64Array) {
  const t = initTables();
  for (let i = 0; i < FFT_N; i++) {
    const j = t.rev[i];
    if (j > i) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= FFT_N; size <<= 1) {
    const half = size >> 1;
    const step = FFT_N / size;
    for (let i = 0; i < FFT_N; i += size) {
      for (let k = 0; k < half; k++) {
        const wr = t.cos[k * step];
        const wi = t.sin[k * step];
        const xr = re[i + k + half] * wr - im[i + k + half] * wi;
        const xi = re[i + k + half] * wi + im[i + k + half] * wr;
        re[i + k + half] = re[i + k] - xr;
        im[i + k + half] = im[i + k] - xi;
        re[i + k] += xr;
        im[i + k] += xi;
      }
    }
  }
  for (let k = 0; k <= FFT_N / 2; k++) out[k] = re[k] * re[k] + im[k] * im[k];
}

/** MFCC (c1..c13) mean and standard deviation over the given sample ranges → 26 numbers, or null if too little speech. */
export function voiceStats(audio: Float32Array, ranges: [number, number][], maxFrames = 3000): Float64Array | null {
  const t = initTables();
  const re = new Float64Array(FFT_N);
  const im = new Float64Array(FFT_N);
  const spec = new Float64Array(FFT_N / 2 + 1);
  const sum = new Float64Array(CEPS);
  const sq = new Float64Array(CEPS);
  const logMel = new Float64Array(MELS);
  let frames = 0;
  const totalFrames = ranges.reduce((n, [a, b]) => n + Math.max(0, Math.floor((b - a - FRAME) / HOP) + 1), 0);
  const stride = Math.max(1, Math.ceil(totalFrames / maxFrames));
  let idx = 0;
  for (const [a, b] of ranges) {
    for (let start = Math.max(0, a); start + FRAME <= Math.min(b, audio.length); start += HOP, idx++) {
      if (idx % stride) continue;
      let energy = 0;
      re.fill(0);
      im.fill(0);
      let prev = start > 0 ? audio[start - 1] : 0;
      for (let i = 0; i < FRAME; i++) {
        const x = audio[start + i];
        const v = (x - 0.97 * prev) * t.hamming[i];
        prev = x;
        re[i] = v;
        energy += x * x;
      }
      if (energy / FRAME < 1e-7) continue; // near-silence carries no voice information
      powerSpectrum(re, im, spec);
      for (let m = 0; m < MELS; m++) {
        let e = 0;
        const f = t.mel[m];
        for (let k = 0; k < f.length; k++) if (f[k]) e += f[k] * spec[k];
        logMel[m] = Math.log(e + 1e-10);
      }
      for (let c = 0; c < CEPS; c++) {
        let v = 0;
        const row = t.dct[c];
        for (let m = 0; m < MELS; m++) v += row[m] * logMel[m];
        sum[c] += v;
        sq[c] += v * v;
      }
      frames++;
    }
  }
  if (frames < 20) return null;
  const out = new Float64Array(CEPS * 2);
  for (let c = 0; c < CEPS; c++) {
    const mean = sum[c] / frames;
    out[c] = mean;
    out[CEPS + c] = Math.sqrt(Math.max(0, sq[c] / frames - mean * mean));
  }
  return out;
}

// ───────────── Constrained agglomerative clustering (one meeting, in memory) ─────────────
export interface ClusterItem {
  key: string;
  window: number;
  vec: Float64Array | null;
  /** Seconds of speech. */
  weight: number;
}

function cosineDistance(a: Float64Array, b: Float64Array) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? 1 - dot / Math.sqrt(na * nb) : 1;
}

/** z-score each dimension across items (removes channel/room offsets shared by everyone). */
function normalise(vecs: Float64Array[]) {
  if (!vecs.length) return vecs;
  const d = vecs[0].length;
  const mean = new Float64Array(d);
  const sd = new Float64Array(d);
  for (const v of vecs) for (let i = 0; i < d; i++) mean[i] += v[i] / vecs.length;
  for (const v of vecs) for (let i = 0; i < d; i++) sd[i] += (v[i] - mean[i]) ** 2 / vecs.length;
  return vecs.map((v) => v.map((x, i) => (x - mean[i]) / (Math.sqrt(sd[i]) || 1)));
}

/**
 * Average-linkage clustering with a cannot-link constraint: two local speakers from the same window
 * are different people (the segmentation model already separated them). Stops at `threshold`, or at
 * `numSpeakers` when the owner said how many people spoke. Short items join their nearest allowed cluster.
 */
export function clusterItems(items: ClusterItem[], opts: { threshold?: number; numSpeakers?: number | null; maxSpeakers?: number } = {}): Map<string, number> {
  const threshold = opts.threshold ?? DEFAULT_CLUSTER_THRESHOLD;
  const maxSpeakers = opts.maxSpeakers ?? 12;
  const target = opts.numSpeakers && opts.numSpeakers > 0 ? opts.numSpeakers : null;
  const strong = items.filter((x) => x.vec && x.weight >= MIN_ITEM_SECONDS);
  const weak = items.filter((x) => !strong.includes(x));
  const result = new Map<string, number>();
  if (!strong.length) {
    // Too little speech to compare voices: keep the segmentation model's own local labels.
    items.forEach((x) => result.set(x.key, Number(x.key.split(':')[1] ?? 0)));
    return result;
  }
  const vecs = normalise(strong.map((x) => x.vec!));
  type C = { members: number[]; windows: Set<number>; alive: boolean };
  const clusters: C[] = strong.map((x, i) => ({ members: [i], windows: new Set([x.window]), alive: true }));
  const n = clusters.length;
  const dist: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) dist[i][j] = dist[j][i] = strong[i].window === strong[j].window ? Infinity : cosineDistance(vecs[i], vecs[j]);
  let alive = n;
  while (alive > 1) {
    let bi = -1;
    let bj = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!clusters[i].alive) continue;
      for (let j = i + 1; j < n; j++) {
        if (clusters[j].alive && dist[i][j] < best) {
          best = dist[i][j];
          bi = i;
          bj = j;
        }
      }
    }
    if (bi < 0 || best === Infinity) break;
    const mustMerge = alive > maxSpeakers || (target !== null && alive > target);
    if (!mustMerge && (target !== null ? alive <= target : best > threshold)) break;
    const a = clusters[bi];
    const b = clusters[bj];
    const na = a.members.length;
    const nb = b.members.length;
    for (let k = 0; k < n; k++) {
      if (k === bi || k === bj || !clusters[k].alive) continue;
      const dk = dist[bi][k] === Infinity || dist[bj][k] === Infinity ? Infinity : (na * dist[bi][k] + nb * dist[bj][k]) / (na + nb);
      dist[bi][k] = dist[k][bi] = dk;
    }
    // Cannot-link: a cluster may not contain two local speakers of the same window.
    for (let k = 0; k < n; k++) {
      if (k === bi || !clusters[k].alive) continue;
      for (const w of b.windows) if (clusters[k].windows.has(w)) dist[bi][k] = dist[k][bi] = Infinity;
    }
    a.members.push(...b.members);
    for (const w of b.windows) a.windows.add(w);
    b.alive = false;
    alive--;
  }
  // Order clusters by first appearance so "Speaker 1" is whoever spoke first.
  const live = clusters.map((c, i) => ({ c, i })).filter((x) => x.c.alive);
  live.sort((x, y) => Math.min(...x.c.members.map((m) => strong[m].window)) - Math.min(...y.c.members.map((m) => strong[m].window)));
  const centroid = live.map(({ c }) => {
    const d = vecs[0].length;
    const s = new Float64Array(d);
    for (const m of c.members) for (let i = 0; i < d; i++) s[i] += vecs[m][i] / c.members.length;
    return s;
  });
  live.forEach(({ c }, idx) => c.members.forEach((m) => result.set(strong[m].key, idx)));
  // Weak items (little speech): nearest allowed cluster; never two locals of one window in one cluster.
  const rawStrong = strong.map((x) => x.vec!);
  for (const w of weak) {
    const taken = new Set(items.filter((x) => x.window === w.window && result.has(x.key)).map((x) => result.get(x.key)!));
    let bestIdx = -1;
    let bestD = Infinity;
    if (w.vec) {
      const z = normalise([...rawStrong, w.vec]).at(-1)!;
      centroid.forEach((c, idx) => {
        if (taken.has(idx)) return;
        const d = cosineDistance(z, c);
        if (d < bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });
    } else {
      bestIdx = [...centroid.keys()].find((idx) => !taken.has(idx)) ?? -1;
    }
    result.set(w.key, bestIdx >= 0 ? bestIdx : centroid.length + taken.size);
  }
  return result;
}

export interface OutTurn {
  startMs: number;
  endMs: number;
  speaker: string;
  confidence: number;
}

/** Local turns + cluster assignment → merged global turns (gap < 0.5 s merges). */
export function buildTurns(local: LocalTurn[], assignment: Map<string, number>): OutTurn[] {
  const sorted = [...local].sort((a, b) => a.startS - b.startS);
  const out: OutTurn[] = [];
  for (const t of sorted) {
    const g = assignment.get(`${t.window}:${t.local}`);
    if (g === undefined) continue;
    const speaker = String(g);
    const last = out[out.length - 1];
    const startMs = Math.round(t.startS * 1000);
    const endMs = Math.round(t.endS * 1000);
    if (last && last.speaker === speaker && startMs - last.endMs < 500) {
      last.endMs = Math.max(last.endMs, endMs);
      last.confidence = Math.min(last.confidence, t.confidence);
    } else {
      out.push({ startMs, endMs, speaker, confidence: Math.max(0, Math.min(1, t.confidence)) });
    }
  }
  return out;
}

/** Group local turns into clustering items with in-memory voice statistics. */
export function itemsFromTurns(audio: Float32Array, local: LocalTurn[]): ClusterItem[] {
  const groups = new Map<string, { window: number; ranges: [number, number][]; seconds: number }>();
  for (const t of local) {
    const key = `${t.window}:${t.local}`;
    const g = groups.get(key) ?? { window: t.window, ranges: [], seconds: 0 };
    if (!t.overlap) g.ranges.push([Math.floor(t.startS * SAMPLE_RATE), Math.ceil(t.endS * SAMPLE_RATE)]);
    g.seconds += t.endS - t.startS;
    groups.set(key, g);
  }
  return [...groups.entries()].map(([key, g]) => ({ key, window: g.window, weight: g.seconds, vec: g.ranges.length ? voiceStats(audio, g.ranges) : null }));
}
