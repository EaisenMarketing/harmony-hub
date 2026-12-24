// Tareas del maestro: tipos, etiquetas y fechas compartidas entre el estudio y el alumno.
export type MaterialKind = 'chart' | 'score';

export const HOMEWORK_TOOLS = [
  { key: 'practice_coach', label: 'Coach de práctica IA' },
  { key: 'ear_trainer', label: 'Entrenador de oído IA' },
  { key: 'metronome', label: 'Metrónomo / Afinador' },
  { key: 'chord_creator', label: 'Creador de acordes' },
  { key: 'song_analyzer', label: 'Analizador de canciones' },
  { key: 'practice_feedback', label: 'Feedback de práctica IA' },
];

const KIND_LABEL: Record<string, string> = {
  chart: 'Chart', score: 'Partitura', live_class: 'Clase en vivo', material: 'Material',
};

export const isMaterialKind = (k: string | null): k is MaterialKind => k === 'chart' || k === 'score';

export const homeworkKindLabel = (k: string | null) => (k && KIND_LABEL[k]) || 'Tarea';

export const homeworkToolLabel = (k: string | null) => HOMEWORK_TOOLS.find((t) => t.key === k)?.label ?? null;

/** Fin del día elegido en la hora local: guardarlo en UTC lo mostraba un día antes en América. */
export const dueAtFromInput = (day: string) => (day ? new Date(`${day}T23:59:00`).toISOString() : null);
