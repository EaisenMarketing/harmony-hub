// Planes de suscripción B2B para maestros (independientes de los planes de alumno).
export type TeacherPlanId = 'starter' | 'pro' | 'academy';

export interface TeacherPlanInfo {
  id: TeacherPlanId;
  label: string;
  price: number; // USD / mes
  seats: number;
  tagline: string;
  features: string[];
  highlight?: boolean;
}

export const TEACHER_PLANS: TeacherPlanInfo[] = [
  {
    id: 'starter',
    label: 'Starter',
    price: 39,
    seats: 10,
    tagline: 'Para maestros que empiezan a digitalizar sus clases.',
    features: [
      'Hasta 10 alumnos activos',
    ],
  },
  {
    id: 'pro',
    label: 'Pro',
    price: 89,
    seats: 40,
    tagline: 'El favorito de maestros con agenda llena.',
    features: [
      'Hasta 40 alumnos activos',
      'Soporte prioritario',
    ],
    highlight: true,
  },
  {
    id: 'academy',
    label: 'Academia',
    price: 199,
    seats: 250,
    tagline: 'Para escuelas y estudios con varios grupos.',
    features: [
      'Hasta 250 alumnos activos',
      'Soporte prioritario',
      'Acompañamiento en la puesta en marcha',
    ],
  },
];

/** Lo que incluyen todos los planes: solo cambia el número de alumnos. */
export const TEACHER_PLAN_COMMON = [
  'Cursos y lecciones ilimitadas',
  'Clases en vivo, tareas y avance por alumno',
  'Charts, partituras y toda la IA, para ti y tus alumnos',
  'Página pública e invitaciones con enlace',
];

export const TEACHER_PLAN_MAP: Record<TeacherPlanId, TeacherPlanInfo> =
  Object.fromEntries(TEACHER_PLANS.map((p) => [p.id, p])) as Record<TeacherPlanId, TeacherPlanInfo>;

export const TEACHER_STATUS_LABEL: Record<string, string> = {
  trial: 'Prueba',
  active: 'Activo',
  suspended: 'Suspendido',
  canceled: 'Cancelado',
};

export const TEACHER_STUDENT_STATUS_LABEL: Record<string, string> = {
  invited: 'Invitado',
  active: 'Activo',
  inactive: 'Inactivo',
};

export const studioInviteUrl = (code: string) =>
  `${window.location.origin}/invitacion/${code}`;

/** URL pública del estudio (landing de captación): acordelive.com/mi-academia */
export const studioPublicUrl = (slugOrCode: string) =>
  `${window.location.origin}/${slugOrCode}`;

/** URL para que un alumno se una directo al estudio. */
export const studioJoinUrl = (account: { public_slug?: string | null; invite_code: string }) =>
  account.public_slug
    ? `${window.location.origin}/${account.public_slug}/unirme`
    : `${window.location.origin}/invitacion/${account.invite_code}`;

/** URL de captación de prospectos (redes sociales). */
export const studioLeadsUrl = (account: { public_slug?: string | null; invite_code: string }) =>
  account.public_slug
    ? `${window.location.origin}/${account.public_slug}`
    : `${window.location.origin}/clases/${account.invite_code}`;
