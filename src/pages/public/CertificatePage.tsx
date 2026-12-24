import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import logo from '@/assets/logo.webp';
import { Button } from '@/components/ui/button';
import { CertificateView } from '@/components/certificates/CertificateView';
import { usePublicCertificate } from '@/hooks/useCertificates';
import { certificateDate } from '@/lib/certificate';
import { Seo } from '@/lib/seo';

/** Página pública para comprobar un certificado a partir de su enlace. */
const CertificatePage = () => {
  const { code } = useParams();
  const { data, isLoading, isError, refetch } = usePublicCertificate(code);

  return (
    <div className="min-h-screen bg-background">
      <Seo title={data ? `Certificado: ${data.course_title}` : 'Comprobar certificado'} description="Certificado de finalización de Acorde Live." path={`/certificado/${code}`} noindex />
      <header className="border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-foreground">
            <img src={logo} alt="" className="w-8 h-8 rounded-lg object-cover" /> Acorde Live
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
        {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mt-24" /> : data ? (
          <>
            <div className="space-y-2">
              <h1 className="flex items-start gap-2 text-2xl font-bold text-foreground">
                <CheckCircle2 className="w-6 h-6 mt-1 shrink-0 text-primary" /> Este certificado es auténtico
              </h1>
              <p className="text-muted-foreground break-words">
                {data.student_name} completó el curso {data.course_title} en Acorde Live el {certificateDate(data.issued_at)}.
              </p>
            </div>
            <CertificateView cert={data} />
          </>
        ) : (
          <div className="py-24 text-center space-y-3">
            <h1 className="text-xl font-semibold text-foreground">{isError ? 'No pudimos comprobar el certificado' : 'No existe un certificado con este código'}</h1>
            {isError ? <Button variant="outline" onClick={() => refetch()}>Reintentar</Button>
              : <p className="text-muted-foreground">Revisa que el enlace esté completo, o pídelo de nuevo a quien te lo mandó.</p>}
          </div>
        )}
      </main>
    </div>
  );
};

export default CertificatePage;
