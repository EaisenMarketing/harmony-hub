import { format, parseISO, subDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');

/** Días seguidos con actividad. Si hoy aún no hay nada, la racha de ayer sigue viva. */
export const streakFrom = (days: Iterable<string>, today = new Date()): number => {
  const active = new Set(days);
  let day = active.has(dayKey(today)) ? today : subDays(today, 1);
  let streak = 0;
  while (active.has(dayKey(day))) {
    streak++;
    day = subDays(day, 1);
  }
  return streak;
};

/** Racha y minutos reales: prácticas registradas y lecciones vistas. */
export const fetchActivity = async (userId: string) => {
  const [practice, lessons] = await Promise.all([
    supabase.from('practice_sessions').select('date, duration_minutes').eq('user_id', userId),
    supabase.from('user_progress').select('last_watched_at').eq('user_id', userId).not('last_watched_at', 'is', null),
  ]);
  if (practice.error) throw practice.error;
  if (lessons.error) throw lessons.error;
  return {
    practiceMinutes: practice.data.reduce((sum, p) => sum + (p.duration_minutes ?? 0), 0),
    streak: streakFrom([
      ...practice.data.map((p) => p.date),
      ...lessons.data.map((l) => dayKey(parseISO(l.last_watched_at!))),
    ]),
  };
};
