import { useEffect, useRef, useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mod12, parseChord } from '@/lib/chart/theory';
import { createMix, loadNotes, newAudioContext, playNote } from '@/lib/sound/bank';

/** Toca la escala de subida y bajada con el instrumento elegido. */
export const ScaleListen = ({ notes, root, instrument }: { notes: string[]; root?: string; instrument: 'guitar' | 'piano' }) => {
  const [state, setState] = useState<'idle' | 'loading' | 'on'>('idle');
  const run = useRef<{ ctx: AudioContext; timer?: number } | null>(null);
  const stop = () => {
    const r = run.current;
    run.current = null;
    if (r) { clearTimeout(r.timer); void r.ctx.close(); }
    setState('idle');
  };
  useEffect(() => () => { const r = run.current; run.current = null; if (r) { clearTimeout(r.timer); void r.ctx.close(); } }, [instrument, notes]);

  const play = async () => {
    if (run.current) { stop(); return; }
    const r: { ctx: AudioContext; timer?: number } = { ctx: newAudioContext() };
    run.current = r;
    setState('loading');
    const pcs = notes.map((n) => parseChord(n)?.root ?? 0);
    const first = root ? parseChord(root)?.root ?? pcs[0] : pcs[0];
    const base = (instrument === 'guitar' ? 45 : 57) + mod12(first - 9);
    const up = [...new Set(pcs.map((pc) => base + mod12(pc - first)))].sort((a, b) => a - b);
    const line = [...up, base + 12, ...[...up].reverse()];
    await loadNotes(instrument, line);
    if (run.current !== r) return;
    setState('on');
    const mix = createMix(r.ctx);
    const step = 0.36;
    const start = r.ctx.currentTime + 0.08;
    line.forEach((m, i) => {
      const last = i === line.length - 1;
      playNote(r.ctx, mix[instrument], instrument, m, start + i * step + (Math.random() - 0.5) * 0.008, last ? 2 : step * 1.05, (i % 4 === 0 ? 0.72 : 0.58) + Math.random() * 0.06);
    });
    r.timer = window.setTimeout(stop, (line.length * step + 2) * 1000);
  };

  return (
    <Button size="sm" variant="outline" className="gap-2" onClick={(e) => { e.stopPropagation(); void play(); }}>
      {state === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : state === 'on' ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      {state === 'on' ? 'Detener' : 'Escuchar'}
    </Button>
  );
};
