import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { useMyStudioAssignments, useUpdateMyAssignment, type StudioAssignment } from '@/hooks/useTeacherStudio';
import { homeworkKindLabel, homeworkToolLabel, isMaterialKind } from '@/lib/homework';

/** Marcar la tarea como hecha, con una nota opcional para el maestro. */
export const HomeworkStatus = ({ task }: { task: StudioAssignment }) => {
  const update = useUpdateMyAssignment();
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState(task.student_notes ?? '');

  if (task.status !== 'pending') {
    return (
      <p className="flex items-center gap-2 text-sm text-foreground">
        <CheckCircle2 className="w-4 h-4 text-secondary" />
        {task.status === 'reviewed' ? 'Tu maestro ya la revisó' : 'Hecha. Tu maestro ya puede verla'}
      </p>
    );
  }
  if (!writing) return <Button size="sm" variant="outline" onClick={() => setWriting(true)}>Ya la hice</Button>;

  const done = () => update.mutate({ id: task.id, status: 'completed', student_notes: note.trim() || undefined }, {
    onSuccess: () => toast({ title: 'Tarea hecha', description: 'Tu maestro ya puede verla.' }),
    onError: () => toast({ title: 'No se pudo guardar', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' }),
  });

  return (
    <div className="space-y-2 max-w-md">
      <Label htmlFor={`nota-${task.id}`}>¿Cómo te fue? (opcional)</Label>
      <Textarea id={`nota-${task.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" onClick={done} disabled={update.isPending}>Marcar como hecha</Button>
        <Button size="sm" variant="ghost" onClick={() => setWriting(false)}>Cancelar</Button>
      </div>
    </div>
  );
};

/** Convierte en enlaces las direcciones web que el maestro escribió. */
const WithLinks = ({ text }: { text: string }) => (
  <>
    {text.split(/(https?:\/\/[^\s]+)/g).map((part, i) => (/^https?:\/\//.test(part)
      ? <a key={i} href={part} target="_blank" rel="noreferrer" className="underline text-primary break-all">{part}</a>
      : part))}
  </>
);

export const StudentHomework = () => {
  const { data: tasks = [], isLoading, isError, refetch } = useMyStudioAssignments();
  const sorted = [...tasks].sort((a, b) => Number(a.status !== 'pending') - Number(b.status !== 'pending'));

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <ClipboardList className="w-4 h-4 text-primary" /> Tareas de tu maestro
      </h2>
      {isError ? (
        <p className="text-sm text-muted-foreground">
          No pudimos cargar tus tareas. <button className="underline text-foreground" onClick={() => refetch()}>Reintentar</button>
        </p>
      ) : !sorted.length ? (
        <Card className="p-5 text-center bg-card/70 border-white/10">
          <p className="text-sm text-muted-foreground">{isLoading ? 'Cargando…' : 'No tienes tareas por ahora.'}</p>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((t) => {
            const tool = homeworkToolLabel(t.tool_key);
            const late = t.status === 'pending' && t.due_at && new Date(t.due_at) < new Date();
            return (
              <Card key={t.id} className="p-4 bg-card/70 border-white/10 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground">{t.title}</h3>
                    {t.due_at && (
                      <p className={`text-xs ${late ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {late ? 'Venció el' : 'Para el'} {new Date(t.due_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline" className="shrink-0">{homeworkKindLabel(t.tool_key)}</Badge>
                </div>
                {t.instructions && <p className="text-sm text-muted-foreground whitespace-pre-line"><WithLinks text={t.instructions} /></p>}
                {tool && <p className="text-sm text-muted-foreground">Practica con <Link to="/portal" className="underline text-foreground">{tool}</Link>.</p>}
                <div className="flex flex-wrap items-start gap-2">
                  {isMaterialKind(t.tool_key) && t.score_id && (
                    <Button size="sm" asChild><Link to={`/mi-estudio/tarea/${t.id}`}>Abrir {t.tool_key === 'chart' ? 'chart' : 'partitura'}</Link></Button>
                  )}
                  <HomeworkStatus task={t} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
};
