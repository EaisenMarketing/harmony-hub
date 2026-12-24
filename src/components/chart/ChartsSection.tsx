import { useRef, useState } from 'react';
import { FileAudio, Hash, ListMusic, Loader2, MicVocal, Trash2, Upload } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useDeleteChart, useMyCharts, type SavedChart } from '@/hooks/useCharts';
import { useUserInstrument } from '@/hooks/useUserInstrument';
import { soundingKey, type ChartDoc, type ChartVersion } from '@/lib/chart/model';
import { keyName } from '@/lib/chart/theory';
import { cn } from '@/lib/utils';
import { SendHomework } from '@/components/studio/SendHomework';
import { ChartWorkspace } from './ChartWorkspace';

const VERSIONS: { id: ChartVersion; name: string; text: string; icon: typeof ListMusic }[] = [
  { id: 'chart', name: 'Chart', text: 'Acordes y secciones', icon: ListMusic },
  { id: 'nashville', name: 'Nashville', text: 'Acordes en números, para cualquier tono', icon: Hash },
  { id: 'vocal', name: 'Vocal', text: 'Acordes, secciones y letra', icon: MicVocal },
];

const titleFrom = (file: string) => {
  const base = file.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  const [a, ...rest] = base.split(/\s+-\s+/);
  return rest.length ? { artist: a, title: rest.join(' - ') } : { artist: '', title: base };
};

type Open = { key: string; doc: ChartDoc; saved?: SavedChart; audio?: File; version: ChartVersion; lyrics?: string };

export const ChartsSection = () => {
  const { toast } = useToast();
  const { data: charts, isLoading, isError, refetch } = useMyCharts();
  const { data: ins } = useUserInstrument();
  const del = useDeleteChart();
  const [version, setVersion] = useState<ChartVersion>('chart');
  const [lang, setLang] = useState('spanish');
  const [open, setOpen] = useState<Open | null>(null);
  const [progress, setProgress] = useState<{ name: string; p: number } | null>(null);
  const [over, setOver] = useState(false);
  const [toDelete, setToDelete] = useState<SavedChart | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  const analyze = async (file?: File) => {
    if (!file || progress) return;
    const ctl = new AbortController();
    abort.current = ctl;
    setProgress({ name: file.name, p: 0 });
    try {
      const { decodeAudio, listenToSong, MAX_AUDIO_BYTES, MAX_AUDIO_SECONDS } = await import('@/lib/chart/listen');
      if (file.size > MAX_AUDIO_BYTES) throw new Error('El archivo pesa más de 80 MB. Prueba con un MP3.');
      const buffer = await decodeAudio(file);
      if (buffer.duration > MAX_AUDIO_SECONDS) throw new Error('La canción dura más de 12 minutos. Sube un fragmento más corto.');
      if (buffer.duration < 5) throw new Error('El audio es demasiado corto: necesitamos al menos 5 segundos.');
      const a = await listenToSong(buffer, (p) => setProgress({ name: file.name, p }), ctl.signal);
      if (!a.chords.some((c) => c.root !== null)) throw new Error('No escuchamos acordes en este audio.');
      setOpen({
        key: crypto.randomUUID(), audio: file, version, lyrics: version === 'vocal' ? lang : undefined,
        doc: { v: 1, ...titleFrom(file.name), transpose: 0, words: [], ...a },
      });
      window.scrollTo({ top: 0 });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        console.error(e);
        toast({ title: 'No se pudo crear el chart', description: (e as Error).message, variant: 'destructive' });
      }
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  if (open) {
    return (
      <ChartWorkspace
        key={open.key} initial={open.doc} saved={open.saved} audio={open.audio} version={open.version} autoLyrics={open.lyrics}
        defaultClef={ins?.instrument === 'bass' ? 'bass' : 'treble'} onBack={() => setOpen(null)}
      />
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Charts con IA</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl">
          Sube una canción y recibe su chart: acordes, compases, secciones y tono, listo para tocar, corregir y transportar.
        </p>
      </header>

      <section className="space-y-4" aria-label="Crear chart">
        <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Tipo de chart">
          {VERSIONS.map((v) => (
            <button
              key={v.id} role="radio" aria-checked={version === v.id} onClick={() => setVersion(v.id)} disabled={!!progress}
              className={cn(
                'flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                version === v.id ? 'border-primary bg-primary/10' : 'border-border bg-card hover:bg-muted',
              )}
            >
              <v.icon className={cn('w-5 h-5 mt-0.5 shrink-0', version === v.id ? 'text-primary' : 'text-muted-foreground')} />
              <span>
                <span className="block font-semibold text-foreground">{v.name}</span>
                <span className="block text-sm text-muted-foreground">{v.text}</span>
              </span>
            </button>
          ))}
        </div>

        {version === 'vocal' && !progress && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">Idioma de la letra</span>
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger className="w-[180px]" aria-label="Idioma de la letra"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="spanish">Español</SelectItem><SelectItem value="english">Inglés</SelectItem>
                <SelectItem value="portuguese">Portugués</SelectItem><SelectItem value="auto">Detectar idioma</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {progress ? (
          <div className="rounded-xl border border-border bg-card p-8 space-y-4" role="status">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {progress.p < 0.4 ? 'Encontrando el pulso…' : progress.p < 0.9 ? 'Escuchando los acordes…' : 'Ordenando las secciones…'}
                </p>
                <p className="text-sm text-muted-foreground truncate">{progress.name}</p>
              </div>
              <Button variant="ghost" onClick={() => abort.current?.abort()}>Cancelar</Button>
            </div>
            <Progress value={Math.max(4, progress.p * 100)} />
          </div>
        ) : (
          <div
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void analyze(e.dataTransfer.files[0]); }}
            className={cn('rounded-xl border-2 border-dashed p-8 sm:p-12 text-center transition-colors', over ? 'border-primary bg-primary/10' : 'border-border bg-card')}
          >
            <Upload className="w-8 h-8 mx-auto text-primary mb-3" />
            <Button size="lg" onClick={() => inputRef.current?.click()}>Elegir canción</Button>
            <p className="text-sm text-muted-foreground mt-3">O arrástrala aquí. MP3, WAV o M4A, hasta 12 minutos.</p>
            <p className="text-xs text-muted-foreground mt-1">La canción se analiza en tu dispositivo; el audio no se sube a internet.</p>
            <input ref={inputRef} type="file" accept="audio/*,video/mp4" className="hidden" data-testid="chart-file" onChange={(e) => void analyze(e.target.files?.[0])} />
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Mis charts</h2>
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : isError ? (
          <p className="text-sm text-muted-foreground">No pudimos cargar tus charts. <button className="underline text-foreground" onClick={() => refetch()}>Reintentar</button></p>
        ) : !charts?.length ? (
          <p className="text-sm text-muted-foreground">Aquí aparecerán las canciones que conviertas en chart.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {charts.map((c) => (
              <li key={c.id} className="flex items-center gap-2 pr-2">
                <button
                  className="flex-1 min-w-0 flex items-center gap-3 p-4 text-left rounded-l-xl hover:bg-muted transition-colors"
                  onClick={() => { setOpen({ key: c.id, doc: c.doc, saved: c, version: c.doc.words.length ? 'vocal' : 'chart' }); window.scrollTo({ top: 0 }); }}
                >
                  <FileAudio className="w-5 h-5 text-primary shrink-0" />
                  <span className="min-w-0">
                    <span className="block font-medium text-foreground truncate">{c.doc.title || 'Sin título'}</span>
                    <span className="block text-sm text-muted-foreground truncate">
                      {[c.doc.artist, `Tono ${keyName(soundingKey(c.doc))}`, `${c.doc.tempo} BPM`, c.isPublic ? 'Compartido' : ''].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
                <SendHomework compact material={{ id: c.id, kind: 'chart', title: c.doc.title || 'Chart sin título' }} />
                <Button variant="ghost" size="icon" aria-label={`Eliminar ${c.doc.title}`} onClick={() => setToDelete(c)}><Trash2 className="w-4 h-4" /></Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar “{toDelete?.doc.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Se borrarán el chart y tus correcciones. Si lo compartiste, el enlace dejará de funcionar.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && del.mutate(toDelete.id, {
              onError: () => toast({ title: 'No se pudo eliminar', variant: 'destructive' }),
            })}>Eliminar chart</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ChartsSection;
