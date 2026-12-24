export type PostTag = 'general' | 'progress' | 'question' | 'cover' | 'tip' | 'announcement';

export const TAGS: { id: PostTag; label: string; color: string }[] = [
  { id: 'announcement', label: 'Avisos', color: 'bg-primary/15 text-primary' },
  { id: 'general', label: 'General', color: 'bg-muted text-muted-foreground' },
  { id: 'progress', label: 'Avances', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  { id: 'question', label: 'Preguntas', color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400' },
  { id: 'cover', label: 'Covers', color: 'bg-purple-500/15 text-purple-700 dark:text-purple-400' },
  { id: 'tip', label: 'Consejos', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
];

/** Los mismos cortes que community_level() en la base de datos, que es quien decide el nivel. */
export const LEVELS = [
  { name: 'Primera nota', from: 0 },
  { name: 'Buen oído', from: 10 },
  { name: 'Con ritmo', from: 30 },
  { name: 'Melodía', from: 70 },
  { name: 'Armonía', from: 150 },
  { name: 'Ensamble', from: 300 },
  { name: 'Escenario', from: 600 },
  { name: 'Solista', from: 1200 },
  { name: 'Virtuoso', from: 2400 },
];

export const POINT_RULES: [string, number, string?][] = [
  ['Publicar', 5, 'hasta 3 al día'],
  ['Completar una lección', 5],
  ['Comentar la publicación de otro alumno', 2, 'hasta 10 al día'],
  ['Recibir un me gusta', 2],
];

export const levelName = (level: number) => LEVELS[level - 1]?.name ?? '';

/** Cuánto falta para el nivel siguiente. */
export const levelProgress = (points: number, level: number) => {
  const from = LEVELS[level - 1]?.from ?? 0;
  const next = LEVELS[level]?.from;
  return next === undefined ? { left: 0, percent: 100 } : { left: next - points, percent: ((points - from) / (next - from)) * 100 };
};

const YOUTUBE = /(?:youtube\.com\/(?:watch\?(?:[^\s]*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/;
export const youtubeId = (text: string) => text.match(YOUTUBE)?.[1] ?? null;
