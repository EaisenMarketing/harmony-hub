import { useCallback, useEffect, useRef, useState } from 'react';
import { FileDown, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { exportPdf } from '@/lib/score/export';
import { SCORE_INSTRUMENTS, type ScoreDoc } from '@/lib/score/model';
import { playScore, type PlayHandle } from '@/lib/score/playback';
import { ScoreCanvas, type NoteRef } from './ScoreCanvas';

const SPEEDS = [50, 75, 100];

/** Partitura de solo lectura: escuchar (también más lento) y guardar en PDF. */
export const ScoreViewer = ({ doc, perRow = 3 }: { doc: ScoreDoc; perRow?: number }) => {
  const { toast } = useToast();
  const mobile = useIsMobile();
  const handle = useRef<PlayHandle | null>(null);
  const svg = useRef<SVGSVGElement | null>(null);
  const [on, setOn] = useState(false);
  const [speed, setSpeed] = useState(100);
  const [note, setNote] = useState<NoteRef | null>(null);

  const stop = useCallback(() => {
    handle.current?.stop();
    handle.current = null;
    setOn(false);
    setNote(null);
  }, []);
  useEffect(() => () => handle.current?.stop(), []);

  const play = () => {
    stop();
    setOn(true);
    handle.current = playScore({ ...doc, tempo: (doc.tempo * speed) / 100 }, {
      metronome: true,
      onEvent: (e) => setNote(e ? { measure: e.measure, index: e.index } : null),
      onEnd: stop,
    });
  };

  const pdf = async () => {
    try {
      if (!svg.current) throw new Error('sin partitura');
      await exportPdf(svg.current, doc);
    } catch {
      toast({ title: 'No se pudo crear el PDF', description: 'Intenta de nuevo.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {SCORE_INSTRUMENTS[doc.instrument].label}, tono {doc.key_signature}, {doc.time_signature}, {doc.tempo} BPM
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={on ? stop : play} className="gap-2">
          {on ? <><Square className="w-4 h-4" /> Parar</> : <><Play className="w-4 h-4" /> Escuchar</>}
        </Button>
        <div className="flex rounded-md border border-input" role="group" aria-label="Velocidad">
          {SPEEDS.map((s) => (
            <Button key={s} variant={speed === s ? 'secondary' : 'ghost'} aria-pressed={speed === s} onClick={() => { stop(); setSpeed(s); }}>{s}%</Button>
          ))}
        </div>
        <Button variant="outline" onClick={pdf} className="gap-2"><FileDown className="w-4 h-4" /> PDF</Button>
      </div>
      <ScoreCanvas doc={doc} playing={note} measuresPerRow={mobile ? 1 : perRow} svgRef={(s) => { svg.current = s; }} />
    </div>
  );
};
