// Instrumentos grabados de verdad (public/sounds). Aquí se cargan, se mezclan y se tocan.

export type Voice = 'guitar' | 'electric' | 'bass' | 'piano';
export type DrumHit = 'kick' | 'snare' | 'ghost' | 'hat' | 'openhat' | 'ride' | 'crash' | 'tom1' | 'tom2' | 'tom3' | 'tom4';

const every3 = (from: number, to: number) => Array.from({ length: (to - from) / 3 + 1 }, (_, i) => from + i * 3);
/** Notas MIDI que tienen grabación; las demás salen de la más cercana. */
const RECORDED: Record<Voice, number[]> = {
  guitar: [40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79, 83],
  electric: [40, 42, ...every3(45, 81)],
  bass: Array.from({ length: 12 }, (_, i) => 28 + i),
  piano: every3(33, 90),
};
const LEVEL: Record<Voice, number> = { guitar: 0.5, electric: 0.42, bass: 0.62, piano: 0.36 };
/** Lo que tarda en apagarse la cuerda al soltarla. */
const RELEASE: Record<Voice, number> = { guitar: 0.09, electric: 0.07, bass: 0.05, piano: 0.13 };

/** Archivos de cada pieza: [toques suaves, toques fuertes]. */
const DRUM_FILES: Record<DrumHit, [string[], string[]]> = {
  kick: [['kick1', 'kick2'], ['kick3', 'kick4']],
  snare: [['snare1', 'snare2'], ['snare3', 'snare4']],
  ghost: [['ghost1', 'ghost2'], ['ghost1', 'ghost2']],
  hat: [['hat1', 'hat2'], ['hat3', 'hat4']],
  openhat: [['openhat1'], ['openhat2']],
  ride: [['ride1'], ['ride2']],
  crash: [['crash1'], ['crash1']],
  tom1: [['tom1_1'], ['tom1_1']],
  tom2: [['tom2_1'], ['tom2_1']],
  tom3: [['tom3_1'], ['tom3_1']],
  tom4: [['tom4_1'], ['tom4_1']],
};
const DRUM_LEVEL: Record<DrumHit, number> = {
  kick: 0.75, snare: 0.62, ghost: 1.1, hat: 1.15, openhat: 0.6, ride: 0.75, crash: 0.6, tom1: 0.7, tom2: 0.7, tom3: 0.75, tom4: 0.75,
};
export const ALL_DRUMS = Object.keys(DRUM_FILES) as DrumHit[];

interface Sample { buffer: AudioBuffer; start: number }
const loading = new Map<string, Promise<boolean>>();
const ready = new Map<string, Sample>();

/** Donde empieza de verdad la nota: cada grabación (y cada navegador) deja un silencio distinto. */
function onset(buffer: AudioBuffer): number {
  const d = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i += 3) peak = Math.max(peak, Math.abs(d[i]));
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < peak * 0.06) i++;
  return Math.max(0, i / buffer.sampleRate - 0.003);
}

function fetchSample(path: string): Promise<boolean> {
  let job = loading.get(path);
  if (!job) {
    job = (async () => {
      try {
        const res = await fetch(`/sounds/${path}.mp3`);
        if (!res.ok) throw new Error(String(res.status));
        const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await res.arrayBuffer());
        ready.set(path, { buffer, start: onset(buffer) });
        return true;
      } catch {
        loading.delete(path); // sin conexión: se vuelve a intentar la próxima vez
        return false;
      }
    })();
    loading.set(path, job);
  }
  return job;
}

const nearest = (voice: Voice, midi: number) =>
  RECORDED[voice].reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));

/** Carga solo las grabaciones que hacen falta. Devuelve false si no se pudo cargar ninguna. */
export async function loadNotes(voice: Voice, midis: number[]): Promise<boolean> {
  const files = [...new Set(midis.map((m) => `${voice}/${nearest(voice, m)}`))];
  const ok = await Promise.all(files.map(fetchSample));
  return !files.length || ok.some(Boolean);
}

export async function loadDrums(hits: DrumHit[] = ALL_DRUMS): Promise<boolean> {
  const files = [...new Set(hits.flatMap((h) => DRUM_FILES[h].flat()))].map((f) => `drums/${f}`);
  const ok = await Promise.all(files.map(fetchSample));
  return !files.length || ok.some(Boolean);
}

export interface Ringing { stop: (at: number) => void }

/** Toca una nota. `vel` va de 0 a 1: suave no es solo más bajo, también más oscuro. */
export function playNote(
  ctx: BaseAudioContext, out: AudioNode, voice: Voice, midi: number, at: number, dur: number, vel = 0.7,
): Ringing | null {
  const base = nearest(voice, midi);
  const s = ready.get(`${voice}/${base}`);
  if (!s) return null;
  const v = Math.min(1, Math.max(0.05, vel));
  const src = ctx.createBufferSource();
  src.buffer = s.buffer;
  // Una persona nunca pulsa dos veces igual: unas centésimas de tono de diferencia.
  src.playbackRate.value = 2 ** ((midi - base + (Math.random() - 0.5) * 0.05) / 12);
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 1400 + v * v * 11000;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(v ** 1.3 * LEVEL[voice], at);
  src.connect(tone).connect(gain).connect(out);
  src.start(at, s.start);
  let ends = Infinity;
  const stop = (t: number, release = RELEASE[voice]) => {
    if (t >= ends) return;
    ends = t;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, release);
    src.stop(t + release * 7);
  };
  stop(at + dur);
  return { stop: (t) => stop(Math.max(t, at + 0.01), 0.018) };
}

const lastHit: Partial<Record<DrumHit, number>> = {};
const openHats = new WeakMap<BaseAudioContext, { gain: GainNode; at: number }>();

export function playDrum(ctx: BaseAudioContext, out: AudioNode, hit: DrumHit, at: number, vel = 0.7) {
  const v = Math.min(1, Math.max(0.05, vel));
  const files = DRUM_FILES[hit][v > 0.62 ? 1 : 0];
  // Alterna las grabaciones para que no suene a máquina.
  const n = (lastHit[hit] = ((lastHit[hit] ?? -1) + 1) % files.length);
  const s = ready.get(`drums/${files[n]}`);
  if (!s) return;
  const src = ctx.createBufferSource();
  src.buffer = s.buffer;
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.02;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(v * DRUM_LEVEL[hit], at);
  src.connect(gain).connect(out);
  src.start(at, s.start);
  if (hit === 'openhat') openHats.set(ctx, { gain, at });
  else if (hit === 'hat') {
    // Al cerrar el hi-hat se corta el abierto.
    const open = openHats.get(ctx);
    if (open && at > open.at) { open.gain.gain.setTargetAtTime(0, at, 0.02); openHats.delete(ctx); }
  }
}

export interface Strum { dir?: 'down' | 'up'; vel?: number; dur?: number; voice?: Voice }

/** Una guitarra con seis cuerdas: al volver a tocar una cuerda se calla lo que sonaba en ella. */
export class GuitarHand {
  private strings: (Ringing | null)[] = Array(6).fill(null);
  constructor(private ctx: BaseAudioContext, private out: AudioNode, private voice: Voice = 'guitar') {}

  pluck(string: number, midi: number, at: number, dur: number, vel: number) {
    this.strings[string]?.stop(at);
    this.strings[string] = playNote(this.ctx, this.out, this.voice, midi, at, dur, vel);
  }

  /** `notes` va de la cuerda grave a la aguda; null = no se toca. */
  strum(notes: (number | null)[], at: number, { dir = 'down', vel = 0.7, dur = 2.5 }: Strum = {}) {
    let played = notes.map((m, s) => ({ m, s })).filter((x): x is { m: number; s: number } => x.m !== null);
    // Hacia arriba la púa solo alcanza las cuerdas agudas.
    if (dir === 'up') played = played.slice(-4).reverse();
    const gap = (dir === 'up' ? 0.007 : 0.011) * (1.35 - vel * 0.6);
    let t = at;
    played.forEach(({ m, s }, i) => {
      this.pluck(s, m, t, dur, vel * (dir === 'up' ? 0.8 : 1) * (1 - i * 0.035) * (0.93 + Math.random() * 0.14));
      t += gap * (0.8 + Math.random() * 0.4);
    });
  }

  mute(at: number) { this.strings.forEach((s) => s?.stop(at)); }
}

// ------------------------------------------------------------------ mezcla

const rooms = new Map<number, AudioBuffer>();
/** Una sala pequeña, para que los instrumentos suenen en el mismo lugar. */
function room(ctx: BaseAudioContext): AudioBuffer {
  let b = rooms.get(ctx.sampleRate);
  if (!b) {
    const len = Math.round(ctx.sampleRate * 0.9);
    b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const t = i / ctx.sampleRate;
        const dark = 0.55 * Math.exp(-t * 3) + 0.08; // los agudos se apagan antes
        low += (Math.random() * 2 - 1 - low) * dark;
        d[i] = t < 0.008 ? 0 : low * Math.exp(-t / 0.17);
      }
    }
    rooms.set(ctx.sampleRate, b);
  }
  return b;
}

export interface Mix {
  guitar: GainNode; piano: GainNode; bass: GainNode; drums: GainNode;
  /** Cuánta sala se oye (0 a 1). */
  room: GainNode;
}

export function createMix(ctx: BaseAudioContext, level = 0.9): Mix {
  const master = ctx.createGain();
  master.gain.value = level;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.16;
  master.connect(limiter).connect(ctx.destination);

  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  const conv = ctx.createConvolver();
  conv.buffer = room(ctx);
  conv.connect(wet).connect(master);

  const bus = (send: number, eq: [BiquadFilterType, number, number][] = []) => {
    const g = ctx.createGain();
    let last: AudioNode = g;
    for (const [type, freq, amount] of eq) {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      if (type === 'lowpass' || type === 'highpass') f.Q.value = 0.6;
      else f.gain.value = amount;
      last.connect(f);
      last = f;
    }
    last.connect(master);
    if (send) { const s = ctx.createGain(); s.gain.value = send; last.connect(s).connect(conv); }
    return g;
  };
  return {
    guitar: bus(0.6, [['highpass', 75, 0], ['peaking', 220, -2], ['highshelf', 4500, 2]]),
    piano: bus(0.55),
    // Bajo eléctrico pasivo con el tono a medio cerrar: cuerpo en los graves, medios presentes y sin brillo.
    bass: bus(0, [['lowshelf', 95, 2.5], ['peaking', 320, -2], ['peaking', 750, 3.5], ['lowpass', 3000, 0]]),
    drums: bus(0.5, [['highshelf', 7000, -2]]),
    room: wet,
  };
}

export const newAudioContext = (): AudioContext => {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};
