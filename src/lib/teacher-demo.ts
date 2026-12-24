// Ejemplos originales para la página de maestros (no son canciones de nadie).
import type { ChartDoc } from '@/lib/chart/model';
import { parseChord } from '@/lib/chart/theory';
import { SCORE_INSTRUMENTS, midiToKey, type NoteDuration, type ScoreDoc, type ScoreInstrument } from '@/lib/score/model';

const TEMPO = 92;
const PARTS: [string, string[]][] = [
  ['Verso', ['G', 'D/F#', 'Em7', 'C', 'G', 'D/F#', 'Em7', 'C D']],
  ['Coro', ['C', 'D', 'G', 'Em7', 'C', 'D', 'G', 'G']],
];

const bars = PARTS.flatMap(([, b]) => b);
export const DEMO_CHART: ChartDoc = {
  v: 1, title: 'Canción de ejemplo', artist: 'Guitarra', key: { tonic: 7, mode: 'major' }, transpose: 0,
  tempo: TEMPO, meter: 4, downbeat: 0, words: [],
  beats: Array.from({ length: bars.length * 4 }, (_, i) => (i * 60) / TEMPO),
  duration: (bars.length * 4 * 60) / TEMPO,
  chords: bars.flatMap((bar, i) => bar.split(' ').map((c, j) => ({ ...parseChord(c)!, beat: i * 4 + j * 2 }))),
  sections: PARTS.map(([name], i) => ({ name, beat: i * PARTS[0][1].length * 4 })),
};

type Step = [str: number, fret: number, duration?: NoteDuration];

const riff = (instrument: ScoreInstrument, title: string, key: string, tempo: number, measures: Step[][]): ScoreDoc => ({
  title, instrument, key_signature: key, time_signature: '4/4', tempo, level: null, description: null,
  content: {
    measures: measures.map((m) => ({
      notes: m.map(([str, fret, duration = '8']) => ({
        keys: [midiToKey(SCORE_INSTRUMENTS[instrument].tuning![str - 1] + fret)], duration, tab: [{ str, fret }],
      })),
    })),
  },
} as ScoreDoc);

export const DEMO_TABS = {
  guitar: riff('guitar', 'Arpegio en Mi menor', 'Em', 88, [
    [[6, 0], [4, 2], [3, 0], [2, 0], [1, 0], [2, 0], [3, 0], [4, 2]],
    [[5, 3], [4, 2], [3, 0], [2, 1], [1, 0], [2, 1], [3, 0], [4, 2]],
  ]),
  bass: riff('bass', 'Línea de bajo en La menor', 'Am', 96, [
    [[4, 5, 'q'], [4, 5], [3, 7], [2, 5], [2, 7], [3, 7, 'q']],
    [[4, 3, 'q'], [4, 3], [3, 5], [2, 3], [2, 5], [3, 5, 'q']],
  ]),
};
