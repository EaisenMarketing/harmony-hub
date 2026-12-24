import {
  DRUM_MAP, DYNAMIC_GAIN, keyToMidi, midiToFreq, noteBeats,
  type ScoreDoc, type ScoreInstrument, type ScoreNote,
} from './model';
import {
  createMix, loadDrums, loadNotes, newAudioContext, playDrum, playNote, type DrumHit, type Mix, type Voice,
} from '@/lib/sound/bank';

export interface FlatEvent {
  measure: number;
  index: number;
  time: number;      // segundos desde el inicio
  duration: number;  // segundos
  midis: number[];
  /** Cuerda de cada nota, si está escrita en tablatura. */
  strings: (number | undefined)[];
  drums: number[];
  rest: boolean;
  /** Duración sonora real (staccato acorta, ligadura alarga). */
  sustain: number;
  gain: number;
}

export function flattenScore(doc: ScoreDoc, fromMeasure = 0): FlatEvent[] {
  const spb = 60 / Math.max(20, doc.tempo);
  const out: FlatEvent[] = [];
  let t = 0;
  let carriedGain = 0.85;
  doc.content.measures.forEach((m, mi) => {
    m.notes.forEach((n, ni) => {
      const dur = noteBeats(n) * spb;
      if (n.dynamic) carriedGain = DYNAMIC_GAIN[n.dynamic];
      const next = m.notes[ni + 1];
      let sustain = dur * 0.95;
      if (n.articulation === 'staccato') sustain = dur * 0.45;
      else if (n.articulation === 'tenuto') sustain = dur;
      if (n.tie && next && !next.rest) sustain = dur + noteBeats(next) * spb * 0.95;
      if (n.articulation === 'fermata') sustain = dur * 1.6;
      if (mi >= fromMeasure) {
        out.push({
          measure: mi,
          index: ni,
          time: t,
          duration: dur,
          midis: n.rest ? [] : n.keys.map(keyToMidi),
          strings: n.rest ? [] : n.keys.map((_, i) => n.tab?.[i]?.str),
          drums: n.rest ? [] : (n.drums ?? []).map((d) => DRUM_MAP[d].midi),
          rest: !!n.rest,
          sustain,
          gain: carriedGain * (n.articulation === 'accent' || n.articulation === 'marcato' ? 1.25 : 1),
        });
      }
      if (mi >= fromMeasure) t += dur;
    });
  });
  return out;
}

const VOICE: Partial<Record<ScoreInstrument, Voice>> = { guitar: 'guitar', electric_guitar: 'electric', bass: 'bass', piano: 'piano' };
const DRUM_HIT: Record<number, DrumHit> = { 36: 'kick', 38: 'snare', 42: 'hat', 46: 'openhat', 49: 'crash', 51: 'ride', 48: 'tom1', 45: 'tom2', 41: 'tom4' };

/** Trompeta: la única que no tiene grabación. */
function playBrass(ctx: AudioContext, out: AudioNode, freq: number, at: number, dur: number, level = 1) {
  const g = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, at);
  filter.frequency.linearRampToValueAtTime(3200, at + 0.07);
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = freq;
  const peak = 0.16 * Math.min(1.4, Math.max(0.2, level));
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.05);
  g.gain.setValueAtTime(peak * 0.85, at + Math.max(0.05, dur - 0.08));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.1);
  osc.connect(filter).connect(g).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.2);
}

const busFor = (mix: Mix, voice: Voice) => (voice === 'electric' ? mix.guitar : mix[voice]);
const loadFor = (instrument: ScoreInstrument, midis: number[]) => {
  const voice = VOICE[instrument];
  return voice ? loadNotes(voice, midis) : instrument === 'drums' ? loadDrums() : Promise.resolve(true);
};

/** En la guitarra cada cuerda sigue sonando hasta que se vuelve a tocar. */
function ringing(events: FlatEvent[], i: number, k: number): number {
  const e = events[i];
  const str = e.strings[k];
  if (str === undefined || e.sustain < e.duration * 0.6) return e.sustain;
  for (let j = i + 1; j < events.length; j++) {
    const gap = events[j].time - e.time;
    if (gap > 2.4 || events[j].rest || events[j].strings.includes(str)) return Math.max(e.sustain, Math.min(gap, 2.4));
  }
  return Math.max(e.sustain, 2.4);
}

function playEvent(ctx: AudioContext, mix: Mix, instrument: ScoreInstrument, events: FlatEvent[], i: number, at: number) {
  const e = events[i];
  const voice = VOICE[instrument];
  const vel = Math.min(1, e.gain * 0.8) * (e.index === 0 ? 1.06 : 0.94 + Math.random() * 0.08);
  if (instrument === 'drums') e.drums.forEach((m) => playDrum(ctx, mix.drums, DRUM_HIT[m] ?? 'tom3', at, vel));
  else if (voice) {
    const rings = voice === 'guitar' || voice === 'electric';
    e.midis.forEach((m, k) => playNote(ctx, busFor(mix, voice), voice, m, at + k * (rings ? 0.012 : 0.004), rings ? ringing(events, i, k) : e.sustain, vel));
  } else e.midis.forEach((m) => playBrass(ctx, mix.piano, midiToFreq(m), at, e.sustain, e.gain));
}

export interface PlayHandle {
  stop: () => void;
}

export function playScore(
  doc: ScoreDoc,
  opts: {
    fromMeasure?: number;
    metronome?: boolean;
    onEvent?: (e: FlatEvent | null) => void;
    onEnd?: () => void;
  } = {},
): PlayHandle {
  const ctx = newAudioContext();
  const mix = createMix(ctx);
  const events = flattenScore(doc, opts.fromMeasure ?? 0);
  const timers: number[] = [];
  let stopped = false;

  void Promise.all([
    loadFor(doc.instrument, events.flatMap((e) => e.midis)),
    opts.metronome ? loadDrums(['hat']) : null,
  ]).then(() => {
    if (stopped) return;
    const start = ctx.currentTime + 0.12;
    events.forEach((e, i) => {
      const at = start + e.time;
      if (!e.rest) playEvent(ctx, mix, doc.instrument, events, i, at);
      if (opts.onEvent) {
        timers.push(window.setTimeout(() => { if (!stopped) opts.onEvent?.(e); }, (at - ctx.currentTime) * 1000));
      }
    });
    const total = events.length ? events[events.length - 1].time + events[events.length - 1].duration : 0;

    if (opts.metronome) {
      const spb = 60 / Math.max(20, doc.tempo);
      const beatsBar = parseInt(doc.time_signature.split('/')[0], 10) || 4;
      for (let b = 0; b * spb < total; b++) playDrum(ctx, mix.drums, 'hat', start + b * spb, b % beatsBar === 0 ? 0.8 : 0.5);
    }

    timers.push(window.setTimeout(() => {
      if (stopped) return;
      opts.onEvent?.(null);
      opts.onEnd?.();
      ctx.close().catch(() => undefined);
    }, (total + 1.2) * 1000));
  });

  return {
    stop: () => {
      stopped = true;
      timers.forEach(clearTimeout);
      opts.onEvent?.(null);
      ctx.close().catch(() => undefined);
    },
  };
}

/** Vista previa de una nota o acorde al hacer clic. */
export function previewNote(doc: ScoreDoc, note: ScoreNote) {
  if (note.rest) return;
  const ctx = newAudioContext();
  const [event] = flattenScore({ ...doc, content: { measures: [{ notes: [{ ...note, dynamic: undefined, duration: 'q' }] }] }, tempo: 90 });
  void loadFor(doc.instrument, event.midis).then(() => {
    playEvent(ctx, createMix(ctx), doc.instrument, [event], 0, ctx.currentTime + 0.02);
    window.setTimeout(() => ctx.close().catch(() => undefined), 2600);
  });
}
