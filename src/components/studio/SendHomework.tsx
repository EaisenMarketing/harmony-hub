import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { useMyTeacherAccount, useSendHomework, useStudioStatus, useStudioStudents } from '@/hooks/useTeacherStudio';
import { dueAtFromInput } from '@/lib/homework';
import type { Material } from './MaterialSelect';

/** Botón "Mandar como tarea" para charts y partituras. Solo lo ve quien tiene un estudio activo. */
export const SendHomework = ({ material, compact = false }: { material: Material; compact?: boolean }) => {
  const { data: account } = useMyTeacherAccount();
  const { data: status } = useStudioStatus(account?.id);
  const { data: students = [], isLoading } = useStudioStudents(account?.id);
  const send = useSendHomework();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [due, setDue] = useState('');

  if (!account || !status?.is_active) return null;
  const active = students.filter((s) => s.status !== 'inactive');
  const everyone = active.length > 0 && picked.length === active.length;

  const submit = async () => {
    try {
      await send.mutateAsync(picked.map((id) => ({
        teacher_account_id: account.id, teacher_student_id: id, title: material.title,
        instructions: instructions.trim() || null, due_at: dueAtFromInput(due),
        tool_key: material.kind, score_id: material.id,
      })));
      toast({ title: 'Tarea mandada', description: picked.length === 1 ? 'Tu alumno ya la tiene.' : `La recibieron ${picked.length} alumnos.` });
      setOpen(false); setPicked([]); setInstructions(''); setDue('');
    } catch {
      toast({ title: 'No se pudo mandar la tarea', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' });
    }
  };

  return (
    <>
      {compact ? (
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={`Mandar ${material.title} como tarea`} title="Mandar como tarea">
          <Send className="w-4 h-4" />
        </Button>
      ) : (
        <Button variant="outline" className="gap-2" onClick={() => setOpen(true)}><Send className="w-4 h-4" /> Mandar como tarea</Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Mandar como tarea</DialogTitle>
            <DialogDescription>{material.title}</DialogDescription>
          </DialogHeader>
          {isLoading ? <p className="text-sm text-muted-foreground">Cargando tus alumnos…</p> : active.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Todavía no tienes alumnos en tu estudio.</p>
              <Button asChild><Link to="/estudio/alumnos">Invitar a un alumno</Link></Button>
            </div>
          ) : (
            <div className="space-y-4">
              <fieldset className="space-y-1">
                <legend className="text-sm font-medium mb-1">¿A quién?</legend>
                {active.length > 1 && (
                  <label className="flex items-center gap-3 py-2 text-sm font-medium cursor-pointer">
                    <Checkbox checked={everyone} onCheckedChange={() => setPicked(everyone ? [] : active.map((s) => s.id))} /> Todos mis alumnos
                  </label>
                )}
                <div className="max-h-48 overflow-y-auto">
                  {active.map((s) => (
                    <label key={s.id} className="flex items-center gap-3 py-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={picked.includes(s.id)}
                        onCheckedChange={() => setPicked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                      />
                      <span className="min-w-0 truncate">{s.full_name}</span>
                      {!s.student_user_id && <span className="ml-auto shrink-0 text-xs text-muted-foreground">La verá al unirse</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="hw-text">Qué tiene que practicar (opcional)</Label>
                <Textarea id="hw-text" rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Toca el coro a 70 BPM, cambiando de acorde sin parar." />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hw-due">Fecha límite (opcional)</Label>
                <Input id="hw-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
              </div>
              <Button className="w-full" onClick={submit} disabled={!picked.length || send.isPending}>
                {send.isPending ? 'Mandando…' : 'Mandar tarea'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
