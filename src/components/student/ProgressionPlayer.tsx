import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Play, SkipForward, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { parseChord } from '@/lib/chart/theory';
import { createMix, newAudioContext, playDrum, type Mix } from '@/lib/sound/bank';
import { Band, arrange, loadBand, type Lead } from '@/lib/sound/band';
import { GROOVES, GROOVE_LABELS, grooveForGenre, type GrooveId } from '@/lib/sound/grooves';
import { startLoop } from '@/lib/sound/loop';

type Channel = 'lead' | 'bass' | 'drums' | 'room';
const START: Record<Channel, number> = { lead: 80, bass: 70, drums: 55, room: 35 };

const setLevels = (mix: Mix, lead: Lead, v: Record<Channel, number>) => {
  const t = 0.02;
  const now = mix.bass.context.currentTime;
  mix[lead].gain.setTargetAtTime(v.lead / 80, now, t);
  mix.bass.gain.setTargetAtTime(v.bass / 80, now, t);
  mix.drums.gain.setTargetAtTime(v.drums / 80, now, t);
  mix.room.gain.setTargetAtTime(v.room / 100, now, t);
};

/** Toca una progresión con guitarra o piano, bajo y batería grabados. Cada acorde dura un compás. */
export const ProgressionPlayer = ({ chords, instrument, genre }: { chords: string[]; instrument: Lead; genre?: string }) => {
  const { toast } = useToast();
  const [groove, setGroove] = useState<GrooveId>(() => grooveForGenre(genre));
  const [bpm, setBpm] = useState(() => GROOVES[grooveForGenre(genre) as 'pop'].bpm);
  const [levels, setLevelsState] = useState(START);
  const [state, setState] = useState<'idle' | 'loading' | 'loop' | 'once'>('idle');
  const [current, setCurrent] = useState(-1);

  const session = useRef<{ ctx: AudioContext; mix: Mix; stopLoop?: () => void; timers: number[] } | null>(null);
  const live = useRef({ groove, bpm, levels });
  live.current = { groove, bpm, levels };
  const parts = useMemo(() => arrange(chords.map((c) => parseChord(c) ?? { root: null, quality: '' }), instrument), [chords, instrument]);

  const stop = useCallback(() => {
    const s = session.current;
    session.current = null;
    if (s) { s.stopLoop?.(); s.timers.forEach(clearTimeout); void s.ctx.close(); }
    setState('idle');
    setCurrent(-1);
  }, []);
  useEffect(() => stop, [stop, parts]);
  useEffect(() => { if (session.current) setLevels(session.current.mix, instrument, levels); }, [levels, instrument]);
  // Al cambiar de progresión se propone el ritmo de su género.
  useEffect(() => {
    const g = grooveForGenre(genre);
    setGroove(g);
    setBpm(GROOVES[g as 'pop'].bpm);
  }, [genre]);

  const play = async (once: boolean) => {
    if (session.current) { stop(); return; }
    const ctx = newAudioContext(); // dentro del toque: el iPhone solo deja sonar así
    const s = { ctx, mix: createMix(ctx), timers: [] as number[], stopLoop: undefined as (() => void) | undefined };
    session.current = s;
    setState('loading');
    const ok = await loadBand(parts, instrument);
    if (session.current !== s) return;
    if (!ok) {
      stop();
      toast({ title: 'No se pudo cargar el sonido', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' });
      return;
    }
    setLevels(s.mix, instrument, live.current.levels);
    setState(once ? 'once' : 'loop');
    const band = new Band(ctx, s.mix, parts, instrument);
    const later = (at: number, fn: () => void) => s.timers.push(window.setTimeout(fn, Math.max(0, (at - ctx.currentTime) * 1000)));
    const COUNT = 4; // cuatro golpes de entrada
    const total = parts.length * 16;
    s.stopLoop = startLoop(ctx, (n) => {
      const sixteenth = 60 / live.current.bpm / 4;
      if (n < COUNT) return sixteenth * 4;
      const swing = GROOVES[live.current.groove === 'off' ? 'pop' : live.current.groove].swing;
      // El swing alarga la primera corchea de cada tiempo y acorta la segunda.
      return sixteenth * 2 * ((n - COUNT) % 4 < 2 ? swing : 1 - swing);
    }, (n, at) => {
      if (n < COUNT) { playDrum(ctx, s.mix.drums, 'hat', at, n === 0 ? 0.75 : 0.6); return; }
      const i = n - COUNT;
      const lap = Math.floor(i / total);
      if (once && lap > 0) {
        band.finish(at);
        later(at, () => setCurrent(0));
        later(at + 3, stop);
        return false;
      }
      const step = i % 16;
      const bar = Math.floor((i % total) / 16);
      band.step(live.current.groove, bar, lap, step, at, 60 / live.current.bpm / 4);
      if (step === 0) later(at, () => setCurrent(bar));
    });
  };

  const channel = (key: Channel, label: string) => (
    <label key={key} className="flex items-center gap-3 text-sm">
      <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
      <Slider value={[levels[key]]} onValueChange={([v]) => setLevelsState((l) => ({ ...l, [key]: v }))} min={0} max={100} step={5} aria-label={`Volumen: ${label}`} className="flex-1" />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {chords.map((chord, i) => (
          <div
            key={i} aria-current={current === i || undefined}
            className={`min-w-[64px] rounded-xl px-4 py-3 text-center text-xl font-bold transition-colors duration-150 ${current === i ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'}`}
          >
            {chord}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={() => play(false)} variant={state === 'idle' ? 'default' : 'destructive'} className="gap-2">
          {state === 'idle' ? <Play className="w-4 h-4" /> : state === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
          {state === 'idle' ? 'Tocar' : state === 'loading' ? 'Cargando' : 'Detener'}
        </Button>
        <Button variant="outline" onClick={() => play(true)} className="gap-2" disabled={state !== 'idle'}>
          <SkipForward className="w-4 h-4" /> Una vez
        </Button>
        <label className="flex min-w-[200px] flex-1 items-center gap-3 text-sm sm:max-w-xs">
          <span className="w-16 shrink-0 tabular-nums text-muted-foreground">{bpm} BPM</span>
          <Slider value={[bpm]} onValueChange={([v]) => setBpm(v)} min={50} max={160} step={1} aria-label="Tempo" className="flex-1" />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Ritmo">
        {GROOVE_LABELS.map(([id, label]) => (
          <Button key={id} size="sm" variant={groove === id ? 'default' : 'outline'} aria-pressed={groove === id} onClick={() => setGroove(id)}>{label}</Button>
        ))}
      </div>

      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {channel('lead', instrument === 'guitar' ? 'Guitarra' : 'Piano')}
        {channel('bass', 'Bajo')}
        {channel('drums', 'Batería')}
        {channel('room', 'Ambiente')}
      </div>
    </div>
  );
};
