import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { useStudentCourses } from '@/hooks/useStudentData';
import { useConfirmCertificateName, useMyCertificates, type Certificate } from '@/hooks/useCertificates';
import { CertificateView } from '@/components/certificates/CertificateView';

/** El nombre se confirma una sola vez, antes de ver y descargar el certificado. */
const ConfirmName = ({ cert }: { cert: Certificate }) => {
  const [name, setName] = useState(cert.student_name);
  const confirm = useConfirmCertificateName();
  const field = `nombre-${cert.id}`;
  return (
    <form className="space-y-3 max-w-md" onSubmit={(e) => {
      e.preventDefault();
      confirm.mutate({ id: cert.id, name }, {
        onError: (err) => toast({ title: 'No se pudo guardar', description: err.message, variant: 'destructive' }),
      });
    }}>
      <Label htmlFor={field}>¿Cómo se escribe tu nombre completo?</Label>
      <Input id={field} value={name} maxLength={80} autoComplete="name" onChange={(e) => setName(e.target.value)} />
      <p className="text-sm text-muted-foreground">Así aparecerá en tu certificado. Revísalo bien: después no se puede cambiar.</p>
      <Button type="submit" disabled={confirm.isPending || name.trim().length < 3} className="gap-2">
        {confirm.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Crear mi certificado
      </Button>
    </form>
  );
};

export const CertificatesPage = () => {
  const { data: certs = [], isLoading, isError } = useMyCertificates();
  const { data: courses = [] } = useStudentCourses();
  const earned = new Set(certs.map((c) => c.course_id));
  const next = courses.filter((c) => c.progress > 0 && c.progress < 100 && !earned.has(c.id));

  return (
    <div className="space-y-8 max-w-3xl">
      <header>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Mis certificados</h1>
        <p className="text-muted-foreground mt-1">Recibes uno cada vez que terminas todas las lecciones de un curso.</p>
      </header>

      {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" />
        : isError ? <p className="text-sm text-destructive">No pudimos cargar tus certificados. Recarga la página.</p>
          : !certs.length && (
            <Card>
              <CardContent className="p-6 space-y-3">
                <h2 className="text-xl font-semibold text-foreground">Todavía no tienes certificados</h2>
                <p className="text-muted-foreground">Termina tu primer curso y aparecerá aquí, listo para descargar y compartir.</p>
                <Button asChild><Link to="/portal/cursos">Ver mis cursos</Link></Button>
              </CardContent>
            </Card>
          )}

      {certs.map((cert) => (
        <section key={cert.id} className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground break-words">{cert.course_title}</h2>
          {cert.name_confirmed_at ? <CertificateView cert={cert} /> : <ConfirmName cert={cert} />}
        </section>
      ))}

      {!!next.length && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Tus próximos certificados</h2>
          <ul className="space-y-4">
            {next.map((c) => (
              <li key={c.id} className="space-y-2">
                <div className="flex justify-between gap-3">
                  <Link to={`/portal/curso/${c.id}`} className="font-medium text-foreground hover:text-primary break-words">{c.title}</Link>
                  <span className="text-sm text-muted-foreground shrink-0">{c.completedLessons} de {c.totalLessons} lecciones</span>
                </div>
                <Progress value={c.progress} aria-label={`Avance en ${c.title}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
