import { mod12, transposeChord, type ChordValue, type KeySig } from './theory';

export type ChartVersion = 'chart' | 'nashville' | 'vocal';

export interface ChartChord extends ChordValue { beat: number }
export interface ChartSection { beat: number; name: string }
export interface ChartWord { t: number; text: string }

/**
 * Un chart se guarda a nivel de pulso: así, mover el "1", cambiar el compás
 * o transportar no obliga a volver a analizar la canción.
 */
export interface ChartDoc {
  v: 1;
  title: string;
  artist: string;
  /** Tonalidad en la que suena el audio. */
  key: KeySig;
  /** Semitonos que el usuario ha transportado. */
  transpose: number;
  tempo: number;
  /** Pulsos por compás. */
  meter: number;
  /** Índice del primer pulso que cae en el "1". */
  downbeat: number;
  /** Segundo exacto de cada pulso en el audio. */
  beats: number[];
  duration: number;
  chords: ChartChord[];
  sections: ChartSection[];
  words: ChartWord[];
}

export interface BarChord { pos: number; beat: number; value: ChordValue }
export interface Bar {
  index: number;
  firstBeat: number;
  section?: string;
  chords: BarChord[];
  words: { pos: number; text: string; t: number }[];
}

export const soundingKey = (d: ChartDoc): KeySig => ({ ...d.key, tonic: mod12(d.key.tonic + d.transpose) });

/** Silencios que se añaden antes del primer pulso para completar la anacrusa. */
export const barPad = (d: ChartDoc) => (d.meter - (d.downbeat % d.meter)) % d.meter;

export const barOfBeat = (d: ChartDoc, beat: number) => Math.floor((beat + barPad(d)) / d.meter);

/** Posición fraccionaria en pulsos para un instante de audio. */
export function beatAtTime(d: ChartDoc, t: number): number {
  const b = d.beats;
  if (!b.length) return 0;
  if (t <= b[0]) return 0;
  let lo = 0;
  let hi = b.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (b[mid] <= t) lo = mid; else hi = mid - 1;
  }
  const next = b[lo + 1] ?? b[lo] + 60 / d.tempo;
  return lo + Math.min(0.999, (t - b[lo]) / Math.max(0.01, next - b[lo]));
}

export function buildBars(d: ChartDoc): Bar[] {
  if (!d.beats.length) return [];
  const pad = barPad(d);
  const total = Math.ceil((d.beats.length + pad) / d.meter);
  const bars: Bar[] = Array.from({ length: total }, (_, i) => ({
    index: i, firstBeat: i * d.meter - pad, chords: [], words: [],
  }));
  for (const c of d.chords) {
    const at = c.beat + pad;
    bars[Math.floor(at / d.meter)]?.chords.push({ pos: at % d.meter, beat: c.beat, value: transposeChord(c, d.transpose) });
  }
  // La sección se dibuja en el compás más cercano a su pulso.
  for (const s of d.sections) {
    const bar = bars[Math.min(total - 1, Math.round((s.beat + pad) / d.meter))];
    if (bar) bar.section = s.name;
  }
  for (const w of d.words) {
    const at = beatAtTime(d, w.t) + pad;
    bars[Math.floor(at / d.meter)]?.words.push({ pos: at % d.meter, text: w.text, t: w.t });
  }
  return bars;
}

// ------------------------------------------------------------------ edición

const sortByBeat = <T extends { beat: number }>(a: T[]) => [...a].sort((x, y) => x.beat - y.beat);

/** Escribe (o borra, con null) el acorde de un pulso. `value` viene en el tono visible. */
export function setChord(d: ChartDoc, beat: number, value: ChordValue | null): ChartDoc {
  const rest = d.chords.filter((c) => c.beat !== beat);
  if (!value) return { ...d, chords: rest };
  return { ...d, chords: sortByBeat([...rest, { ...transposeChord(value, -d.transpose), beat }]) };
}

export function setSection(d: ChartDoc, bar: Bar, name: string): ChartDoc {
  const pad = barPad(d);
  const rest = d.sections.filter((s) => Math.round((s.beat + pad) / d.meter) !== bar.index);
  const clean = name.trim();
  if (!clean) return { ...d, sections: rest };
  return { ...d, sections: sortByBeat([...rest, { beat: Math.max(0, bar.firstBeat), name: clean }]) };
}

export function setBarWords(d: ChartDoc, bar: Bar, text: string): ChartDoc {
  const from = Math.max(0, bar.firstBeat);
  const start = d.beats[from] ?? 0;
  const end = d.beats[bar.firstBeat + d.meter] ?? d.duration + 1;
  const isFirst = bar.index === 0;
  const isLast = d.beats[bar.firstBeat + d.meter] === undefined;
  const rest = d.words.filter((w) => !((isFirst || w.t >= start) && (isLast || w.t < end)));
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const old = bar.words;
  // Si no cambia el número de palabras se conservan sus tiempos reales.
  const words = tokens.map((tk, i) => ({
    text: tk,
    t: old.length === tokens.length ? old[i].t : start + ((end - start) * i) / tokens.length,
  }));
  return { ...d, words: [...rest, ...words].sort((a, b) => a.t - b.t) };
}

/** El "1" cae un pulso antes o después. */
export const shiftDownbeat = (d: ChartDoc, by: number): ChartDoc => ({
  ...d, downbeat: (((d.downbeat + by) % d.meter) + d.meter) % d.meter,
});

export const setMeter = (d: ChartDoc, meter: number): ChartDoc => ({ ...d, meter, downbeat: d.downbeat % meter });

export function doubleTempo(d: ChartDoc): ChartDoc {
  const beats: number[] = [];
  d.beats.forEach((b, i) => {
    const next = d.beats[i + 1] ?? b + 60 / d.tempo;
    beats.push(b, (b + next) / 2);
  });
  const up = <T extends { beat: number }>(a: T[]) => a.map((x) => ({ ...x, beat: x.beat * 2 }));
  return { ...d, tempo: d.tempo * 2, beats, downbeat: (d.downbeat * 2) % d.meter, chords: up(d.chords), sections: up(d.sections) };
}

export function halveTempo(d: ChartDoc): ChartDoc {
  const phase = d.downbeat % 2;
  const beats = d.beats.filter((_, i) => i % 2 === phase);
  const down = <T extends { beat: number }>(a: T[]) => {
    const seen = new Map<number, T>();
    a.forEach((x) => seen.set(Math.max(0, Math.round((x.beat - phase) / 2)), x));
    return [...seen].map(([beat, x]) => ({ ...x, beat })).filter((x) => x.beat < beats.length);
  };
  return {
    ...d, tempo: Math.round(d.tempo / 2), beats, downbeat: Math.floor(d.downbeat / 2) % d.meter,
    chords: down(d.chords), sections: down(d.sections),
  };
}

export const isChartDoc = (x: unknown): x is ChartDoc =>
  !!x && typeof x === 'object' && (x as ChartDoc).v === 1 && Array.isArray((x as ChartDoc).beats);
