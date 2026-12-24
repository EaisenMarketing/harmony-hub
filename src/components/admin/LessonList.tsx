import { CheckCircle2, Edit, VideoOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Tables } from '@/integrations/supabase/types';

type Lesson = Tables<'lessons'>;

export const videoCount = (lessons: Lesson[] | null | undefined) => {
  const total = lessons?.length ?? 0;
  if (!total) return '0 lecciones';
  return `${total} ${total === 1 ? 'lección' : 'lecciones'}, ${lessons!.filter((l) => l.video_url).length} con video`;
};

/** Lecciones de un módulo, con la marca de video y el botón para editarlas. */
export const LessonList = ({ lessons, onEdit }: { lessons: Lesson[]; onEdit: (lesson: Lesson) => void }) => (
  <ul className="mt-2 divide-y divide-border/50">
    {lessons.map((lesson) => (
      <li key={lesson.id} className="flex items-center gap-3 py-2 text-sm">
        <div className="min-w-0 flex-1">
          <p className="leading-snug">{lesson.title}</p>
          {lesson.video_url ? (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
              Con video{lesson.duration_minutes ? `, ${lesson.duration_minutes} min` : ''}
            </p>
          ) : (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              <VideoOff className="h-3.5 w-3.5" />
              Falta video
            </p>
          )}
        </div>
        <Button size="sm" variant="outline" className="shrink-0" onClick={() => onEdit(lesson)} aria-label={`Editar ${lesson.title}`}>
          <Edit className="mr-1 h-4 w-4" />
          Editar
        </Button>
      </li>
    ))}
  </ul>
);
