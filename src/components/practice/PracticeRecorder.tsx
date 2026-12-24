import { useEffect, useRef, useState } from 'react';
import { Mic, RotateCcw, Square, Upload, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { MAX_PRACTICE_BYTES } from '@/hooks/usePracticeSubmissions';

const MAX_SECONDS = 5 * 60;
// MP4 primero: lo que graba un alumno en Chrome también se oye en el iPhone del maestro.
const FORMATS = {
  audio: ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm'],
  video: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm'],
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

interface Props {
  media: Blob | null;
  onChange: (media: Blob | null) => void;
  onRecordingChange: (recording: boolean) => void;
  disabled?: boolean;
}

/** Grabar audio o video en el navegador, o elegir un archivo. */
export const PracticeRecorder = ({ media, onChange, onRecordingChange, disabled }: Props) => {
  const [mode, setMode] = useState<'audio' | 'video' | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const live = useRef<HTMLVideoElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!media) return setPreview(null);
    const url = URL.createObjectURL(media);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [media]);

  useEffect(() => {
    onRecordingChange(!!mode);
    if (!mode) return;
    if (live.current) live.current.srcObject = stream.current;
    const started = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS && recorder.current?.state === 'recording') recorder.current.stop();
    }, 500);
    return () => clearInterval(timer);
  }, [mode, onRecordingChange]);

  // Al salir de la pantalla se apagan el micrófono y la cámara.
  useEffect(() => () => {
    if (recorder.current) recorder.current.onstop = null;
    stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const start = async (kind: 'audio' | 'video') => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        // Sin filtros de voz: se comen las notas largas del instrumento.
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: kind === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      });
      stream.current = s;
      const mimeType = FORMATS[kind].find((f) => MediaRecorder.isTypeSupported(f));
      const rec = new MediaRecorder(s, { mimeType, videoBitsPerSecond: 1_000_000, audioBitsPerSecond: 128_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      rec.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        setMode(null);
        const blob = new Blob(chunks, { type: (rec.mimeType || `${kind}/mp4`).split(';')[0] });
        if (!blob.size) return toast({ title: 'La grabación quedó vacía', description: 'Vuelve a intentarlo.', variant: 'destructive' });
        if (blob.size > MAX_PRACTICE_BYTES) return toast({ title: 'La grabación pesa demasiado', description: 'Graba un fragmento más corto.', variant: 'destructive' });
        onChange(blob);
      };
      recorder.current = rec;
      setSeconds(0);
      rec.start(1000);
      setMode(kind);
    } catch {
      stream.current?.getTracks().forEach((t) => t.stop());
      toast({
        title: kind === 'video' ? 'No pudimos usar la cámara' : 'No pudimos usar el micrófono',
        description: 'Da permiso en tu navegador, o sube un archivo ya grabado.',
        variant: 'destructive',
      });
    }
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/^(audio|video)\//.test(f.type)) {
      return toast({ title: 'Ese archivo no es audio ni video', description: 'Elige un MP3, M4A, WAV, MP4 o MOV.', variant: 'destructive' });
    }
    if (f.size > MAX_PRACTICE_BYTES) {
      return toast({ title: 'El archivo pesa más de 50 MB', description: 'Recórtalo, o graba aquí mismo un fragmento.', variant: 'destructive' });
    }
    onChange(f);
  };

  if (mode) {
    return (
      <div className="space-y-3">
        {mode === 'video' && <video ref={live} autoPlay muted playsInline className="w-full max-h-80 rounded-lg bg-black" />}
        <div className="flex items-center gap-3">
          <Button type="button" variant="destructive" className="gap-2" onClick={() => recorder.current?.stop()}>
            <Square className="w-4 h-4" /> Detener
          </Button>
          <span role="timer" className="text-sm tabular-nums text-foreground">Grabando {clock(seconds)} de {clock(MAX_SECONDS)}</span>
        </div>
      </div>
    );
  }

  if (media && preview) {
    return (
      <div className="space-y-3">
        {media.type.startsWith('video/')
          ? <video src={preview} controls playsInline className="w-full max-h-80 rounded-lg bg-black" aria-label="Tu grabación" />
          : <audio src={preview} controls className="w-full" aria-label="Tu grabación" />}
        <Button type="button" variant="outline" size="sm" className="gap-2" disabled={disabled} onClick={() => onChange(null)}>
          <RotateCcw className="w-4 h-4" /> Usar otra grabación
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row flex-wrap gap-2">
        <Button type="button" variant="secondary" className="gap-2" onClick={() => start('video')}><Video className="w-4 h-4" /> Grabar video</Button>
        <Button type="button" variant="secondary" className="gap-2" onClick={() => start('audio')}><Mic className="w-4 h-4" /> Grabar audio</Button>
        <Button type="button" variant="outline" className="gap-2" onClick={() => input.current?.click()}><Upload className="w-4 h-4" /> Subir archivo</Button>
        <input ref={input} type="file" accept="audio/*,video/*" onChange={pick} className="hidden" aria-label="Archivo de tu práctica" />
      </div>
      <p className="text-xs text-muted-foreground">Hasta 5 minutos o 50 MB. En video tu maestro también ve tus manos.</p>
    </div>
  );
};
