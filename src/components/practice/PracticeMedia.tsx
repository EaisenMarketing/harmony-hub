import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { usePracticeMediaUrl } from '@/hooks/usePracticeSubmissions';

/** Reproductor privado de una práctica enviada. */
export const PracticeMedia = ({ path, type, label }: { path: string; type: string; label: string }) => {
  const { data: url, isLoading, isError } = usePracticeMediaUrl(path);
  const [failed, setFailed] = useState(false);

  if (isLoading) return <Loader2 className="w-5 h-5 animate-spin text-primary" aria-label="Cargando grabación" />;
  if (isError || !url) return <p className="text-sm text-destructive">No se pudo cargar la grabación. Recarga la página.</p>;
  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        Tu navegador no puede reproducir este formato.{' '}
        <a href={url} target="_blank" rel="noreferrer" className="text-primary underline">Abrir la grabación</a>
      </p>
    );
  }
  return type.startsWith('video/') ? (
    <video src={url} controls playsInline preload="metadata" aria-label={label} onError={() => setFailed(true)}
      className="w-full max-h-96 rounded-lg bg-black" />
  ) : (
    <audio src={url} controls preload="metadata" aria-label={label} onError={() => setFailed(true)} className="w-full" />
  );
};
