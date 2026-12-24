import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useUserInstrument } from '@/hooks/useUserInstrument';
import { sendSystemEmail } from '@/lib/system-email';
import { supabase } from '@/integrations/supabase/client';
import { fetchActivity } from '@/lib/streak';
import { useAuth } from '@/contexts/AuthContext';

export interface CourseWithProgress {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  instrument: string;
  level: string;
  duration_hours: number | null;
  progress: number;
  completedLessons: number;
  totalLessons: number;
}

export interface UpcomingClass {
  id: string;
  title: string;
  description: string | null;
  scheduled_at: string;
  duration_minutes: number | null;
  instrument: string | null;
  max_attendees: number | null;
  zoom_join_url: string | null;
  required_plan: string | null;
  isRegistered: boolean;
  registeredCount: number;
  /** Su plan y su instrumento incluyen esta clase. */
  canJoin: boolean;
}

type LiveClassRow = Omit<UpcomingClass, 'isRegistered' | 'registeredCount' | 'canJoin'> & {
  is_registered: boolean; registered_count: number; can_join: boolean; recording_url: string | null;
};

const liveClassesView = () => supabase.from('live_classes_with_zoom' as never).select('*');

export interface AvailableCourse {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  instrument: string;
  level: string;
  duration_hours: number | null;
  required_plan: string | null;
}

export const useStudentProfile = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['student-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

export const useStudentCourses = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['student-courses', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get user's primary instrument
      const { data: prof } = await supabase
        .from('profiles')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .select('primary_instrument' as any)
        .eq('user_id', user.id)
        .maybeSingle();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const primary = (prof as any)?.primary_instrument as string | null;

      // Get all published courses
      let query = supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          thumbnail_url,
          instrument,
          level,
          duration_hours,
          required_plan
        `)
        .eq('is_published', true);

      // Filter by user's instrument
      if (primary) {
        query = query.eq('instrument', primary as 'guitar' | 'piano' | 'drums');
      } else {
        // No instrument yet → no courses visible
        return [];
      }

      const { data: courses, error: coursesError } = await query;

      if (coursesError) throw coursesError;

      // Get user progress
      const { data: progress, error: progressError } = await supabase
        .from('user_progress')
        .select('lesson_id, completed, progress_percent')
        .eq('user_id', user.id);

      if (progressError) throw progressError;

      // Get lessons count per course
      const { data: modules, error: modulesError } = await supabase
        .from('course_modules')
        .select(`
          course_id,
          lessons (id)
        `);

      if (modulesError) throw modulesError;

      // Calculate progress for each course
      const coursesWithProgress: CourseWithProgress[] = courses?.map(course => {
        const courseModules = modules?.filter(m => m.course_id === course.id) || [];
        const lessonIds = courseModules.flatMap(m => m.lessons?.map((l: { id: string }) => l.id) || []);
        const totalLessons = lessonIds.length;

        const userLessonProgress = progress?.filter(p => lessonIds.includes(p.lesson_id)) || [];
        const completedLessons = userLessonProgress.filter(p => p.completed).length;
        const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

        return {
          ...course,
          progress: progressPercent,
          completedLessons,
          totalLessons,
        };
      }) || [];

      return coursesWithProgress;
    },
    enabled: !!user?.id,
  });
};


export const useUpcomingClasses = () => {
  const { user } = useAuth();
  const { data: ins } = useUserInstrument();

  return useQuery({
    queryKey: ['upcoming-classes', user?.id, ins?.instrument],
    queryFn: async () => {
      if (!user?.id) return [];

      // El enlace de Zoom solo viene en las clases a las que está inscrito con un plan vigente.
      const { data, error } = await liveClassesView()
        .gte('scheduled_at', new Date(Date.now() - 2 * 3600_000).toISOString())
        .order('scheduled_at', { ascending: true })
        .limit(40);
      if (error) throw error;

      return (data as unknown as LiveClassRow[])
        .filter((c) => new Date(c.scheduled_at).getTime() + (c.duration_minutes ?? 60) * 60_000 > Date.now())
        // Solo las de su instrumento; sin instrumento (administración) se ven todas.
        .filter((c) => c.is_registered || !c.instrument || !ins?.instrument || c.instrument === ins.instrument)
        .map((c): UpcomingClass => ({ ...c, isRegistered: c.is_registered, registeredCount: c.registered_count, canJoin: c.can_join }));
    },
    enabled: !!user?.id && !!ins,
  });
};

/** Clases pasadas con grabación, de su instrumento y su plan. */
export const useClassRecordings = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['class-recordings', user?.id],
    queryFn: async () => {
      const { data, error } = await liveClassesView()
        .not('recording_url', 'is', null).eq('can_join', true)
        .lte('scheduled_at', new Date().toISOString())
        .order('scheduled_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data as unknown as LiveClassRow[];
    },
    enabled: !!user?.id,
  });
};

export const useStudentStats = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['student-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) return { completedLessons: 0, totalHours: 0, certificates: 0, streak: 0 };

      const { data: progress, error } = await supabase
        .from('user_progress')
        .select('completed, lesson_id')
        .eq('user_id', user.id);

      if (error) throw error;

      const completedLessons = progress?.filter(p => p.completed).length || 0;
      // Práctica registrada más ~15 min por lección completada.
      const { practiceMinutes, streak } = await fetchActivity(user.id);
      const totalHours = Math.round((practiceMinutes + completedLessons * 15) / 6) / 10;

      const { count: certificates } = await supabase
        .from('certificates')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id);

      return {
        completedLessons,
        totalHours,
        certificates: certificates ?? 0,
        streak,
      };
    },
    enabled: !!user?.id,
  });
};

export const useAvailableCourses = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['available-courses', user?.id],
    queryFn: async () => {
      let primary: string | null = null;
      if (user?.id) {
        const { data: prof } = await supabase
          .from('profiles')
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .select('primary_instrument' as any)
          .eq('user_id', user.id)
          .maybeSingle();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        primary = (prof as any)?.primary_instrument ?? null;
      }

      let query = supabase
        .from('courses')
        .select(`
          id,
          title,
          description,
          thumbnail_url,
          instrument,
          level,
          duration_hours,
          required_plan
        `)
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (primary) {
        query = query.eq('instrument', primary as 'guitar' | 'piano' | 'drums');
      } else {
        return [] as AvailableCourse[];
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as AvailableCourse[];
    },
  });
};


export const useRegisterForClass = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (classId: string) => {
      const { error } = await supabase.from('live_class_registrations').insert({ user_id: user!.id, live_class_id: classId });
      if (error) throw error;
      sendSystemEmail('class_registered', { classId });
    },
    onSuccess: () => toast({ title: 'Lugar apartado', description: 'Entra por Zoom desde aquí el día de la clase.' }),
    onError: (e: Error) => toast({ title: 'No pudimos apartar tu lugar', description: e.message, variant: 'destructive' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['upcoming-classes'] }),
  });
};
