import { useEffect, useRef, useState } from 'react';
import { GuitarHand, createMix, loadNotes, newAudioContext } from '@/lib/sound/bank';

/** Trastes por cuerda, de la 6.ª (grave) a la 1.ª. null = no se toca. */
interface Chord { name: string; frets: (number | null)[]; fingers: (number | null)[] }
const CHORDS: Chord[] = [
  { name: 'Mi menor', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  { name: 'Do', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  { name: 'Sol', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  { name: 'Re', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  { name: 'La menor', frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
];
const OPEN = [40, 45, 50, 55, 59, 64];
const ALL_NOTES = CHORDS.flatMap((c) => c.frets.flatMap((f, s) => (f === null ? [] : [OPEN[s] + f])));
const STRING_NAMES = ['Mi grave', 'La', 'Re', 'Sol', 'Si', 'Mi aguda'];
const FRETS = 4;
const NUT = 14;
const fretX = (f: number) => NUT + (f * (100 - NUT)) / FRETS;

export function ChordPlayer() {
  const [chord, setChord] = useState(0);
  const [hits, setHits] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const audio = useRef<{ ctx: AudioContext; hand: GuitarHand } | null>(null);
  const section = useRef<HTMLElement>(null);
  const last = useRef(-1);
  const current = CHORDS[chord];

  useEffect(() => () => { void audio.current?.ctx.close(); }, []);
  // Las grabaciones se piden al acercarse a la sección, para que el primer toque ya suene.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); void loadNotes('guitar', ALL_NOTES); } }, { rootMargin: '600px' });
    if (section.current) seen.observe(section.current);
    return () => seen.disconnect();
  }, []);

  const unlock = () => {
    if (!audio.current) {
      const ctx = newAudioContext();
      audio.current = { ctx, hand: new GuitarHand(ctx, createMix(ctx).guitar) };
    }
    if (audio.current.ctx.state === 'suspended') void audio.current.ctx.resume();
    return loadNotes('guitar', ALL_NOTES);
  };
  const shake = (s: number, wait = 0) => window.setTimeout(() => setHits((h) => h.map((n, i) => (i === s ? n + 1 : n))), wait);
  const hit = (s: number, c = current) => {
    const fret = c.frets[s];
    const a = audio.current;
    if (fret === null || !a) return;
    a.hand.pluck(s, OPEN[s] + fret, a.ctx.currentTime, 4, 0.72);
    shake(s);
  };
  const strum = async (c = current) => {
    await unlock();
    const a = audio.current;
    if (!a) return;
    a.hand.mute(a.ctx.currentTime);
    a.hand.strum(c.frets.map((f, s) => (f === null ? null : OPEN[s] + f)), a.ctx.currentTime + 0.03, { vel: 0.72, dur: 4 });
    c.frets.forEach((f, s) => { if (f !== null) shake(s, 30 + s * 11); });
  };
  // Al pasar el dedo o el ratón de una cuerda a otra.
  const slide = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!audio.current || (e.pointerType !== 'mouse' && e.buttons === 0)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const s = Math.floor(((e.clientY - box.top) / box.height) * 6);
    if (s === last.current || s < 0 || s > 5) return;
    last.current = s;
    hit(s);
  };

  return (
    <section ref={section} id="acorde" className="play on-green" aria-labelledby="acorde-t">
      <div className="wrap">
        <div className="top">
          <h2 id="acorde-t" data-in>Toca tu primer acorde</h2>
          <p data-in style={{ '--i': 1 } as React.CSSProperties}>Elige uno y pasa por las cuerdas. Los puntos te dicen qué dedo va en cada traste.</p>
        </div>
        <div className="chords" data-in style={{ '--i': 2 } as React.CSSProperties}>
          {CHORDS.map((c, i) => (
            <button key={c.name} type="button" aria-pressed={i === chord} onClick={() => { setChord(i); void strum(c); }}>{c.name}</button>
          ))}
          <button type="button" className="strum" onClick={() => void strum()}>Rasguear</button>
        </div>
      </div>
      <div
        className="neck" role="group" aria-label={`Cuerdas de guitarra, acorde de ${current.name}`}
        onPointerDown={() => { void unlock(); last.current = -1; }} onPointerMove={slide} onPointerLeave={() => { last.current = -1; }}
      >
        <div className="fret nut" style={{ left: `${NUT}%` }} />
        {[1, 2, 3].map((f) => <div key={f} className="fret" style={{ left: `${fretX(f)}%` }} />)}
        {STRING_NAMES.map((n, s) => (
          <button
            key={`${n}-${hits[s]}`} type="button" tabIndex={-1}
            className={`string${hits[s] ? ' hit' : ''}${current.frets[s] === null ? ' mute' : ''}`}
            style={{ top: `${s * 16.666}%` }} aria-label={`Cuerda ${n}`} onClick={() => { void unlock().then(() => hit(s)); }}
          >
            <i style={{ height: `${6 - s * 0.8}px` }} /><span>{current.frets[s] === null ? 'No' : n.split(' ')[0]}</span>
          </button>
        ))}
        {current.frets.map((f, s) => (
          <div key={s} className="dot" aria-hidden="true" style={{ top: `${(s + 0.5) * 16.666}%`, left: `${f ? (fretX(f - 1) + fretX(f)) / 2 : NUT}%`, opacity: f ? 1 : 0 }}>{current.fingers[s]}</div>
        ))}
      </div>
    </section>
  );
}
