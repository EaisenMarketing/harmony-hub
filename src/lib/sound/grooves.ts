// Ritmos de acompañamiento. Cada carácter es una semicorchea: 1 a 9 es la fuerza del golpe, '.' silencio.
import type { DrumHit } from './bank';

export type GrooveId = 'off' | 'pop' | 'rock' | 'balada' | 'blues' | 'bossa' | 'funk';

interface GuitarStroke { step: number; dir: 'down' | 'up'; vel: number; len: number }
interface Groove {
  label: string;
  /** Tempo cómodo para empezar. */
  bpm: number;
  drums: Partial<Record<DrumHit, string>>;
  /** Rasgueo; vacío = arpegio con los dedos. */
  strum: GuitarStroke[];
  /** [paso, grado, duración en pasos, fuerza]. 'n' = nota de paso hacia el acorde siguiente. */
  bass: [number, 'r' | '5' | 'n', number, number][];
  /** Acordes del piano: [paso, duración, fuerza]. Vacío = arpegio. */
  comp: [number, number, number][];
  /** Reparto de cada par de corcheas: 0.5 = iguales, 0.64 = con swing. */
  swing: number;
  /** Relleno del último compás de la vuelta. */
  fill: Partial<Record<DrumHit, string>>;
}

const s = (pattern: string): GuitarStroke[] => {
  // D/U fuerte, d/u suave, x apagado; la duración llega hasta el golpe siguiente.
  const at = [...pattern].map((c, i) => ({ c, i })).filter((x) => x.c !== '.');
  return at.map(({ c, i }, n) => ({
    step: i,
    dir: /d|x/i.test(c) ? 'down' : 'up',
    vel: c === 'D' ? 0.78 : c === 'd' ? 0.56 : c === 'U' ? 0.6 : c === 'x' ? 0.4 : 0.42,
    len: c === 'x' ? 0.35 : (at[n + 1]?.i ?? 16) - i + 0.6,
  }));
};

export const GROOVES: Record<Exclude<GrooveId, 'off'>, Groove> = {
  pop: {
    label: 'Pop', bpm: 92, swing: 0.5,
    drums: { kick: '8.......5.7.....', snare: '....7.......7...', hat: '6...4...6...4.3.' },
    strum: s('D...d.u...U.d.u.'),
    bass: [[0, 'r', 6, 0.8], [8, 'r', 2, 0.6], [10, 'r', 4, 0.72], [14, 'n', 2, 0.55]],
    comp: [[0, 6, 0.62], [6, 4, 0.42], [10, 6, 0.5]],
    fill: { snare: '....7.......6.7.', tom3: '..............5.', hat: '6...4...6.......' },
  },
  rock: {
    label: 'Rock', bpm: 108, swing: 0.5,
    drums: { kick: '9.......8.7.....', snare: '....8.......8...', hat: '7.4.6.4.7.4.6.4.' },
    strum: s('D.d.D.u.d.U.D.u.'),
    bass: [[0, 'r', 2, 0.85], [2, 'r', 2, 0.6], [4, 'r', 2, 0.75], [6, 'r', 2, 0.6], [8, 'r', 2, 0.82], [10, 'r', 2, 0.65], [12, 'r', 2, 0.72], [14, 'n', 2, 0.62]],
    comp: [[0, 4, 0.7], [4, 4, 0.5], [8, 2, 0.6], [10, 6, 0.55]],
    fill: { snare: '....8.....5.7.8.', tom1: '........7.......', tom2: '.........5......', tom4: '...........6.7..', hat: '7.4.6.4.........' },
  },
  balada: {
    label: 'Balada', bpm: 72, swing: 0.5,
    drums: { kick: '7.........4.....', ghost: '....7.......7...', ride: '5...3...5...3.2.' },
    strum: [],
    bass: [[0, 'r', 10, 0.68], [10, '5', 5, 0.5]],
    comp: [],
    fill: { ghost: '....7.......5.6.', tom4: '..............4.', ride: '5...3...5.......' },
  },
  blues: {
    label: 'Blues', bpm: 84, swing: 0.65,
    drums: { kick: '8.......7.......', snare: '....7.......7...', ghost: '......3.......4.', ride: '7...6.4.7...6.4.' },
    strum: s('D...d.u.D...d.u.'),
    bass: [[0, 'r', 4, 0.8], [4, 'r', 4, 0.62], [8, '5', 4, 0.72], [12, 'n', 4, 0.62]],
    comp: [[2, 2, 0.5], [6, 4, 0.55], [14, 2, 0.45]],
    fill: { snare: '....7.....4.5.7.', ride: '7...6.4.........', tom2: '........5.......' },
  },
  bossa: {
    label: 'Bossa', bpm: 116, swing: 0.5,
    drums: { kick: '6.....4.6.....4.', ghost: '6.....6.....5...', hat: '4.3.4.3.4.3.4.3.' },
    strum: s('d.....u...d..u..'),
    bass: [[0, 'r', 6, 0.7], [6, '5', 2, 0.52], [8, '5', 6, 0.66], [14, 'n', 2, 0.5]],
    comp: [[0, 3, 0.5], [6, 3, 0.45], [12, 4, 0.48]],
    fill: { ghost: '6.....6...5.6.5.' },
  },
  funk: {
    label: 'Funk', bpm: 98, swing: 0.53,
    drums: { kick: '9..5......7..5..', snare: '....8.......8...', ghost: '.......3.4.....3', hat: '7.4.6.4.7.4.6.4.' },
    strum: s('D..uxxU...d.x.U.'),
    bass: [[0, 'r', 2, 0.85], [3, 'r', 1, 0.55], [6, 'r', 2, 0.65], [10, '5', 2, 0.72], [13, 'r', 1, 0.6], [14, 'n', 2, 0.62]],
    comp: [[0, 1.5, 0.62], [3, 1, 0.45], [6, 2, 0.55], [14, 1.5, 0.5]],
    fill: { snare: '....8..4..6.7.8.', tom3: '.........5......', hat: '7.4.6.4.........' },
  },
};

export const GROOVE_LABELS: [GrooveId, string][] = [
  ...Object.entries(GROOVES).map(([id, g]) => [id as GrooveId, g.label] as [GrooveId, string]),
  ['off', 'Sin batería'],
];

/** El ritmo que más se parece al género que dice la progresión. */
export const grooveForGenre = (genre = ''): GrooveId =>
  /bossa|latin/i.test(genre) ? 'bossa' : /blues|jazz|doo/i.test(genre) ? 'blues' : /funk|soul|r&b/i.test(genre) ? 'funk'
    : /balad|emotiv|cine|folk|flamenc|clásic/i.test(genre) && !/rock/i.test(genre) ? 'balada' : /rock|metal|grunge/i.test(genre) && !/pop/i.test(genre) ? 'rock' : 'pop';

/** Fuerza (0 a 1) del golpe en ese paso; 0 = no suena. */
export const hitAt = (pattern: string | undefined, step: number) => {
  const c = pattern?.[step];
  return !c || c === '.' ? 0 : Number(c) / 9;
};

/** Pequeña imprecisión humana, en segundos. */
export const drift = (ms = 5) => ((Math.random() + Math.random() - 1) * ms) / 1000;
export const sway = (v: number, amount = 0.1) => v * (1 - amount + Math.random() * amount * 2);
