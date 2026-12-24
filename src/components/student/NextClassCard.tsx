import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { UpcomingClass } from '@/hooks/useStudentData';
import { LiveClassListItem } from './LiveClassListItem';

export const NextClassCard = ({ classes, isLoading }: { classes: UpcomingClass[]; isLoading: boolean }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
      <CardTitle className="text-lg">Tus próximas clases</CardTitle>
      <Link to="/portal/calendario" className="py-2 text-sm font-semibold text-primary">Ver calendario</Link>
    </CardHeader>
    <CardContent className="grid gap-3 lg:grid-cols-2">
      {isLoading ? <div className="h-24 animate-pulse rounded-xl bg-muted" />
        : classes.length ? classes.slice(0, 2).map((c) => <LiveClassListItem key={c.id} liveClass={c} />)
        : <p className="text-sm text-muted-foreground">Todavía no hay clases programadas de tu instrumento.</p>}
    </CardContent>
  </Card>
);
