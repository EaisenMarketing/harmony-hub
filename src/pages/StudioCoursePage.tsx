import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedVideoPlayer } from '@/components/student/ProtectedVideoPlayer';
import {
  useMyStudioCourses, useMyStudioMembership, useMyStudioProgress, useToggleStudioLesson, type StudioLesson,
} from '@/hooks/useTeacherStudio';
import { externalUrl, videoEmbedUrl } from '@/lib/external-url';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Seo } from '@/lib/seo';

const LessonVideo = ({ lesson }: { lesson: StudioLesson }) => {
  const embed = videoEmbedUrl(lesson.video_url);
  const url = externalUrl(lesson.video_url);
  if (embed) {
    return (
      <iframe
        src={embed} title={lesson.title} allowFullScreen
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        className="aspect-video w-full rounded-lg bg-black"
      />
    );
  }
  if (!url) return null;
  if (url.includes('/course-content/') || /\.(mp4|webm|mov)(\?|$)/i.test(url)) {
    return <ProtectedVideoPlayer videoUrl={url} lessonId={lesson.id} isLocked={false} requiredPlan="" currentPlan="" />;
  }
  return (
    <Button asChild variant="outline">
      <a href={url} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4 mr-2" />Ver el video</a>
    </Button>
  );
};

/** El alumno ve un curso de su maestro: lecciones, video, material y avance. */
const StudioCoursePage = () => {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const { data: membership, isLoading } = useMyStudioMembership();
  const accountId = membership?.studio?.id;
  const { data: courses, isLoading: loadingCourses } = useMyStudioCourses(accountId);
  const { data: progress = [] } = useMyStudioProgress(accountId);
  const toggle = useToggleStudioLesson();
  const [picked, setPicked] = useState<string | null>(null);

  if (loading || isLoading || loadingCourses) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }
  if (!user) return <Navigate to="/auth" replace state={{ from: '/mi-estudio' }} />;
  const course = courses?.find((c) => c.id === id);
  if (!course || !membership?.studio?.is_active) return <Navigate to="/mi-estudio" replace />;

  const lessons = [...course.teacher_lessons].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  const done = new Set(progress.filter((p) => p.completed).map((p) => p.teacher_lesson_id));
  const lesson = lessons.find((l) => l.id === picked) ?? lessons.find((l) => !done.has(l.id)) ?? lessons[0];
  const next = lesson && lessons[lessons.indexOf(lesson) + 1];
  const attachment = externalUrl(lesson?.attachment_url);
  const isDone = !!lesson && done.has(lesson.id);

  const mark = () => {
    setPicked(lesson.id); // al marcarla no saltamos solos a otra lección
    toggle.mutate({ accountId: accountId!, lessonId: lesson.id, completed: !isDone }, {
      onError: () => toast({ title: 'No se pudo guardar tu avance', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' }),
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title={`${course.title} | Acorde Live`} description="Curso de tu maestro." noindex />
      <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-6" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <header className="space-y-2">
          <Button variant="ghost" size="sm" asChild className="-ml-3">
            <Link to="/mi-estudio"><ArrowLeft className="w-4 h-4 mr-1" />{membership.studio.studio_name}</Link>
          </Button>
          <h1 className="text-2xl font-bold text-foreground">{course.title}</h1>
          {course.description && <p className="max-w-prose text-muted-foreground">{course.description}</p>}
          {lessons.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {lessons.filter((l) => done.has(l.id)).length} de {lessons.length} lecciones terminadas
            </p>
          )}
        </header>

        {!lesson ? (
          <p className="text-muted-foreground">Tu maestro todavía no sube lecciones a este curso.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
            <article className="min-w-0 space-y-4">
              <LessonVideo key={lesson.id} lesson={lesson} />
              <h2 className="text-xl font-semibold text-foreground">{lesson.title}</h2>
              {lesson.description && <p className="max-w-prose whitespace-pre-line text-muted-foreground">{lesson.description}</p>}
              <div className="flex flex-wrap gap-2">
                <Button onClick={mark} disabled={toggle.isPending} variant={isDone ? 'outline' : 'default'}>
                  {isDone ? 'Marcar como pendiente' : 'Marcar como terminada'}
                </Button>
                {next && <Button variant="outline" onClick={() => setPicked(next.id)}>Siguiente lección</Button>}
                {attachment && (
                  <Button variant="outline" asChild>
                    <a href={attachment} target="_blank" rel="noreferrer"><Paperclip className="w-4 h-4 mr-2" />Abrir material</a>
                  </Button>
                )}
              </div>
            </article>
            <nav aria-label="Lecciones">
              <ol className="space-y-1">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <button
                      type="button" onClick={() => setPicked(l.id)} aria-current={l.id === lesson.id ? 'true' : undefined}
                      className={cn('flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                        l.id === lesson.id ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground')}
                    >
                      {done.has(l.id)
                        ? <CheckCircle2 className="w-5 h-5 shrink-0 text-primary" aria-label="Terminada" />
                        : <span className="w-5 shrink-0 text-center tabular-nums">{i + 1}</span>}
                      <span className="min-w-0 flex-1">{l.title}</span>
                      {l.duration_minutes > 0 && <span className="shrink-0 text-xs">{l.duration_minutes} min</span>}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioCoursePage;
