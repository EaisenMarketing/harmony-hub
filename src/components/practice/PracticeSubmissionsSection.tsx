import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { CheckCircle2, Clock, Loader2, Lock, Send, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { useEntitlement } from '@/hooks/useMembership';
import { useMyTeacherAccount } from '@/hooks/useTeacherStudio';
import {
  useCanSubmitPractice, useMyPractices, useSubmitPractice, useWithdrawPractice, type PracticeSubmission,
} from '@/hooks/usePracticeSubmissions';
import { PracticeMedia } from './PracticeMedia';
import { PracticeRecorder } from './PracticeRecorder';

const fail = (title: string) => (e: unknown) =>
  toast({ title, description: e instanceof Error ? e.message : 'Vuelve a intentarlo.', variant: 'destructive' });

const PracticeForm = () => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [media, setMedia] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const submit = useSubmitPractice();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return fail('Falta el nombre')(new Error('Escribe qué canción o ejercicio tocas.'));
    if (!media) return fail('Falta tu grabación')(new Error('Grábate o sube un archivo antes de enviar.'));
    submit.mutate({ title: title.trim(), notes: notes.trim(), media }, {
      onSuccess: () => {
        setTitle('');
        setNotes('');
        setMedia(null);
        toast({ title: 'Práctica enviada', description: 'Te avisaremos cuando tu maestro responda.' });
      },
      onError: fail('No se pudo enviar'),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Envía tu práctica</CardTitle>
        <CardDescription>Grábate tocando. Tu maestro la escucha y te dice qué corregir.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="practica-titulo">¿Qué estás tocando?</Label>
            <Input id="practica-titulo" value={title} maxLength={120} disabled={submit.isPending}
              onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Escala de Sol, o el coro de una canción" />
          </div>
          <div className="space-y-2">
            <Label>Tu grabación</Label>
            <PracticeRecorder media={media} onChange={setMedia} onRecordingChange={setRecording} disabled={submit.isPending} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="practica-notas">¿Algo que quieras preguntar? (opcional)</Label>
            <Textarea id="practica-notas" value={notes} maxLength={1000} rows={3} disabled={submit.isPending}
              onChange={(e) => setNotes(e.target.value)} placeholder="Ej: me cuesta el cambio de Do a Fa" />
          </div>
          <Button type="submit" disabled={submit.isPending || recording} className="w-full sm:w-auto gap-2">
            {submit.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {submit.isPending ? 'Subiendo, no cierres esta página' : 'Enviar a mi maestro'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

const Locked = () => {
  const { data: ent } = useEntitlement();
  const { data: studio } = useMyTeacherAccount();
  const [title, text, label, to] = studio
    ? ['Tú eres el maestro', 'Las prácticas que envían tus alumnos llegan a tu estudio.', 'Ver prácticas de mis alumnos', '/estudio/practicas']
    : ent?.status === 'trialing'
      ? ['Disponible al activar tu plan', 'El envío de prácticas a tu maestro empieza con los planes Pro y Premium. No está incluido en la prueba.', 'Ver planes', '/portal/pagos']
      : ['Incluido en Pro y Premium', 'Con estos planes te grabas tocando y un maestro te responde qué corregir.', 'Ver planes', '/portal/pagos'];
  return (
    <Card>
      <CardContent className="p-6 space-y-3">
        <Lock className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        <p className="text-muted-foreground max-w-prose">{text}</p>
        <Button asChild><Link to={to}>{label}</Link></Button>
      </CardContent>
    </Card>
  );
};

const PracticeItem = ({ p }: { p: PracticeSubmission }) => {
  const withdraw = useWithdrawPractice();
  return (
    <li className="border border-border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground break-words">{p.title}</h3>
          <p className="text-xs text-muted-foreground">
            Enviada {formatDistanceToNow(new Date(p.created_at), { addSuffix: true, locale: es })}
          </p>
        </div>
        {p.status === 'reviewed'
          ? <Badge className="gap-1 shrink-0"><CheckCircle2 className="w-3 h-3" /> Respondida</Badge>
          : <Badge variant="secondary" className="gap-1 shrink-0"><Clock className="w-3 h-3" /> Esperando</Badge>}
      </div>
      {p.notes && <p className="text-sm text-muted-foreground whitespace-pre-wrap break-words">{p.notes}</p>}
      <PracticeMedia path={p.media_path} type={p.media_type} label={`Grabación de ${p.title}`} />
      {p.feedback ? (
        <div className="p-4 rounded-lg bg-primary/10">
          <p className="text-sm font-semibold text-foreground mb-1">Respuesta de {p.reviewer_name}</p>
          <p className="text-sm text-foreground whitespace-pre-wrap break-words">{p.feedback}</p>
        </div>
      ) : (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" disabled={withdraw.isPending}>
              <Trash2 className="w-4 h-4" /> Retirar envío
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Retirar esta práctica?</AlertDialogTitle>
              <AlertDialogDescription>Se borra la grabación y tu maestro ya no podrá verla.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Conservar</AlertDialogCancel>
              <AlertDialogAction onClick={() => withdraw.mutate(p, { onError: fail('No se pudo retirar') })}>Retirar envío</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </li>
  );
};

/** Pantalla del alumno: enviar prácticas y leer las respuestas del maestro. */
export const PracticeSubmissionsSection = () => {
  const { data: allowed, isLoading, isError } = useCanSubmitPractice();
  const { data: mine = [], isLoading: loadingMine, isError: errorMine } = useMyPractices();

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">Mis prácticas</h1>
        <p className="text-muted-foreground mt-1">Lo que has enviado y lo que te respondió tu maestro.</p>
      </header>

      {isLoading ? <Loader2 className="w-6 h-6 animate-spin text-primary" />
        : isError ? <p className="text-sm text-destructive">No pudimos comprobar tu plan. Recarga la página.</p>
          : allowed ? <PracticeForm /> : <Locked />}

      {(allowed || mine.length > 0 || errorMine) && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">Enviadas</h2>
          {errorMine ? <p className="text-sm text-destructive">No pudimos cargar tus prácticas. Recarga la página.</p>
            : !loadingMine && !mine.length && <p className="text-sm text-muted-foreground">Todavía no has enviado ninguna. La primera aparecerá aquí.</p>}
          <ul className="space-y-3">{mine.map((p) => <PracticeItem key={p.id} p={p} />)}</ul>
        </section>
      )}
    </div>
  );
};
