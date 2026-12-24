import { useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useClassRecordings, useUpcomingClasses } from '@/hooks/useStudentData';
import { externalUrl } from '@/lib/external-url';
import { LiveClassListItem } from './LiveClassListItem';

export const CalendarSection = () => {
  const [month, setMonth] = useState(new Date());
  const [selected, setSelected] = useState<Date | null>(null);
  const { data: classes = [], isLoading } = useUpcomingClasses();
  const { data: recordings = [] } = useClassRecordings();

  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const on = (d: Date) => classes.filter((c) => isSameDay(new Date(c.scheduled_at), d));
  const list = selected ? on(selected) : classes;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Clases en vivo</h1>
        <p className="text-muted-foreground mt-1">Aparta tu lugar y entra por Zoom desde aquí. Las horas están en tu zona horaria.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg first-letter:uppercase">{format(month, 'MMMM yyyy', { locale: es })}</CardTitle>
            <div className="flex">
              <Button variant="ghost" size="icon" aria-label="Mes anterior" onClick={() => setMonth(subMonths(month, 1))}><ChevronLeft className="w-5 h-5" /></Button>
              <Button variant="ghost" size="icon" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="w-5 h-5" /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-1">
              {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((d) => <div key={d} className="py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((d, i) => {
                const has = on(d).length > 0;
                const active = !!selected && isSameDay(d, selected);
                return (
                  <button
                    key={d.toISOString()}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${format(d, "d 'de' MMMM", { locale: es })}${has ? ', con clase' : ''}`}
                    onClick={() => setSelected(active ? null : d)}
                    style={i === 0 ? { gridColumnStart: d.getDay() + 1 } : undefined}
                    className={cn(
                      'h-11 rounded-lg text-sm flex flex-col items-center justify-center gap-0.5 transition-colors active:bg-muted',
                      isToday(d) && 'font-bold text-primary',
                      active && 'bg-primary text-primary-foreground active:bg-primary',
                    )}
                  >
                    {format(d, 'd')}
                    <span className={cn('w-1.5 h-1.5 rounded-full', has && (active ? 'bg-primary-foreground' : 'bg-primary'))} />
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">{selected ? format(selected, "d 'de' MMMM", { locale: es }) : 'Próximas clases'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? <div className="h-24 bg-muted animate-pulse rounded-xl" />
              : list.length ? list.map((c) => <LiveClassListItem key={c.id} liveClass={c} />)
              : <p className="text-sm text-muted-foreground py-4">{selected ? 'No hay clases este día.' : 'Todavía no hay clases programadas de tu instrumento. En cuanto se publique una, aparece aquí.'}</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-lg">Grabaciones</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {recordings.length ? recordings.map((r) => (
            <a key={r.id} href={externalUrl(r.recording_url) ?? undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-xl bg-muted/60 p-4 active:bg-muted">
              <span className="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0"><Play className="w-5 h-5" /></span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">{r.title}</span>
                <span className="block text-sm text-muted-foreground">{format(new Date(r.scheduled_at), "d 'de' MMMM yyyy", { locale: es })}</span>
              </span>
            </a>
          )) : <p className="text-sm text-muted-foreground py-2">Cuando tu maestro suba la grabación de una clase, la ves aquí mientras tu plan esté activo.</p>}
        </CardContent>
      </Card>
    </div>
  );
};
