import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { HumanAnswer } from '@/lib/human-forms';
import { createMix, loadNotes, newAudioContext, playNote, type Mix } from '@/lib/sound/bank';
import { cn } from '@/lib/utils';

const KEYS: [string, number][] = [['Do', 60], ['Re', 62], ['Mi', 64], ['Fa', 65], ['Sol', 67], ['La', 69], ['Si', 71]];

/** Prueba de humano: tocar tres teclas de piano en orden. Cambia `round` para pedir otra. */
export const HumanCheck = ({ round, light = false, onChange }: { round: number; /** Para páginas de fondo claro. */ light?: boolean; onChange: (answer: HumanAnswer | null) => void }) => {
  const [ask, setAsk] = useState<{ id: string; keys: string[]; since: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [played, setPlayed] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const trap = useRef<HTMLInputElement>(null);
  const audio = useRef<{ ctx: AudioContext; mix: Mix } | null>(null);
  const change = useRef(onChange);
  change.current = onChange;

  const load = useCallback(async () => {
    setAsk(null); setPlayed([]); setWrong(false); setFailed(false);
    change.current(null);
    const { data, error } = await supabase.rpc('new_human_check');
    if (error || !data) setFailed(true);
    else setAsk({ ...(data as unknown as { id: string; keys: string[] }), since: performance.now() });
  }, []);
  useEffect(() => { void load(); }, [load, round]);
  useEffect(() => () => { void audio.current?.ctx.close(); }, []);

  const done = !!ask && played.length === ask.keys.length;
  const press = (key: string, midi: number) => {
    if (!audio.current) { const ctx = newAudioContext(); audio.current = { ctx, mix: createMix(ctx) }; }
    const { ctx, mix } = audio.current;
    void loadNotes('piano', [midi]).then(() => { if (ctx.state !== 'closed') playNote(ctx, mix.piano, 'piano', midi, ctx.currentTime, 1.2, 0.65); });
    if (!ask || done) return;
    if (key !== ask.keys[played.length]) { setWrong(true); setPlayed([]); return; }
    const next = [...played, key];
    setWrong(false);
    setPlayed(next);
    if (next.length === ask.keys.length) onChange({ id: ask.id, keys: next, trap: trap.current?.value ?? '', since: ask.since });
  };

  const strong = light ? 'text-foreground' : 'text-white';
  const soft = light ? 'text-muted-foreground' : 'text-white/80';
  const good = light ? 'text-emerald-700 dark:text-emerald-300' : 'text-emerald-300';

  return (
    <fieldset className={cn('min-w-0 rounded-xl border p-4 text-left', light ? 'border-border bg-muted/40' : 'border-white/15 bg-white/5')}>
      <legend className={cn('px-1 text-sm font-semibold', strong)}>¿Eres una persona?</legend>
      {failed ? (
        <p className={soft}>No se pudo cargar la prueba. <button type="button" onClick={() => void load()} className={cn('min-h-11 font-semibold underline', strong)}>Reintentar</button></p>
      ) : (
        <>
          <p className={cn('min-h-6', soft)} aria-live="polite">
            {!ask ? 'Preparando las teclas…' : done ? <span className={cn('inline-flex items-center gap-2 font-semibold', good)}><Check className="h-5 w-5" /> Listo, ya puedes enviar.</span> : (
              <>{wrong ? 'Esa no era. Empieza otra vez: ' : 'Toca estas teclas en orden: '}
                {ask.keys.map((k, i) => <span key={k}>{i > 0 && ', '}<strong className={i < played.length ? good : strong}>{k}</strong></span>)}</>
            )}
          </p>
          <div className="mt-3 flex gap-1" role="group" aria-label="Teclas de piano">
            {KEYS.map(([k, midi]) => (
              <button
                key={k} type="button" onClick={() => press(k, midi)} disabled={!ask}
                className={cn('flex h-24 min-w-0 flex-1 touch-manipulation select-none items-end justify-center rounded-b-lg border border-slate-300 bg-white pb-2 text-sm font-bold text-slate-900 transition-[transform,background-color] duration-100 active:translate-y-0.5 active:bg-indigo-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400 disabled:opacity-60', played.includes(k) && 'bg-emerald-200')}
              >
                {k}
              </button>
            ))}
          </div>
        </>
      )}
      {/* Las personas no ven este campo; los programas que rellenan todo, sí. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <input ref={trap} name="fax_extension" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
    </fieldset>
  );
};
