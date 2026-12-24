import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { midiToFreq } from '@/lib/score/model';
import { beatAtTime, type ChartDoc } from './model';
import { chordTones, mod12, transposeChord } from './theory';

/** Reproduce la canción original o, si no hay audio, los acordes con un piano sencillo. */
export function useChartPlayer(doc: ChartDoc | null, audio: Blob | null) {
  const url = useMemo(() => (audio ? URL.createObjectURL(audio) : null), [audio]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const elRef = useRef<HTMLAudioElement | null>(null);
  const synth = useRef<{ ctx: AudioContext; at: number; from: number; next: number; out: GainNode } | null>(null);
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
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
    const d = docRef.current;
    const first = d ? d.beats.findIndex((b) => b >= from - 0.02) : 0;
    synth.current = { ctx, out, at: ctx.currentTime + 0.08, from, next: Math.max(0, first) };
  }, []);

  /** Agenda por adelantado los pulsos del próximo medio segundo. */
  const schedule = useCallback((now: number) => {
    const s = synth.current;
    const d = docRef.current;
    if (!s || !d) return;
    while (s.next < d.beats.length && d.beats[s.next] < now + 0.5 * rate) {
      const i = s.next++;
      const at = Math.max(s.ctx.currentTime, s.at + (d.beats[i] - s.from) / rate);
      const step = ((d.beats[i + 1] ?? d.beats[i] + 60 / d.tempo) - d.beats[i]) / rate;
      const strong = (((i - d.downbeat) % d.meter) + d.meter) % d.meter === 0;
      const c = [...d.chords].reverse().find((x) => x.beat <= i);
      const tone = (midi: number, len: number, level: number, type: OscillatorType) => {
        const o = s.ctx.createOscillator();
        const g = s.ctx.createGain();
        o.type = type;
        o.frequency.value = midiToFreq(midi);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(level, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        o.connect(g).connect(s.out);
        o.start(at);
        o.stop(at + len + 0.02);
      };
      tone(strong ? 96 : 88, 0.04, 0.05, 'square');
      if (c && c.root !== null) {
        const v = transposeChord(c, d.transpose);
        chordTones(v).forEach((pc) => tone(55 + mod12(pc - 55), step * 1.05, strong ? 0.14 : 0.09, 'triangle'));
        if (strong || c.beat === i) tone(36 + mod12((v.bass ?? v.root!) - 36), step * 1.8, 0.3, 'triangle');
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
