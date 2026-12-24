import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GuitarHand, createMix, loadDrums, loadNotes, newAudioContext, playDrum, playNote, type Mix } from '@/lib/sound/bank';
import { drift, sway } from '@/lib/sound/grooves';
import { bassFifth, bassRoot, guitarVoicing } from '@/lib/sound/voicings';
import { beatAtTime, type ChartDoc } from './model';
import { transposeChord } from './theory';

/** Reproduce la canción original o, si no hay audio, los acordes con guitarra, bajo y batería. `lead` se oye por encima. */
export function useChartPlayer(doc: ChartDoc | null, audio: Blob | null, lead: 'guitar' | 'bass' = 'guitar') {
  const url = useMemo(() => (audio ? URL.createObjectURL(audio) : null), [audio]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const elRef = useRef<HTMLAudioElement | null>(null);
  const synth = useRef<{ ctx: AudioContext; at: number; from: number; next: number; mix: Mix; hand: GuitarHand } | null>(null);
  const posRef = useRef(0);
  const docRef = useRef(doc);
  docRef.current = doc;
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(1);
  const [source, setSource] = useState<'audio' | 'chords'>('chords');
  useEffect(() => setSource(url ? 'audio' : 'chords'), [url]);

  const stop = useCallback(() => {
    elRef.current?.pause();
    void synth.current?.ctx.close();
    synth.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => {
    stop();
    if (!url) { elRef.current = null; return; }
    const el = new Audio(url);
    el.onended = () => setPlaying(false);
    elRef.current = el;
    return () => { el.pause(); el.src = ''; };
  }, [url, stop]);

  useEffect(() => () => stop(), [stop]);
  useEffect(() => { if (elRef.current) elRef.current.playbackRate = rate; }, [rate, url]);

  const startSynth = useCallback((from: number) => {
    const ctx = newAudioContext();
    const mix = createMix(ctx);
    mix.guitar.gain.value = lead === 'bass' ? 0.45 : 0.95;
    mix.bass.gain.value = lead === 'bass' ? 1.25 : 0.8;
    mix.drums.gain.value = 0.55;
    const d = docRef.current;
    const first = d ? d.beats.findIndex((b) => b >= from - 0.02) : 0;
    // `at` infinito = todavía cargando: el tiempo no corre hasta que hay sonido.
    const s = { ctx, mix, hand: new GuitarHand(ctx, mix.guitar), at: Infinity, from, next: Math.max(0, first) };
    synth.current = s;
    const chords = (d?.chords ?? []).filter((c) => c.root !== null).map((c) => transposeChord(c, d!.transpose));
    void Promise.all([
      loadNotes('guitar', chords.flatMap(guitarVoicing).filter((m): m is number => m !== null)),
      loadNotes('bass', chords.flatMap((c) => [bassRoot(c)!, bassFifth(c)])),
      loadDrums(['kick', 'snare', 'hat']),
    ]).then(() => { if (synth.current === s) s.at = ctx.currentTime + 0.1; });
  }, [lead]);

  /** Agenda por adelantado los pulsos del próximo medio segundo. */
  const schedule = useCallback((now: number) => {
    const s = synth.current;
    const d = docRef.current;
    if (!s || !d || s.at === Infinity) return;
    while (s.next < d.beats.length && d.beats[s.next] < now + 0.5 * rate) {
      const i = s.next++;
      const at = Math.max(s.ctx.currentTime, s.at + (d.beats[i] - s.from) / rate);
      const step = ((d.beats[i + 1] ?? d.beats[i] + 60 / d.tempo) - d.beats[i]) / rate;
      const pos = (((i - d.downbeat) % d.meter) + d.meter) % d.meter;
      const half = d.meter === 6 ? 3 : d.meter === 3 ? -1 : 2;
      const c = [...d.chords].reverse().find((x) => x.beat <= i);
      const strong = pos === 0 || c?.beat === i;

      const drum = (hit: 'kick' | 'snare' | 'hat', t: number, v: number) => playDrum(s.ctx, s.mix.drums, hit, t, sway(v));
      drum('hat', at, pos === 0 ? 0.7 : 0.5);
      if (d.meter !== 6) drum('hat', at + step / 2, 0.36);
      if (pos === 0 || pos === half) drum(d.meter === 6 && pos === 3 ? 'snare' : 'kick', at, pos === 0 ? 0.8 : 0.6);
      if (d.meter === 4 && pos % 2 === 1) drum('snare', at, 0.6);

      if (c && c.root !== null) {
        const v = transposeChord(c, d.transpose);
        const frets = guitarVoicing(v);
        s.hand.strum(frets, at + 0.004, { vel: sway(strong ? 0.72 : 0.5), dur: step * 1.3 });
        if (!strong && d.meter !== 6) s.hand.strum(frets, at + step / 2 + Math.abs(drift(5)), { dir: 'up', vel: sway(0.42), dur: step * 0.8 });
        const len = strong ? (d.meter === 4 ? 1.45 : 1.9) : 0.9;
        if (strong) playNote(s.ctx, s.mix.bass, 'bass', bassRoot(v)!, at, step * len, 0.78);
        else if (pos === half) playNote(s.ctx, s.mix.bass, 'bass', bassFifth(v), at, step * 0.95, 0.62);
        if (d.meter === 4 && pos === 1) playNote(s.ctx, s.mix.bass, 'bass', bassRoot(v)!, at + step / 2, step * 0.45, 0.55);
      }
    }
  }, [rate]);

  const play = useCallback(async () => {
    const d = docRef.current;
    if (!d) return;
    const from = posRef.current >= d.duration - 0.1 ? 0 : posRef.current;
    if (source === 'audio' && elRef.current) {
      elRef.current.currentTime = from;
      elRef.current.playbackRate = rate;
      try { await elRef.current.play(); } catch { return; }
    } else startSynth(from);
    setPlaying(true);
  }, [rate, source, startSynth]);

  const seek = useCallback((t: number) => {
    const d = docRef.current;
    const to = Math.max(0, Math.min(d?.duration ?? 0, t));
    posRef.current = to;
    setTime(to);
    if (elRef.current) elRef.current.currentTime = to;
    if (synth.current) { void synth.current.ctx.close(); startSynth(to); }
  }, [startSynth]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const s = synth.current;
      const t = s ? s.from + Math.max(0, s.ctx.currentTime - s.at) * rate : elRef.current?.currentTime ?? 0;
      if (s) schedule(t);
      posRef.current = t;
      setTime(t);
      if (docRef.current && t >= docRef.current.duration) { stop(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, schedule, stop]);

  const changeRate = useCallback((r: number) => { stop(); setRate(r); }, [stop]);
  const changeSource = useCallback((s: 'audio' | 'chords') => { stop(); setSource(s); }, [stop]);

  return {
    playing, time, rate, source, hasAudio: !!url,
    beat: doc && (playing || time > 0) ? Math.floor(beatAtTime(doc, time)) : null,
    toggle: () => (playing ? stop() : void play()),
    stop, seek, setRate: changeRate, setSource: changeSource,
  };
}
