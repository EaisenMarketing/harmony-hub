import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Check, Copy, FileDown, Loader2, MicVocal, Minus, Music, Plus, RefreshCw, Settings2, Share2, Trash2, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { useSaveChart, type SavedChart } from '@/hooks/useCharts';
import { loadAudio, saveAudio } from '@/lib/chart/audio-store';
import {
  buildBars, barOfBeat, doubleTempo, halveTempo, setBarWords, setChord, setMeter, setSection, shiftDownbeat, soundingKey,
  type ChartDoc, type ChartVersion,
} from '@/lib/chart/model';
import { ALL_TONICS, chordLabel, keyName, mod12, parseChord, parseKey } from '@/lib/chart/theory';
import { useChartPlayer } from '@/lib/chart/useChartPlayer';
import { ChartPlayerBar } from './ChartPlayerBar';
import { SendHomework } from '@/components/studio/SendHomework';
import { ChartSheet, DESKTOP_SHEET, PHONE_SHEET, type Clef } from './ChartSheet';

interface Props {
  initial: ChartDoc;
  saved?: SavedChart;
  audio?: File | Blob | null;
  version?: ChartVersion;
  defaultClef?: Clef;
  readOnly?: boolean;
  /** Pide la letra nada más abrir (el usuario eligió "Vocal"). */
  autoLyrics?: string;
  onBack?: () => void;
}

const LANGS = [['spanish', 'Español'], ['english', 'Inglés'], ['portuguese', 'Portugués'], ['auto', 'Detectar idioma']];
const nearest = (semis: number) => { const s = mod12(semis); return s > 6 ? s - 12 : s; };

export const ChartWorkspace = ({
  initial, saved, audio: initialAudio = null, version: v0 = 'chart', defaultClef = 'treble', readOnly = false, autoLyrics, onBack,
}: Props) => {
  const { toast } = useToast();
  const mobile = useIsMobile();
  const save = useSaveChart();
  const [doc, setDoc] = useState(initial);
  const [version, setVersion] = useState<ChartVersion>(v0);
  const [clef, setClef] = useState<Clef>(defaultClef);
  const [audio, setAudio] = useState<Blob | null>(initialAudio);
  const [selected, setSelected] = useState<number | null>(null);
  const [record, setRecord] = useState(saved);
  const [status, setStatus] = useState<'saved' | 'saving' | 'dirty' | 'error'>(saved ? 'saved' : 'dirty');
  const [exporting, setExporting] = useState(false);
  const [lang, setLang] = useState(autoLyrics ?? 'spanish');
  const [lyrics, setLyrics] = useState<{ stage: 'download' | 'listen'; p: number } | null>(null);
  const lyricsAbort = useRef<AbortController | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const player = useChartPlayer(doc, audio);

  // El audio de un chart guardado se recupera de este dispositivo.
  useEffect(() => {
    if (saved && !initialAudio && !readOnly) void loadAudio(saved.id).then((b) => b && setAudio(b));
  }, [saved, initialAudio, readOnly]);

  // ------------------------------------------------------------ autoguardado
  const latest = useRef({ doc, record, audio });
  latest.current = { doc, record, audio };
  const savedDoc = useRef<ChartDoc | null>(saved ? initial : null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const { mutateAsync } = save;

  const persist = useCallback((isPublic?: boolean) => {
    // En serie: el segundo guardado ya conoce el id que creó el primero.
    const job = queue.current.then(async () => {
      const { doc: d, record: r, audio: a } = latest.current;
      if (r && savedDoc.current === d && (isPublic === undefined || isPublic === r.isPublic)) return r;
      setStatus('saving');
      try {
        const next = await mutateAsync({ id: r?.id, doc: d, isPublic: isPublic ?? r?.isPublic ?? false });
        if (!r && a) await saveAudio(next.id, a);
        savedDoc.current = d;
        latest.current.record = next;
        setRecord(next);
        setStatus(latest.current.doc === d ? 'saved' : 'dirty');
        return next;
      } catch (e) {
        setStatus('error');
        throw e;
      }
    });
    queue.current = job.catch(() => undefined);
    return job;
  }, [mutateAsync]);

  useEffect(() => {
    if (readOnly || savedDoc.current === doc) return;
    setStatus('dirty');
    const t = setTimeout(() => void persist().catch(() => undefined), 1000);
    return () => clearTimeout(t);
  }, [doc, persist, readOnly]);

  useEffect(() => {
    if (readOnly || (status !== 'dirty' && status !== 'saving')) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [readOnly, status]);

  useEffect(() => () => {
    lyricsAbort.current?.abort();
    if (!readOnly) void persist().catch(() => undefined);
  }, [persist, readOnly]);

  // ------------------------------------------------------------------- letra
  const getLyrics = useCallback(async (language: string) => {
    if (!latest.current.audio) return;
    const ctl = new AbortController();
    lyricsAbort.current = ctl;
    setLyrics({ stage: 'download', p: 0 });
    try {
      const { decodeAudio, transcribeLyrics } = await import('@/lib/chart/listen');
      const buffer = await decodeAudio(latest.current.audio);
      const words = await transcribeLyrics(buffer, language, (stage, p) => setLyrics({ stage, p }), ctl.signal);
      if (!words.length) toast({ title: 'No encontramos letra', description: 'Puedes escribirla tocando cualquier compás.' });
      else {
        setDoc((d) => ({ ...d, words }));
        toast({ title: 'Letra añadida', description: 'Revísala: toca un compás para corregirla.' });
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        console.error(e);
        toast({ title: 'No se pudo sacar la letra', description: 'Revisa tu conexión o escríbela a mano tocando un compás.', variant: 'destructive' });
      }
    } finally {
      if (lyricsAbort.current === ctl) { lyricsAbort.current = null; setLyrics(null); }
    }
  }, [toast]);

  const started = useRef(false);
  useEffect(() => {
    if (autoLyrics && !started.current) { started.current = true; void getLyrics(autoLyrics); }
  }, [autoLyrics, getLyrics]);

  // ---------------------------------------------------------------- partitura
  const key = soundingKey(doc);
  const bars = useMemo(() => buildBars(doc), [doc]);
  const { seek, beat, playing } = player;
  const beats = doc.beats;
  const onBeat = useCallback((b: number) => {
    seek(beats[b]);
    if (!readOnly) setSelected(b);
  }, [beats, readOnly, seek]);

  // La hoja sigue a la música.
  const barNow = beat === null ? -1 : barOfBeat(doc, beat);
  useEffect(() => {
    if (!playing || barNow < 0) return;
    const el = sheetRef.current?.querySelector(`[data-beat="${Math.max(0, bars[barNow]?.firstBeat ?? 0)}"]`);
    const r = el?.getBoundingClientRect();
    if (r && (r.top < 90 || r.bottom > window.innerHeight - 260)) el!.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [barNow, bars, playing]);

  // En el teléfono el panel de edición taparía el pulso que se acaba de tocar.
  useEffect(() => {
    if (selected === null) return;
    const el = sheetRef.current?.querySelector(`[data-beat="${selected}"]`);
    if (el && el.getBoundingClientRect().bottom > window.innerHeight - 300) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [selected]);

  const exportPdf = async () => {
    setExporting(true);
    try {
      const { exportChartPdf } = await import('@/lib/chart/export-pdf');
      await exportChartPdf(doc, version, clef);
    } catch (e) {
      console.error(e);
      toast({ title: 'No se pudo crear el PDF', description: 'Intenta de nuevo.', variant: 'destructive' });
    } finally { setExporting(false); }
  };

  const link = record ? `${window.location.origin}/chart/${record.shareCode}` : '';
  const setPublic = async (on: boolean) => {
    try { await persist(on); } catch {
      toast({ title: 'No se pudo cambiar', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' });
    }
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(link); toast({ title: 'Enlace copiado' }); }
    catch { toast({ title: 'Copia el enlace a mano', description: link }); }
  };

  const bar = selected === null ? null : bars[barOfBeat(doc, selected)];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {onBack && (
          <Button variant="ghost" size="sm" className="gap-2" onClick={onBack}><ArrowLeft className="w-4 h-4" /> Mis charts</Button>
        )}
        {!readOnly && (
          <span className="text-xs text-muted-foreground flex items-center gap-1.5" role="status">
            {status === 'saved' && <><Check className="w-3.5 h-3.5" /> Guardado</>}
            {(status === 'saving' || status === 'dirty') && <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Guardando…</>}
            {status === 'error' && (
              <>No se pudo guardar.
                <button className="underline text-foreground" onClick={() => void persist().catch(() => undefined)}>Reintentar</button></>
            )}
          </span>
        )}
      </div>

      {!readOnly && (
        <div className="grid sm:grid-cols-2 gap-3">
          <Input value={doc.title} onChange={(e) => setDoc({ ...doc, title: e.target.value })} aria-label="Título" placeholder="Título" className="font-semibold" />
          <Input value={doc.artist} onChange={(e) => setDoc({ ...doc, artist: e.target.value })} aria-label="Artista" placeholder="Artista" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={version} onValueChange={(v) => setVersion(v as ChartVersion)}>
          <TabsList>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="nashville">Nashville</TabsTrigger>
            <TabsTrigger value="vocal">Vocal</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center rounded-md border border-input">
          <Button variant="ghost" size="icon" className="h-10 w-9" aria-label="Bajar medio tono" onClick={() => setDoc((d) => ({ ...d, transpose: nearest(d.transpose - 1) }))}>
            <Minus className="w-4 h-4" />
          </Button>
          <Select value={String(key.tonic)} onValueChange={(v) => setDoc((d) => ({ ...d, transpose: nearest(Number(v) - d.key.tonic) }))}>
            <SelectTrigger className="border-0 w-[112px] focus:ring-0 focus:ring-offset-0" aria-label="Cambiar de tono"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ALL_TONICS.map((t) => <SelectItem key={t} value={String(t)}>Tono {keyName({ ...key, tonic: t })}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" className="h-10 w-9" aria-label="Subir medio tono" onClick={() => setDoc((d) => ({ ...d, transpose: nearest(d.transpose + 1) }))}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {!readOnly && (
          <Popover>
            <PopoverTrigger asChild><Button variant="outline" className="gap-2"><Settings2 className="w-4 h-4" /> Ajustar</Button></PopoverTrigger>
            <PopoverContent className="w-80 space-y-4" align="start">
              <div className="space-y-2">
                <Label>¿El “1” del compás está corrido?</Label>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { setDoc((d) => shiftDownbeat(d, -1)); setSelected(null); }}>Un pulso antes</Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { setDoc((d) => shiftDownbeat(d, 1)); setSelected(null); }}>Un pulso después</Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Compás</Label>
                  <Select value={String(doc.meter)} onValueChange={(v) => { setDoc((d) => setMeter(d, Number(v))); setSelected(null); }}>
                    <SelectTrigger aria-label="Compás"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="4">4/4</SelectItem><SelectItem value="3">3/4</SelectItem>
                      <SelectItem value="2">2/4</SelectItem><SelectItem value="6">6/8</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Clave</Label>
                  <Select value={clef} onValueChange={(v) => setClef(v as Clef)}>
                    <SelectTrigger aria-label="Clave"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="treble">Sol</SelectItem><SelectItem value="bass">Fa (bajo)</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Tempo: {doc.tempo} BPM</Label>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" disabled={doc.tempo < 60} onClick={() => { setDoc(halveTempo); setSelected(null); }}>A la mitad</Button>
                  <Button variant="outline" size="sm" className="flex-1" disabled={doc.tempo > 130} onClick={() => { setDoc(doubleTempo); setSelected(null); }}>Al doble</Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Tonalidad de la grabación</Label>
                <Select value={keyName(doc.key)} onValueChange={(v) => setDoc((d) => ({ ...d, key: parseKey(v) }))}>
                  <SelectTrigger aria-label="Tonalidad de la grabación"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(['major', 'minor'] as const).flatMap((mode) => ALL_TONICS.map((tonic) => {
                      const n = keyName({ tonic, mode });
                      return <SelectItem key={n} value={n}>{n}</SelectItem>;
                    }))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Corrige la armadura sin mover los acordes.</p>
              </div>
            </PopoverContent>
          </Popover>
        )}

        <Button variant="outline" className="gap-2" onClick={exportPdf} disabled={exporting}>
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />} PDF
        </Button>

        {!readOnly && record && <SendHomework material={{ id: record.id, kind: 'chart', title: doc.title || 'Chart sin título' }} />}
        {!readOnly && (
          <Popover>
            <PopoverTrigger asChild><Button variant="outline" className="gap-2"><Share2 className="w-4 h-4" /> Compartir</Button></PopoverTrigger>
            <PopoverContent className="w-80 space-y-3" align="end">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="chart-public">Cualquiera con el enlace puede verlo</Label>
                <Switch id="chart-public" checked={!!record?.isPublic} onCheckedChange={setPublic} />
              </div>
              {record?.isPublic && (
                <div className="flex gap-2">
                  <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Enlace del chart" />
                  <Button size="icon" onClick={copyLink} aria-label="Copiar enlace"><Copy className="w-4 h-4" /></Button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">Se comparten los acordes, la forma y la letra. Tu audio no se comparte.</p>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {!readOnly && !audio && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          <span className="text-muted-foreground">El audio de esta canción no está en este dispositivo. Puedes escuchar solo los acordes o elegir el archivo otra vez.</span>
          <Button size="sm" variant="outline" className="gap-2" onClick={() => fileRef.current?.click()}><Music className="w-4 h-4" /> Elegir audio</Button>
          <input
            ref={fileRef} type="file" accept="audio/*,video/mp4" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) { setAudio(f); if (record) void saveAudio(record.id, f); } }}
          />
        </div>
      )}

      {!readOnly && version === 'vocal' && (audio || lyrics) && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 space-y-2">
          {lyrics ? (
            <>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span>{lyrics.stage === 'download' ? 'Preparando el oído para voces (solo la primera vez, unos 80 MB)…' : 'Escuchando la letra…'}</span>
                <Button size="sm" variant="ghost" onClick={() => lyricsAbort.current?.abort()}>Cancelar</Button>
              </div>
              <Progress value={lyrics.p * 100} />
              <p className="text-xs text-muted-foreground">Puedes seguir usando el chart mientras tanto.</p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground mr-auto">
                {doc.words.length ? 'Toca un compás para corregir su letra.' : 'La IA puede escuchar la canción y escribir la letra.'}
              </span>
              <Select value={lang} onValueChange={setLang}>
                <SelectTrigger className="w-[160px] h-9" aria-label="Idioma de la letra"><SelectValue /></SelectTrigger>
                <SelectContent>{LANGS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
              <Button size="sm" className="gap-2" variant={doc.words.length ? 'outline' : 'default'} onClick={() => getLyrics(lang)}>
                {doc.words.length ? <RefreshCw className="w-4 h-4" /> : <MicVocal className="w-4 h-4" />}
                {doc.words.length ? 'Volver a sacar la letra' : 'Sacar la letra'}
              </Button>
            </div>
          )}
        </div>
      )}

      <div ref={sheetRef} className="rounded-xl border border-border overflow-hidden bg-white shadow-md">
        <ChartSheet doc={doc} version={version} clef={clef} size={mobile ? PHONE_SHEET : DESKTOP_SHEET} beat={beat} selectedBeat={selected} onBeat={onBeat} />
      </div>

      {/* Fija a la ventana: el <main> del portal tiene overflow propio y anula position: sticky. */}
      <div className={selected === null ? 'h-28' : 'h-64'} aria-hidden />
      <div className={`fixed z-40 inset-x-3 mx-auto max-w-5xl rounded-xl border border-border bg-card/95 backdrop-blur px-3 py-3 sm:px-4 shadow-lg space-y-3 ${readOnly ? 'bottom-3' : 'bottom-[76px] md:bottom-3 md:left-[17rem]'}`}>
        {bar && selected !== null && (
          <BeatEditor
            key={`${selected}-${doc.transpose}-${doc.meter}-${doc.downbeat}-${doc.words.length}`}
            chord={(() => { const c = bar.chords.find((x) => x.beat === selected); return c ? chordLabel(c.value, key) : ''; })()}
            place={`Compás ${bar.index + 1}, pulso ${selected - bar.firstBeat + 1}`}
            section={bar.section ?? ''}
            words={bar.words.map((w) => w.text).join(' ')}
            showWords={version === 'vocal'}
            onChord={(text) => {
              if (!text.trim()) { setDoc((d) => setChord(d, selected, null)); return true; }
              const c = parseChord(text);
              if (!c) return false;
              setDoc((d) => setChord(d, selected, c));
              return true;
            }}
            onSection={(name) => setDoc((d) => setSection(d, bar, name))}
            onWords={(text) => setDoc((d) => setBarWords(d, bar, text))}
            onClose={() => setSelected(null)}
          />
        )}
        <ChartPlayerBar player={player} duration={doc.duration} />
      </div>
    </div>
  );
};

interface EditorProps {
  chord: string; place: string; section: string; words: string; showWords: boolean;
  onChord: (t: string) => boolean;
  onSection: (t: string) => void;
  onWords: (t: string) => void;
  onClose: () => void;
}

const BeatEditor = ({ chord, place, section, words, showWords, onChord, onSection, onWords, onClose }: EditorProps) => {
  const [c, setC] = useState(chord);
  const [s, setS] = useState(section);
  const [w, setW] = useState(words);
  const [bad, setBad] = useState(false);
  const commitChord = () => { if (c.trim() !== chord) setBad(!onChord(c)); };
  const enter = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter') fn(); };

  return (
    <div className="space-y-2 border-b border-border pb-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{place}</span>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} aria-label="Cerrar edición"><X className="w-4 h-4" /></Button>
      </div>
      <div className="grid grid-cols-2 sm:flex gap-2">
        <div className="flex gap-1">
          <Input
            value={c} onChange={(e) => { setC(e.target.value); setBad(false); }} onBlur={commitChord} onKeyDown={enter(commitChord)}
            aria-label="Acorde" aria-invalid={bad} placeholder="Acorde: Am7" className={`sm:w-32 font-semibold ${bad ? 'border-destructive' : ''}`}
          />
          {chord && (
            <Button variant="outline" size="icon" className="shrink-0" onClick={() => { setC(''); onChord(''); }} aria-label="Quitar acorde"><Trash2 className="w-4 h-4" /></Button>
          )}
        </div>
        <Input
          value={s} onChange={(e) => setS(e.target.value)} onBlur={() => s !== section && onSection(s)} onKeyDown={enter(() => onSection(s))}
          aria-label="Sección que empieza aquí" placeholder="Sección: Coro" list="chart-sections" className="sm:w-44"
        />
        <datalist id="chart-sections">{['Intro', 'Verso', 'Pre-coro', 'Coro', 'Puente', 'Solo', 'Final'].map((x) => <option key={x} value={x} />)}</datalist>
        {showWords && (
          <Input
            value={w} onChange={(e) => setW(e.target.value)} onBlur={() => w !== words && onWords(w)} onKeyDown={enter(() => onWords(w))}
            aria-label="Letra del compás" placeholder="Letra de este compás" className="col-span-2 sm:flex-1"
          />
        )}
      </div>
      {bad && <p className="text-xs text-destructive">No reconocemos ese acorde. Ejemplos: C, Am7, F#m, Bb/D, N.C.</p>}
    </div>
  );
};
