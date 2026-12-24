// Cómo pone cada instrumento un acorde: dedos reales de guitarra, inversiones de piano y nota de bajo.
import { chordTones, mod12, parseChord, type ChordValue } from '@/lib/chart/theory';

const OPEN = [40, 45, 50, 55, 59, 64];

/** Posiciones abiertas, de la 6.ª a la 1.ª cuerda. */
const SHAPES: Record<string, string> = {
  C: 'x32010', D: 'xx0232', E: '022100', G: '320003', A: 'x02220',
  Am: 'x02210', Dm: 'xx0231', Em: '022000',
  C7: 'x32310', D7: 'xx0212', E7: '020100', G7: '320001', A7: 'x02020', B7: 'x21202',
  Cmaj7: 'x32000', Dmaj7: 'xx0222', Emaj7: '021100', Fmaj7: 'xx3210', Gmaj7: '320002', Amaj7: 'x02120',
  Dm7: 'xx0211', Em7: '020000', Am7: 'x02010',
  Dsus2: 'xx0230', Asus2: 'x02200', Dsus4: 'xx0233', Esus4: '022200', Asus4: 'x02230',
  Cadd9: 'x32030', Gadd9: '320203',
};
const NAMED = new Map(Object.entries(SHAPES).map(([name, shape]) => {
  const c = parseChord(name)!;
  return [`${c.root}:${c.quality}`, [...shape].map((f, s) => (f === 'x' ? null : OPEN[s] + Number(f)))];
}));

/** Notas por cuerda (grave a aguda). Si no hay posición abierta, arma una cejilla con las notas del acorde. */
export function guitarVoicing(c: ChordValue): (number | null)[] {
  if (c.root === null) return Array(6).fill(null);
  const named = NAMED.get(`${c.root}:${c.quality}`);
  if (named) return named;
  const tones = chordTones(c);
  const on6 = mod12(c.root - OPEN[0]);
  const on5 = mod12(c.root - OPEN[1]);
  const string = on5 < on6 ? 1 : 0;
  const fret = Math.min(on5, on6);
  const used = new Set([c.root]);
  return OPEN.map((open, s) => {
    if (s < string) return null;
    if (s === string) return open + fret;
    let best: number | null = null;
    let score = Infinity;
    for (let f = Math.max(0, fret === 0 ? 0 : fret - 1); f <= fret + 3; f++) {
      const pc = mod12(open + f);
      if (!tones.includes(pc)) continue;
      const cost = Math.abs(f - fret - 1) + (used.has(pc) ? 2.5 : 0);
      if (cost < score) { score = cost; best = open + f; }
    }
    if (best !== null) used.add(mod12(best));
    return best;
  });
}

/** Mano derecha: la inversión más cercana al acorde anterior, como haría un pianista. */
export function pianoVoicing(c: ChordValue, previous: number[] = [60, 64, 67]): number[] {
  if (c.root === null) return [];
  const tones = [...new Set(chordTones(c))].sort((a, b) => a - b);
  const center = previous.reduce((a, b) => a + b, 0) / Math.max(1, previous.length);
  let best: number[] = [];
  let score = Infinity;
  for (let i = 0; i < tones.length; i++) {
    const order = [...tones.slice(i), ...tones.slice(0, i).map((t) => t + 12)];
    for (const octave of [48, 60]) {
      const notes = order.map((t) => t + octave);
      if (notes[0] < 54 || notes[notes.length - 1] > 79) continue;
      const mid = notes.reduce((a, b) => a + b, 0) / notes.length;
      const cost = Math.abs(mid - center) + Math.abs(mid - 65) * 0.35;
      if (cost < score) { score = cost; best = notes; }
    }
  }
  return best;
}

/** Fundamental (o el bajo escrito) en la zona grave del bajo eléctrico. */
export const bassRoot = (c: ChordValue) => (c.root === null ? null : 28 + mod12((c.bass ?? c.root) - 28));
/** La quinta más cómoda: por debajo si cabe, si no por encima. */
export const bassFifth = (c: ChordValue) => {
  const root = bassRoot(c)!;
  const fifth = mod12((chordTones(c).find((t) => [6, 7, 8].includes(mod12(t - c.root!))) ?? c.root!) - 28) + 28;
  return Math.abs(fifth - root) <= 7 ? fifth : fifth < root ? fifth : root;
};
