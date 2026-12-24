import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useMyStudioAssignments, useMyStudioMembership } from '@/hooks/useTeacherStudio';

/** Lleva al alumno de un estudio a las clases y tareas de su maestro. */
export const MyTeacherBanner = () => {
  const { data: membership } = useMyStudioMembership();
  const { data: tasks = [] } = useMyStudioAssignments();
  if (!membership?.studio) return null;
  const pending = tasks.filter((t) => t.status === 'pending').length;

  return (
    <Card className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
      <ClipboardList className="w-5 h-5 text-primary shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground truncate">{membership.studio.studio_name}</p>
        <p className="text-sm text-muted-foreground">
          {pending ? `Tienes ${pending} ${pending === 1 ? 'tarea pendiente' : 'tareas pendientes'} de tu maestro.` : 'No tienes tareas pendientes de tu maestro.'}
        </p>
      </div>
      <Button asChild><Link to="/mi-estudio">Ver clases y tareas</Link></Button>
    </Card>
  );
};
