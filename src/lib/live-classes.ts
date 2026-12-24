import type { Tables } from '@/integrations/supabase/types';

/** Clase en vivo como la ve quien la administra (vista live_classes_with_zoom). */
export type ManagedLiveClass = Tables<'live_classes'> & { registered_count: number };

/** Nombres públicos de los planes para el valor guardado en live_classes.required_plan. */
export const CLASS_PLANS = [
  { value: 'basic', label: 'Todos los planes' },
  { value: 'standard', label: 'Pro y Premium' },
  { value: 'pro', label: 'Solo Premium' },
];
export const classPlanLabel = (v?: string | null) => CLASS_PLANS.find((p) => p.value === v)?.label ?? 'Todos los planes';

export const REPEAT_WEEKS = [
  { value: '1', label: 'No, solo esta vez' },
  { value: '4', label: 'Cada semana, 4 clases' },
  { value: '8', label: 'Cada semana, 8 clases' },
  { value: '12', label: 'Cada semana, 12 clases' },
];

/** La misma hora local cada semana, también cuando cambia el horario de verano. */
export const weeklyDates = (first: string, weeks: number) =>
  Array.from({ length: weeks }, (_, i) => {
    const d = new Date(first);
    d.setDate(d.getDate() + i * 7);
    return d.toISOString();
  });
