// La banda que acompaña una progresión: guitarra o piano, bajo y batería.
import type { ChordValue } from '@/lib/chart/theory';
import { GuitarHand, loadDrums, loadNotes, playDrum, playNote, type DrumHit, type Mix, type Ringing } from './bank';
import { GROOVES, drift, hitAt, sway, type GrooveId } from './grooves';
import { bassFifth, bassRoot, guitarVoicing, pianoVoicing } from './voicings';

export type Lead = 'guitar' | 'piano';

/** Lo que tocará cada acorde, ya decidido, para cargar solo esas notas. */
export function arrange(chords: ChordValue[], lead: Lead) {
  let hand: number[] | undefined;
  return chords.map((c) => {
    const right = lead === 'piano' ? pianoVoicing(c, hand) : [];
    if (right.length) hand = right;
    const root = bassRoot(c);
    return { frets: lead === 'guitar' ? guitarVoicing(c) : [], right, left: root === null ? null : root + 12, root, fifth: root === null ? null : bassFifth(c) };
  });
}
export type Arrangement = ReturnType<typeof arrange>;

export async function loadBand(parts: Arrangement, lead: Lead): Promise<boolean> {
  const some = (xs: (number | null)[]) => xs.filter((x): x is number => x !== null);
  const [main] = await Promise.all([
    lead === 'guitar'
      ? loadNotes('guitar', some(parts.flatMap((p) => p.frets)))
      : loadNotes('piano', some(parts.flatMap((p) => [...p.right, p.left]))),
    loadNotes('bass', some(parts.flatMap((p) => [p.root, p.fifth])).flatMap((m) => [m - 1, m, m + 1])),
    loadDrums(),
  ]);
  return main;
}

export class Band {
  private guitar: GuitarHand;
  private bass: Ringing | null = null;
  constructor(private ctx: AudioContext, private mix: Mix, private parts: Arrangement, private lead: Lead) {
    this.guitar = new GuitarHand(ctx, mix.guitar);
  }

  /** Programa una semicorchea. `bar` es el compás dentro de la progresión y `lap` cuántas vueltas van. */
  step(id: GrooveId, bar: number, lap: number, step: number, at: number, len: number) {
    const g = GROOVES[id === 'off' ? 'pop' : id];
    const part = this.parts[bar];
    const next = this.parts[(bar + 1) % this.parts.length];
    const last = bar === this.parts.length - 1;

    if (id !== 'off') {
      // En la última vuelta de cada dos, el baterista cierra con un relleno.
      const fill = last && this.parts.length > 1 && lap % 2 === 1 ? g.fill : null;
      const kit = { ...g.drums, ...fill };
      (Object.keys(kit) as DrumHit[]).forEach((hit) => {
        const v = hitAt(kit[hit], step);
        if (v) playDrum(this.ctx, this.mix.drums, hit, Math.max(this.ctx.currentTime, at + drift(4)), sway(v));
      });
      if (bar === 0 && step === 0 && lap > 0 && lap % 2 === 0) playDrum(this.ctx, this.mix.drums, 'crash', at, 0.55);
    }

    if (this.lead === 'guitar') this.strumStep(g.strum, part.frets, step, at, len);
    else this.pianoStep(g.comp, part, step, at, len);

    const b = g.bass.find(([st]) => st === step);
    if (b && part.root !== null) {
      const [, degree, steps, vel] = b;
      let midi = degree === '5' ? part.fifth! : part.root;
      if (degree === 'n' && next.root !== null && next.root !== part.root) midi = next.root + (next.root > part.root ? -1 : 1);
      this.bass?.stop(at);
      this.bass = playNote(this.ctx, this.mix.bass, 'bass', midi, Math.max(this.ctx.currentTime, at + drift(4)), steps * len * 0.94, sway(vel, 0.07));
    }
  }

  private strumStep(strokes: { step: number; dir: 'down' | 'up'; vel: number; len: number }[], frets: (number | null)[], step: number, at: number, len: number) {
    if (strokes.length) {
      const k = strokes.find((x) => x.step === step);
      if (k) this.guitar.strum(frets, at + drift(6) + 0.004, { dir: k.dir, vel: sway(k.vel, 0.08), dur: k.len * len });
      return;
    }
    // Arpegio con los dedos: el pulgar lleva el bajo y suben las cuerdas agudas, que quedan sonando.
    if (step % 2) return;
    const low = frets.findIndex((f) => f !== null);
    if (low < 0) return;
    const string = [low, 3, 4, 5, 4, 3, 4, 3][step / 2];
    const midi = frets[string];
    if (midi !== null) this.guitar.pluck(string, midi, at + drift(7) + 0.005, (16 - step) * len + 0.3, sway(step === 0 ? 0.7 : step === 8 ? 0.58 : 0.48, 0.12));
  }

  private pianoStep(comp: [number, number, number][], part: Arrangement[number], step: number, at: number, len: number) {
    const key = (midi: number, t: number, dur: number, vel: number) => playNote(this.ctx, this.mix.piano, 'piano', midi, t, dur, vel);
    const t = at + 0.006 + drift(5);
    if (step === 0 && part.left !== null) key(part.left, t, 15 * len, sway(0.56));
    if (!part.right.length) return;
    if (comp.length) {
      const c = comp.find(([st]) => st === step);
      // Los dedos no caen todos en el mismo instante y la nota de arriba canta un poco más.
      if (c) part.right.forEach((m, i) => key(m, t + Math.random() * 0.012, c[1] * len * 0.96, sway(c[2] * (i === part.right.length - 1 ? 1.12 : 0.92), 0.07)));
      return;
    }
    if (step % 2) return;
    const up = part.right;
    const order = [0, 1, 2, Math.min(3, up.length - 1), 2, 1, 2, 1];
    key(up[Math.min(order[step / 2], up.length - 1)], t, (16 - step) * len, sway(step === 0 ? 0.55 : 0.42, 0.12));
  }

  /** Acorde final que se queda sonando. */
  finish(at: number) {
    const p = this.parts[0];
    if (this.lead === 'guitar') this.guitar.strum(p.frets, at, { vel: 0.62, dur: 3 });
    else [p.left, ...p.right].forEach((m, i) => m !== null && playNote(this.ctx, this.mix.piano, 'piano', m, at + i * 0.012, 3, 0.5));
    this.bass?.stop(at);
    if (p.root !== null) playNote(this.ctx, this.mix.bass, 'bass', p.root, at, 2.6, 0.7);
  }
}
