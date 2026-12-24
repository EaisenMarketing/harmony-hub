import { lazy, Suspense } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HomeworkStatus } from '@/components/studio/StudentHomework';
import { useAuth } from '@/contexts/AuthContext';
import { useHomework } from '@/hooks/useTeacherStudio';
import { Seo } from '@/lib/seo';

const ChartWorkspace = lazy(() => import('@/components/chart/ChartWorkspace').then((m) => ({ default: m.ChartWorkspace })));
const ScoreViewer = lazy(() => import('@/components/score/ScoreViewer').then((m) => ({ default: m.ScoreViewer })));

const Spinner = () => <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mt-24" />;

/** El chart o la partitura que mandó el maestro, para verlo y practicarlo. */
const HomeworkPage = () => {
  const { id } = useParams();
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const { data, isLoading, isError, refetch } = useHomework(id);

  if (!loading && !user) return <Navigate to={`/auth?next=${encodeURIComponent(pathname)}`} replace />;

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Tarea" description="Tarea de tu maestro." path={pathname} noindex />
      <main className="max-w-5xl mx-auto p-4 md:p-8 space-y-5">
        <Button variant="ghost" size="sm" className="gap-2 -ml-3" asChild>
          <Link to="/mi-estudio"><ArrowLeft className="w-4 h-4" /> Mis tareas</Link>
        </Button>
        {loading || isLoading ? <Spinner /> : !data ? (
          <div className="text-center py-20 space-y-3">
            <h1 className="text-xl font-semibold text-foreground">{isError ? 'No pudimos abrir la tarea' : 'Esta tarea ya no existe'}</h1>
            {isError
              ? <Button variant="outline" onClick={() => refetch()}>Reintentar</Button>
              : <p className="text-muted-foreground">Puede que tu maestro la haya borrado.</p>}
          </div>
        ) : (
          <>
            <header className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">{data.task.title}</h1>
              {data.task.instructions && <p className="text-foreground/80 whitespace-pre-line max-w-prose">{data.task.instructions}</p>}
              <HomeworkStatus task={data.task} />
            </header>
            <Suspense fallback={<Spinner />}>
              {data.chart ? (
                <ChartWorkspace
                  initial={data.chart} readOnly version={data.chart.words.length ? 'vocal' : 'chart'}
                  defaultClef={data.instrument === 'bass' ? 'bass' : 'treble'}
                />
              ) : data.score ? <ScoreViewer doc={data.score} /> : (
                <p className="text-muted-foreground">Tu maestro ya quitó este material. Pídele que lo mande otra vez.</p>
              )}
            </Suspense>
          </>
        )}
      </main>
    </div>
  );
};

export default HomeworkPage;
