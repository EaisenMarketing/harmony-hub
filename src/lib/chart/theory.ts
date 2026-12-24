// Teoría para charts: acordes como datos (pitch class + calidad), tonalidad y transporte.

export type Mode = 'major' | 'minor';
export interface KeySig { tonic: number; mode: Mode }

export interface ChordValue {
  /** Pitch class de la fundamental (0 = C). null = sin acorde (N.C.). */
  root: number | null;
  /** Sufijo: '', 'm', '7', 'maj7', 'm7', 'sus4'... */
  quality: string;
  /** Bajo distinto de la fundamental (inversión). */
  bass?: number | null;
}

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Quintas de la tonalidad mayor para cada pitch class (Db, Ab, Eb, Bb, F con bemoles; F# con sostenidos).
const MAJOR_FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];

/** Número de alteraciones de la armadura (+ sostenidos, − bemoles). */
export const keyFifths = (k: KeySig) =>
  MAJOR_FIFTHS[mod12(k.mode === 'minor' ? k.tonic + 3 : k.tonic)];

export const usesFlats = (k: KeySig) => keyFifths(k) < 0;

export const pcName = (pc: number, key: KeySig) => (usesFlats(key) ? FLAT : SHARP)[mod12(pc)];

export const keyName = (k: KeySig) => `${pcName(k.tonic, k)}${k.mode === 'minor' ? 'm' : ''}`;

export const ALL_TONICS = Array.from({ length: 12 }, (_, i) => i);

export function parseKey(name: string): KeySig {
  const m = name.trim().match(/^([A-G])([#b]?)(m?)/);
  if (!m) return { tonic: 0, mode: 'major' };
  return { tonic: mod12(LETTER[m[1]] + accidental(m[2])), mode: m[3] ? 'minor' : 'major' };
}

const accidental = (a?: string) => (a === '#' || a === '♯' ? 1 : a === 'b' || a === '♭' ? -1 : 0);

/** Lee "Ebmaj7", "Bb/D", "F#m7b5"... Devuelve null si no es un acorde. */
export function parseChord(text: string): ChordValue | null {
  const t = text.trim();
  if (/^n\.?c\.?$/i.test(t)) return { root: null, quality: '' };
  const m = t.match(/^([A-Ga-g])([#b♯♭]?)([^/]*)(?:\/([A-Ga-g])([#b♯♭]?))?$/);
  if (!m) return null;
  const quality = m[3].trim()
    .replace(/^(min|-)/, 'm')
    .replace(/^(M7|Maj7|Δ7?)/, 'maj7')
    .replace(/^maj$/i, '');
  if (!/^(m|maj|dim|aug|sus|add|no|[#b+°ø()\d])*$/.test(quality)) return null;
  const root = mod12(LETTER[m[1].toUpperCase()] + accidental(m[2]));
  const bass = m[4] ? mod12(LETTER[m[4].toUpperCase()] + accidental(m[5])) : null;
  return { root, quality, bass: bass === root ? null : bass };
}

export const transposeChord = (c: ChordValue, semis: number): ChordValue =>
  c.root === null ? c : {
    root: mod12(c.root + semis),
    quality: c.quality,
    bass: c.bass == null ? null : mod12(c.bass + semis),
  };

export function chordLabel(c: ChordValue, key: KeySig): string {
  if (c.root === null) return 'N.C.';
  const bass = c.bass == null ? '' : `/${pcName(c.bass, key)}`;
  return `${pcName(c.root, key)}${c.quality}${bass}`;
}

// En Nashville los tonos menores se numeran desde su relativo mayor.
const DEGREES = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];
const degree = (pc: number, key: KeySig) =>
  DEGREES[mod12(pc - (key.mode === 'minor' ? key.tonic + 3 : key.tonic))];

export function nashvilleLabel(c: ChordValue, key: KeySig): string {
  if (c.root === null) return 'N.C.';
  const q = c.quality.startsWith('m') && !c.quality.startsWith('maj') ? `-${c.quality.slice(1)}` : c.quality;
  const bass = c.bass == null ? '' : `/${degree(c.bass, key)}`;
  return `${degree(c.root, key)}${q}${bass}`;
}

/** Notas (pitch classes) que suenan en el acorde, para reproducirlo. */
export function chordTones(c: ChordValue): number[] {
  if (c.root === null) return [];
  const q = c.quality;
  const minor = /^m(?!aj)/.test(q);
  const third = /sus4|sus$/.test(q) ? 5 : /sus2/.test(q) ? 2 : /5$/.test(q) && q === '5' ? null : minor || /dim|°|ø/.test(q) ? 3 : 4;
  const fifth = /dim|°|ø|b5/.test(q) ? 6 : /aug|\+|#5/.test(q) ? 8 : 7;
  const out = [0, third, fifth].filter((x): x is number => x !== null);
  if (/maj(7|9|11|13)/.test(q)) out.push(11);
  else if (/dim7|°7/.test(q)) out.push(9);
  else if (/(^|[^dj])(7|9|11|13)/.test(q) && !/add/.test(q)) out.push(10);
  if (/^m?6/.test(q)) out.push(9);
  if (/9/.test(q)) out.push(2);
  return out.map((i) => mod12(c.root! + i));
}
