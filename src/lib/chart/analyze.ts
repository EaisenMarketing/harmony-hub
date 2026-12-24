// Motor de escucha: pulso, compás, acordes, tonalidad y secciones a partir del audio.
// Es código puro (sin DOM) para poder ejecutarlo en un worker y probarlo en Node.
import { mod12, type KeySig } from './theory';
import type { ChartChord, ChartSection } from './model';

export const ANALYSIS_RATE = 22050;

export interface AudioAnalysis {
  key: KeySig;
  tempo: number;
  meter: number;
  downbeat: number;
  beats: number[];
  duration: number;
  chords: ChartChord[];
  sections: ChartSection[];
}

// ---------------------------------------------------------------------- FFT

class FFT {
  private cos: Float32Array;
  private sin: Float32Array;
  private rev: Uint32Array;
  private re: Float32Array;
  private im: Float32Array;
  private win: Float32Array;
  readonly mag: Float32Array;

  constructor(readonly n: number) {
    this.cos = new Float32Array(n / 2);
    this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = Math.sin((2 * Math.PI * i) / n);
    }
    const bits = Math.log2(n);
    this.rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1);
      this.rev[i] = r;
    }
    this.re = new Float32Array(n);
    this.im = new Float32Array(n);
    this.win = Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    this.mag = new Float32Array(n / 2);
  }

  /** Magnitudes del tramo que empieza en `start` (fuera del audio = silencio). */
  run(x: Float32Array, start: number): Float32Array {
    const { n, re, im, rev, cos, sin, win, mag } = this;
    for (let i = 0; i < n; i++) {
      const s = start + i;
      re[rev[i]] = s >= 0 && s < x.length ? x[s] * win[i] : 0;
    }
    im.fill(0);
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1;
      const step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j;
          const b = a + half;
          const tr = re[b] * cos[k] + im[b] * sin[k];
          const ti = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    for (let i = 0; i < n / 2; i++) mag[i] = (2 * Math.hypot(re[i], im[i])) / n;
    return mag;
  }
}

// -------------------------------------------------------------------- pulso

const ONSET_N = 1024;
const ONSET_HOP = 256;

/** Envolvente de ataques (flujo espectral en bandas logarítmicas). */
function onsetEnvelope(x: Float32Array, sr: number) {
  const fft = new FFT(ONSET_N);
  const frames = Math.max(1, Math.floor(x.length / ONSET_HOP));
  const B = 36;
  const edges = Array.from({ length: B + 1 }, (_, i) =>
    Math.max(1, Math.round((40 * Math.pow(9000 / 40, i / B) * ONSET_N) / sr)));
  const env = new Float32Array(frames);
  const low = new Float32Array(frames);
  const prev = new Float32Array(B);
  for (let f = 0; f < frames; f++) {
    const m = fft.run(x, f * ONSET_HOP - ONSET_N / 2);
    let flux = 0;
    for (let b = 0; b < B; b++) {
      let e = 0;
      const lo = edges[b];
      const hi = Math.max(lo + 1, edges[b + 1]);
      for (let k = lo; k < hi; k++) e += m[k];
      const v = Math.log1p((1000 * e) / (hi - lo));
      const d = f ? Math.max(0, v - prev[b]) : 0;
      flux += d;
      if (b < 8) low[f] += d;
      prev[b] = v;
    }
    env[f] = flux;
  }
  // Quita la media local para que los pasajes densos no dominen.
  const w = Math.round((0.4 * sr) / ONSET_HOP);
  const out = new Float32Array(frames);
  let sum = 0;
  for (let i = 0; i < Math.min(w, frames); i++) sum += env[i];
  let sq = 0;
  for (let i = 0; i < frames; i++) {
    if (i + w < frames) sum += env[i + w];
    if (i - w - 1 >= 0) sum -= env[i - w - 1];
    const n = Math.min(frames - 1, i + w) - Math.max(0, i - w) + 1;
    out[i] = Math.max(0, env[i] - sum / n);
    sq += out[i] * out[i];
  }
  const sd = Math.sqrt(sq / frames) || 1;
  for (let i = 0; i < frames; i++) out[i] /= sd;
  return { env: out, low, fps: sr / ONSET_HOP };
}

function estimatePeriod(env: Float32Array, fps: number): number {
  const maxLag = Math.min(env.length - 1, Math.ceil(fps * 4));
  const ac = new Float32Array(maxLag + 1);
  for (let l = 1; l <= maxLag; l++) {
    let s = 0;
    for (let i = l; i < env.length; i++) s += env[i] * env[i - l];
    ac[l] = s / (env.length - l);
  }
  const at = (l: number) => {
    const i = Math.floor(l);
    return i + 1 > maxLag ? 0 : ac[i] + (ac[i + 1] - ac[i]) * (l - i);
  };
  let best = fps * 0.5;
  let bestScore = -Infinity;
  for (let bpm = 50; bpm <= 200; bpm += 0.25) {
    const lag = (60 * fps) / bpm;
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 105) / 0.75, 2));
    const score = (at(lag) + 0.6 * at(lag * 2) + 0.4 * at(lag * 4) + 0.25 * at(lag * 3)) * prior;
    if (score > bestScore) { bestScore = score; best = lag; }
  }
  return best;
}

/** Programación dinámica (Ellis): pulsos en ataques fuertes y con separación regular. */
function trackBeats(env: Float32Array, period: number): number[] {
  const n = env.length;
  const score = new Float32Array(n);
  const from = new Int32Array(n).fill(-1);
  const lo = Math.round(period / 2);
  const hi = Math.round(period * 2);
  for (let i = 0; i < n; i++) {
    let best = 0;
    let arg = -1;
    for (let l = lo; l <= hi && l <= i; l++) {
      const pen = Math.log(l / period);
      const s = score[i - l] - 90 * pen * pen;
      if (s > best) { best = s; arg = i - l; }
    }
    const local = env[i] + 0.5 * ((env[i - 1] ?? 0) + (env[i + 1] ?? 0));
    score[i] = local + best;
    from[i] = arg;
  }
  let end = n - 1;
  for (let i = Math.max(0, n - hi); i < n; i++) if (score[i] > score[end]) end = i;
  const beats: number[] = [];
  for (let i = end; i >= 0; i = from[i]) beats.push(i);
  return beats.reverse();
}

// ------------------------------------------------------------------- croma

const CHROMA_N = 8192;
const CHROMA_HOP = 2048;

interface ChromaFrames { treble: Float32Array[]; bass: Float32Array[]; rms: Float32Array; fps: number }

function chromaFrames(x: Float32Array, sr: number, onProgress: (p: number) => void): ChromaFrames {
  const fft = new FFT(CHROMA_N);
  const frames = Math.max(1, Math.ceil(x.length / CHROMA_HOP));
  const kMin = Math.floor((38 * CHROMA_N) / sr);
  const kMax = Math.ceil((2100 * CHROMA_N) / sr);
  const peaks: { midi: number; amp: number }[][] = [];
  const rms = new Float32Array(frames);
  let tr = 0;
  let ti = 0;

  for (let f = 0; f < frames; f++) {
    const m = fft.run(x, f * CHROMA_HOP - CHROMA_N / 2);
    const list: { midi: number; amp: number }[] = [];
    let e = 0;
    let max = 0;
    for (let k = kMin; k <= kMax; k++) { e += m[k] * m[k]; if (m[k] > max) max = m[k]; }
    rms[f] = Math.sqrt(e);
    // Solo picos: lo tonal sobresale; la percusión es plana y desaparece.
    for (let k = kMin; k <= kMax; k++) {
      const v = m[k];
      if (v < max * 0.01 || v < 1e-5 || v <= m[k - 1] || v < m[k + 1]) continue;
      const span = Math.max(4, Math.round(k * 0.08));
      let mean = 0;
      for (let j = k - span; j <= k + span; j++) mean += m[Math.max(0, j)];
      mean /= 2 * span + 1;
      if (v < mean * 1.8) continue;
      const a = Math.log(m[k - 1] + 1e-9);
      const b = Math.log(v + 1e-9);
      const c = Math.log(m[k + 1] + 1e-9);
      const den = a - 2 * b + c;
      const off = den ? (0.5 * (a - c)) / den : 0;
      const midi = 69 + 12 * Math.log2((((k + off) * sr) / CHROMA_N) / 440);
      const amp = Math.sqrt(v);
      list.push({ midi, amp });
      if (midi > 45) {
        const ph = 2 * Math.PI * (midi - Math.round(midi));
        tr += amp * Math.cos(ph);
        ti += amp * Math.sin(ph);
      }
    }
    peaks.push(list);
    if (f % 200 === 0) onProgress(f / frames);
  }

  // Corrige grabaciones que no están exactamente en A = 440.
  const tuning = Math.atan2(ti, tr) / (2 * Math.PI);
  const treble: Float32Array[] = [];
  const bass: Float32Array[] = [];
  for (const list of peaks) {
    const t = new Float32Array(12);
    const b = new Float32Array(12);
    for (const p of list) {
      const midi = p.midi - tuning;
      const near = Math.round(midi);
      const w = Math.exp(-Math.pow((midi - near) / 0.28, 2)) * p.amp;
      const pc = mod12(near);
      if (midi >= 45 && midi <= 92) {
        t[pc] += w * (midi < 52 ? 0.6 : midi > 80 ? 0.5 : 1);
      }
      if (midi >= 26 && midi <= 52) b[pc] += w * (midi < 46 ? 1 : 0.5);
    }
    treble.push(t);
    bass.push(b);
  }
  return { treble, bass, rms, fps: sr / CHROMA_HOP };
}

const normalize = (v: Float32Array) => {
  let s = 0;
  for (const x of v) s += x * x;
  s = Math.sqrt(s);
  return s > 1e-6 ? v.map((x) => x / s) : v;
};

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

// ----------------------------------------------------------------- acordes

const QUALITIES: { name: string; tones: number[]; prior: number }[] = [
  { name: '', tones: [0, 4, 7], prior: 0 },
  { name: 'm', tones: [0, 3, 7], prior: 0 },
  { name: 'maj7', tones: [0, 4, 7, 11], prior: -0.035 },
  { name: 'm7', tones: [0, 3, 7, 10], prior: -0.035 },
  { name: '7', tones: [0, 4, 7, 10], prior: -0.04 },
  { name: 'sus4', tones: [0, 5, 7], prior: -0.055 },
  { name: 'dim', tones: [0, 3, 6], prior: -0.07 },
];

const STATES = QUALITIES.flatMap((q) =>
  Array.from({ length: 12 }, (_, root) => {
    const t = new Float32Array(12);
    for (const i of q.tones) {
      // Cada nota aporta también sus armónicos 3 (quinta) y 5 (tercera mayor).
      t[mod12(root + i)] += 1;
      t[mod12(root + i + 7)] += 0.22;
      t[mod12(root + i + 4)] += 0.08;
    }
    return { root, quality: q.name, tones: q.tones.map((i) => mod12(root + i)), prior: q.prior, tpl: normalize(t) };
  }));

const SCALE: Record<KeySig['mode'], number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

function emissions(treble: Float32Array[], bass: Float32Array[], key: KeySig | null): Float32Array[] {
  const scale = key && new Set(SCALE[key.mode].map((i) => mod12(i + key.tonic)));
  const dominant = key?.mode === 'minor' ? mod12(key.tonic + 7) : -1;
  const bonus = STATES.map((s) => {
    if (!scale) return s.prior;
    const outside = s.tones.filter((t) => !scale.has(t)).length;
    const harmonicV = s.root === dominant && (s.quality === '' || s.quality === '7');
    return s.prior - (harmonicV ? 0.01 : outside * 0.035);
  });
  return treble.map((t, i) => {
    const b = bass[i];
    return Float32Array.from(STATES, (s, j) => {
      const inBass = 0.2 * b[s.root] + 0.07 * Math.max(b[s.tones[1]], b[s.tones[2]]);
      return dot(t, s.tpl) + inBass + bonus[j];
    });
  });
}

/** Viterbi: `change(i)` es lo que cuesta cambiar de acorde justo en el pulso i. */
function decode(em: Float32Array[], change: (i: number) => number): number[] {
  const S = STATES.length;
  let score = Float32Array.from(em[0]);
  const back: Int16Array[] = [];
  for (let i = 1; i < em.length; i++) {
    let arg = 0;
    for (let s = 1; s < S; s++) if (score[s] > score[arg]) arg = s;
    const jump = score[arg] - change(i);
    const next = new Float32Array(S);
    const bp = new Int16Array(S);
    for (let s = 0; s < S; s++) {
      const stay = score[s] >= jump;
      next[s] = (stay ? score[s] : jump) + em[i][s];
      bp[s] = stay ? s : arg;
    }
    back.push(bp);
    score = next;
  }
  let cur = score.indexOf(Math.max(...score));
  const path = [cur];
  for (let i = back.length - 1; i >= 0; i--) { cur = back[i][cur]; path.push(cur); }
  return path.reverse();
}

// --------------------------------------------------------------- tonalidad

const KS: Record<KeySig['mode'], number[]> = {
  major: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
  minor: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
};

function correlation(a: number[], b: number[]) {
  const ma = a.reduce((x, y) => x + y, 0) / a.length;
  const mb = b.reduce((x, y) => x + y, 0) / b.length;
  let n = 0; let da = 0; let db = 0;
  a.forEach((v, i) => { n += (v - ma) * (b[i] - mb); da += (v - ma) ** 2; db += (b[i] - mb) ** 2; });
  return n / (Math.sqrt(da * db) || 1);
}

function estimateKey(treble: Float32Array[], path: number[], loud: boolean[]): KeySig {
  const profile = new Array(12).fill(0);
  treble.forEach((t, i) => loud[i] && t.forEach((v, p) => { profile[p] += v; }));
  const active = path.filter((_, i) => loud[i]);
  const minorish = (q: string) => q === 'm' || q === 'm7';
  const last = STATES[active[active.length - 1] ?? 0];
  let best: KeySig = { tonic: 0, mode: 'major' };
  let bestScore = -Infinity;
  for (const mode of ['major', 'minor'] as const) {
    for (let tonic = 0; tonic < 12; tonic++) {
      const scale = new Set(SCALE[mode].map((i) => mod12(i + tonic)));
      let fit = 0;
      let home = 0;
      let dom = 0;
      for (const p of active) {
        const s = STATES[p];
        if (s.tones.every((t) => scale.has(t))) fit++;
        if (s.root === tonic && minorish(s.quality) === (mode === 'minor')) home++;
        if (s.root === mod12(tonic + 7)) dom++;
      }
      const n = active.length || 1;
      const isLast = last.root === tonic && minorish(last.quality) === (mode === 'minor');
      const score = correlation(profile, KS[mode].map((_, i) => KS[mode][mod12(i - tonic)]))
        + 1.2 * (fit / n) + 1.1 * (home / n) + 0.4 * (dom / n) + (isLast ? 0.15 : 0);
      if (score > bestScore) { bestScore = score; best = { tonic, mode }; }
    }
  }
  return best;
}

// ------------------------------------------------------------------ compás

function estimateMeter(novelty: number[]): { meter: number; downbeat: number } {
  const test = (meter: number) => {
    let top = { downbeat: 0, score: -Infinity };
    const all = novelty.reduce((a, b) => a + b, 0) / (novelty.length || 1);
    for (let ph = 0; ph < meter; ph++) {
      let s = 0; let n = 0;
      for (let i = ph; i < novelty.length; i += meter) { s += novelty[i]; n++; }
      const score = s / (n || 1) / (all || 1);
      if (score > top.score) top = { downbeat: ph, score };
    }
    return top;
  };
  const four = test(4);
  const three = test(3);
  // El 4/4 es mucho más común: el 3/4 tiene que ganar con claridad.
  return three.score > four.score * 1.2 ? { meter: 3, downbeat: three.downbeat } : { meter: 4, downbeat: four.downbeat };
}

// --------------------------------------------------------------- secciones

interface BarFeature { chroma: Float32Array; root: number; energy: number }

function findSections(bars: BarFeature[]): { bar: number; name: string }[] {
  const n = bars.length;
  if (n < 8) return [{ bar: 0, name: 'Intro' }];
  const sim = (a: number, b: number) =>
    dot(bars[a].chroma, bars[b].chroma) - 1.1 * Math.abs(bars[a].energy - bars[b].energy);

  // Novedad: cuánto se parece cada lado a sí mismo frente al otro lado.
  const K = 6;
  const nov = new Array(n).fill(0);
  for (let i = 4; i <= n - 4; i++) {
    let inside = 0; let ni = 0; let cross = 0; let nc = 0;
    for (let a = Math.max(0, i - K); a < Math.min(n, i + K); a++) {
      for (let b = a + 1; b < Math.min(n, i + K); b++) {
        if ((a < i) === (b < i)) { inside += sim(a, b); ni++; } else { cross += sim(a, b); nc++; }
      }
    }
    nov[i] = inside / (ni || 1) - cross / (nc || 1);
  }
  const mean = nov.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(nov.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const cuts = [0];
  const ranked = nov.map((v, i) => ({ v, i }))
    .filter(({ v, i }) => v > mean + 0.05 * sd && v >= (nov[i - 1] ?? 0) && v >= (nov[i + 1] ?? 0))
    .sort((a, b) => b.v - a.v);
  for (const { i } of ranked) if (cuts.every((c) => Math.abs(c - i) >= 4) && n - i >= 2) cuts.push(i);
  cuts.sort((a, b) => a - b);

  const segs = cuts.map((from, k) => {
    const to = cuts[k + 1] ?? n;
    let e = 0;
    for (let i = from; i < to; i++) e += bars[i].energy;
    return { from, to, energy: e / (to - from), group: -1 };
  });
  const alike = (a: typeof segs[number], b: typeof segs[number]) => {
    const len = Math.min(a.to - a.from, b.to - b.from);
    let same = 0; let chroma = 0;
    for (let i = 0; i < len; i++) {
      same += bars[a.from + i].root === bars[b.from + i].root ? 1 : 0;
      chroma += dot(bars[a.from + i].chroma, bars[b.from + i].chroma);
    }
    return (0.5 * same + 0.5 * chroma) / len - 1.2 * Math.abs(a.energy - b.energy);
  };
  let groups = 0;
  segs.forEach((s, i) => {
    let best = -1; let top = 0.58;
    for (let j = 0; j < i; j++) { const v = alike(segs[j], s); if (v > top) { top = v; best = segs[j].group; } }
    s.group = best >= 0 ? best : groups++;
  });

  const info = Array.from({ length: groups }, (_, g) => {
    const m = segs.filter((s) => s.group === g);
    return { g, count: m.length, energy: m.reduce((a, s) => a + s.energy, 0) / m.length };
  });
  const body = segs.length > 2 ? segs.slice(1) : segs;
  const repeated = info.filter((x) => body.filter((s) => s.group === x.g).length > 1);
  const pool = repeated.length ? repeated : info.filter((x) => segs.length < 2 || x.g !== segs[0].group);
  const chorus = [...pool].sort((a, b) => b.energy - a.energy)[0]?.g;
  const verse = [...info].filter((x) => x.g !== chorus && body.some((s) => s.group === x.g))
    .sort((a, b) => b.count - a.count || body.findIndex((s) => s.group === a.g) - body.findIndex((s) => s.group === b.g))[0]?.g;

  const named = segs.map((s, i) => {
    let name = 'Puente';
    if (i === 0 && segs.length > 1) name = 'Intro';
    else if (s.group === chorus) name = 'Coro';
    else if (s.group === verse || i === 1) name = 'Verso';
    else if (segs[i + 1]?.group === chorus) name = 'Pre-coro';
    else if (i === segs.length - 1) name = 'Final';
    return { bar: s.from, name };
  });
  return named.filter((s, i) => i === 0 || s.name !== named[i - 1].name);
}

// ---------------------------------------------------------------- principal

export function analyzeAudio(x: Float32Array, sr: number, onProgress: (p: number) => void = () => {}): AudioAnalysis {
  const duration = x.length / sr;
  const { env, low, fps } = onsetEnvelope(x, sr);
  onProgress(0.25);
  const period = estimatePeriod(env, fps);
  let beats = trackBeats(env, period).map((f) => f / fps);

  // Completa el pulso hasta el principio y el final del audio.
  const gaps = beats.slice(1).map((b, i) => b - beats[i]).sort((a, b) => a - b);
  const step = gaps[gaps.length >> 1] || period / fps;
  while (beats.length && beats[0] - step > 0.02) beats.unshift(beats[0] - step);
  while (beats.length && beats[beats.length - 1] + step < duration - step * 0.5) beats.push(beats[beats.length - 1] + step);
  if (beats.length < 4) beats = Array.from({ length: Math.max(4, Math.floor(duration / step)) }, (_, i) => i * step);
  onProgress(0.4);

  const cf = chromaFrames(x, sr, (p) => onProgress(0.4 + p * 0.45));

  // Croma sincronizado al pulso.
  const sync = (at: number[], gap: number) => {
    const rawT: Float32Array[] = [];
    const rawB: Float32Array[] = [];
    const level = at.map((from, i) => {
      const a = Math.round(from * cf.fps);
      const z = Math.max(a + 1, Math.round((at[i + 1] ?? from + gap) * cf.fps));
      const t = new Float32Array(12);
      const b = new Float32Array(12);
      let e = 0;
      for (let f = a; f < z && f < cf.treble.length; f++) {
        for (let p = 0; p < 12; p++) { t[p] += cf.treble[f][p]; b[p] += cf.bass[f][p]; }
        e += cf.rms[f] / (z - a);
      }
      rawT.push(t);
      rawB.push(b);
      return e;
    });
    const top = [...level].sort((a, b) => a - b)[Math.floor(at.length * 0.9)] || 1;
    return {
      rawT, level, peak: top, treble: rawT.map(normalize), bass: rawB.map(normalize),
      loud: level.map((v) => v > top * 0.03),
    };
  };

  // 1.ª pasada: acordes sin contexto → tonalidad y compás.
  let sy = sync(beats, step);
  let key = estimateKey(sy.treble, decode(emissions(sy.treble, sy.bass, null), () => 0.45), sy.loud);
  let second = decode(emissions(sy.treble, sy.bass, key), () => 0.4);

  // Una balada a 70 suele detectarse a 140: si los acordes duran dos compases, el pulso real es la mitad.
  const changes = second.flatMap((s, i) => (i && s !== second[i - 1] ? [i] : []));
  const runs = changes.slice(1).map((c, i) => c - changes[i]).sort((a, b) => a - b);
  if (60 / step > 125 && runs.length > 3 && runs[runs.length >> 1] >= 7) {
    const odd = changes.filter((c) => c % 2).length > changes.length / 2 ? 1 : 0;
    beats = beats.filter((_, i) => i % 2 === odd);
    sy = sync(beats, step * 2);
    key = estimateKey(sy.treble, decode(emissions(sy.treble, sy.bass, null), () => 0.45), sy.loud);
    second = decode(emissions(sy.treble, sy.bass, key), () => 0.4);
  }
  const { rawT, treble, bass, level, peak, loud } = sy;
  const n = beats.length;
  const lowMean = low.reduce((a, b) => a + b, 0) / low.length || 1;
  const novelty = second.map((s, i) => {
    if (!i || !loud[i]) return 0;
    const f = Math.round(beats[i] * fps);
    let kick = 0;
    for (let j = -2; j <= 2; j++) kick = Math.max(kick, low[f + j] ?? 0);
    return (s !== second[i - 1] && STATES[s].root !== STATES[second[i - 1]].root ? 1 : 0)
      + 0.5 * (1 - dot(bass[i], bass[i - 1])) + 0.02 * Math.min(6, kick / lowMean);
  });
  const { meter, downbeat } = estimateMeter(novelty);

  // 2.ª pasada: con tonalidad, y prefiriendo cambios en tiempos fuertes.
  const path = decode(emissions(treble, bass, key), (i) => {
    const pos = (((i - downbeat) % meter) + meter) % meter;
    return pos === 0 ? 0.24 : meter === 4 && pos === 2 ? 0.4 : 0.75;
  });

  const chords: ChartChord[] = [];
  for (let i = 0; i < n;) {
    let j = i + 1;
    while (j < n && path[j] === path[i] && loud[j] === loud[i]) j++;
    if (!loud[i]) {
      // Silencio largo = N.C.; uno corto prolonga el acorde anterior.
      if (j - i >= meter && j < n) chords.push({ beat: i, root: null, quality: '' });
    } else {
      const s = STATES[path[i]];
      const b = new Float32Array(12);
      for (let k = i; k < j; k++) for (let p = 0; p < 12; p++) b[p] += bass[k][p] / (j - i);
      const top = b.indexOf(Math.max(...b));
      const inverted = top !== s.root && s.tones.slice(1, 3).includes(top) && b[top] > 0.55 && b[top] > b[s.root] * 1.7;
      const prev = chords[chords.length - 1];
      const c = { beat: i, root: s.root, quality: s.quality, bass: inverted ? top : null };
      if (!prev || prev.root !== c.root || prev.quality !== c.quality || (prev.bass ?? null) !== c.bass) chords.push(c);
    }
    i = j;
  }
  onProgress(0.92);

  // Características por compás para encontrar la forma.
  const bars: BarFeature[] = [];
  for (let b = downbeat; b < n; b += meter) {
    const c = new Float32Array(12);
    let e = 0; let cnt = 0;
    const votes = new Map<number, number>();
    for (let i = b; i < Math.min(n, b + meter); i++) {
      for (let p = 0; p < 12; p++) c[p] += rawT[i][p];
      e += level[i]; cnt++;
      const r = STATES[path[i]].root;
      votes.set(r, (votes.get(r) ?? 0) + 1);
    }
    bars.push({
      chroma: normalize(c),
      root: [...votes].sort((x1, y1) => y1[1] - x1[1])[0][0],
      energy: Math.min(1.2, e / cnt / peak),
    });
  }
  const sections = findSections(bars).map((s) => ({ beat: downbeat + s.bar * meter, name: s.name }));
  onProgress(1);

  const tempo = Math.round(60 / ((beats[n - 1] - beats[0]) / Math.max(1, n - 1)));
  return {
    key, tempo, meter, downbeat, duration, chords, sections,
    beats: beats.map((b) => Math.round(Math.max(0, b) * 1000) / 1000),
  };
}
