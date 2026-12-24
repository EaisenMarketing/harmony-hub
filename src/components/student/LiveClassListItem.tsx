import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRegisterForClass, type UpcomingClass } from '@/hooks/useStudentData';
import { formatClassHours } from '@/lib/schedule';
import { instrumentLabel } from '@/lib/instruments';
import { classPlanLabel } from '@/lib/live-classes';

/** Una clase en vivo: cuándo es y lo que el alumno puede hacer con ella. */
export const LiveClassListItem = ({ liveClass: c }: { liveClass: UpcomingClass }) => {
  const register = useRegisterForClass();
  const date = new Date(c.scheduled_at);
  const full = c.max_attendees !== null && c.registeredCount >= c.max_attendees;

  const action = c.isRegistered && c.canJoin ? (
    c.zoom_join_url ? (
      <Button size="sm" asChild>
        <a href={c.zoom_join_url} target="_blank" rel="noopener noreferrer"><Video className="w-4 h-4" /> Entrar a la clase</a>
      </Button>
    ) : <p className="text-sm text-muted-foreground">Ya tienes tu lugar. El enlace de Zoom aparecerá aquí.</p>
  ) : !c.canJoin ? (
    <Button size="sm" variant="outline" asChild><Link to="/portal/pagos">Ver planes: {classPlanLabel(c.required_plan)}</Link></Button>
  ) : full ? (
    <p className="text-sm font-medium text-destructive">Clase llena</p>
  ) : (
    <Button size="sm" disabled={register.isPending} onClick={() => register.mutate(c.id)}>Apartar mi lugar</Button>
  );

  return (
    <div className="flex items-start gap-4 rounded-xl bg-muted/60 p-4">
      <div className="w-14 h-14 rounded-xl bg-primary/10 flex flex-col items-center justify-center text-primary shrink-0">
        <span className="text-lg font-bold leading-none">{format(date, 'd')}</span>
        <span className="text-xs mt-1">{format(date, 'MMM', { locale: es })}</span>
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <h3 className="font-semibold text-foreground leading-snug">{c.title}</h3>
        <p className="text-sm text-muted-foreground">{formatClassHours(c.scheduled_at)}{c.duration_minutes ? `, ${c.duration_minutes} min` : ''}</p>
        <p className="text-sm text-muted-foreground">
          {[instrumentLabel(c.instrument), c.max_attendees ? `${c.registeredCount} de ${c.max_attendees} lugares` : ''].filter(Boolean).join(', ')}
        </p>
        <div className="pt-2">{action}</div>
      </div>
    </div>
  );
};
