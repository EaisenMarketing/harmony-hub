import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useMyCertificates } from '@/hooks/useCertificates';
import { certificateDate } from '@/lib/certificate';

/** Resumen de certificados en el inicio del portal. */
export const CertificatesSection = () => {
  const { data: certs = [] } = useMyCertificates();
  return (
    <section>
      <h2 className="flex items-center gap-2 mb-4 text-xl font-semibold text-foreground">
        <Award className="w-5 h-5 text-primary" /> Mis certificados
      </h2>
      <Card>
        <CardContent className="p-6 space-y-4">
          {certs.length ? (
            <ul className="space-y-3">
              {certs.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <p className="font-medium text-foreground break-words">{c.course_title}</p>
                  <p className="text-sm text-muted-foreground">Terminado el {certificateDate(c.issued_at)}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">Termina todas las lecciones de un curso y recibirás tu certificado aquí.</p>}
          <Button variant="outline" asChild>
            <Link to={certs.length ? '/portal/certificados' : '/portal/cursos'}>{certs.length ? 'Ver y descargar' : 'Ver mis cursos'}</Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
};
