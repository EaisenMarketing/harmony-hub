import { useEffect, useState } from 'react';
import { Download, Loader2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { certificateDate, certificateUrl, downloadCertificate, drawCertificate, type CertificateData } from '@/lib/certificate';

/** Vista del certificado con descarga en PDF y enlace para compartir. */
export const CertificateView = ({ cert }: { cert: CertificateData }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { student_name, course_title, issued_at, verification_code } = cert;

  useEffect(() => {
    let alive = true;
    drawCertificate({ student_name, course_title, issued_at, verification_code })
      .then((canvas) => alive && setSrc(canvas.toDataURL('image/jpeg', 0.9)))
      .catch(() => alive && setSrc(''));
    return () => { alive = false; };
  }, [student_name, course_title, issued_at, verification_code]);

  const download = async () => {
    setBusy(true);
    try {
      await downloadCertificate(cert);
    } catch {
      toast({ title: 'No se pudo crear el PDF', description: 'Recarga la página y vuelve a intentarlo.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const url = certificateUrl(verification_code);
    if (navigator.share) {
      await navigator.share({ title: `Certificado: ${course_title}`, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Enlace copiado', description: 'Pégalo donde quieras compartirlo.' });
    } catch {
      toast({ title: 'Copia este enlace', description: url });
    }
  };

  return (
    <div className="space-y-4">
      <div className="aspect-[297/210] w-full overflow-hidden rounded-lg border border-border bg-white flex items-center justify-center">
        {src ? (
          <img src={src} className="w-full h-full"
            alt={`Certificado de finalización de ${student_name} por el curso ${course_title}, ${certificateDate(issued_at)}`} />
        ) : src === null ? <Loader2 className="w-6 h-6 animate-spin text-primary" aria-label="Preparando certificado" />
          : <p className="p-4 text-sm text-neutral-700">{student_name} completó el curso {course_title} el {certificateDate(issued_at)}.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={download} disabled={busy} className="gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Descargar PDF
        </Button>
        <Button variant="outline" onClick={share} className="gap-2"><Share2 className="w-4 h-4" /> Compartir</Button>
      </div>
    </div>
  );
};
