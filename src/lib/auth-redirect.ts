import { supabase } from '@/integrations/supabase/client';
import { isValidInstrument, type InstrumentSlug } from '@/lib/instrument-access';

const NEXT_KEY = 'acorde:next';
const NEXT_TTL = 2 * 24 * 3600 * 1000;
const NEXT_OK = /^\/(estudio|mi-estudio|invitacion\/[\w-]+|[\w-]+\/unirme)(\/[\w/-]*)?$/;

/**
 * Recuerda adónde iba la persona antes de entrar o registrarse: el maestro a su
 * estudio y el alumno a la invitación. Sobrevive a confirmar el correo en otra pestaña.
 */
export const saveNext = (path: string | null | undefined) => {
  if (!path || !NEXT_OK.test(path)) return;
  try { localStorage.setItem(NEXT_KEY, JSON.stringify({ path, t: Date.now() })); } catch { /* noop */ }
};

export const readNext = (): string | null => {
  try {
    const v = JSON.parse(localStorage.getItem(NEXT_KEY) ?? 'null');
    return v && Date.now() - v.t < NEXT_TTL && NEXT_OK.test(v.path) ? v.path : null;
  } catch { return null; }
};

export const clearNext = () => { try { localStorage.removeItem(NEXT_KEY); } catch { /* noop */ } };

/** Enlace del correo de confirmación; lleva el destino por si se abre en otro dispositivo. */
export const authCallbackUrl = () => {
  const next = readNext();
  return `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`;
};

const PENDING_KEY = 'acorde:pending-instrument';

export const savePendingInstrument = (slug: string | null | undefined) => {
  if (!slug) return;
  if (!isValidInstrument(slug)) return;
  try { sessionStorage.setItem(PENDING_KEY, slug); } catch { /* noop */ }
};

export const readPendingInstrument = (): InstrumentSlug | null => {
  try {
    const v = sessionStorage.getItem(PENDING_KEY);
    return isValidInstrument(v) ? v : null;
  } catch {
    return null;
  }
};

export const clearPendingInstrument = () => {
  try { sessionStorage.removeItem(PENDING_KEY); } catch { /* noop */ }
};

/**
 * Applies any pending instrument stored during signup to the user's profile
 * (only if they don't already have one). Returns the effective instrument.
 */
export const applyPendingInstrument = async (userId: string): Promise<InstrumentSlug | null> => {
  // Read current profile
  const { data: prof } = await supabase
    .from('profiles')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .select('primary_instrument' as any)
    .eq('user_id', userId)
    .maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const current = (prof as any)?.primary_instrument as string | null | undefined;
  if (isValidInstrument(current)) {
    clearPendingInstrument();
    return current;
  }

  const pending = readPendingInstrument();
  if (!pending) return null;

  const { error } = await supabase
    .from('profiles')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .update({ primary_instrument: pending, enabled_instruments: [pending] } as any)
    .eq('user_id', userId);
  if (error) return null;
  clearPendingInstrument();
  return pending;
};

export const resolveDestination = async (userId: string): Promise<string> => {
  const next = readNext();
  if (next) return next;

  const { data: roles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);
  const list = (roles ?? []).map((r) => r.role);
  if (list.includes('admin')) return '/admin';
  if (list.includes('instructor')) return '/instructor';

  // El maestro con estudio propio entra a su estudio.
  const { data: studio } = await supabase.from('teacher_accounts').select('id').eq('owner_user_id', userId).maybeSingle();
  if (studio) return '/estudio';

  // Sin membresía real (prueba/suscripción/estudio) el alumno NO entra al portal.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: entData, error: entError } = await (supabase as any).rpc(
    'current_entitlement',
    { _user_id: userId },
  );
  const ent = Array.isArray(entData) ? entData[0] : entData;
  const status = ent?.status as string | undefined;
  if (entError || !status || status === 'inactive') {
    // Su maestro ya lo invitó, aunque no haya abierto el enlace.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: invite } = await (supabase as any).rpc('my_pending_invite');
    if (invite) return `/invitacion/${invite}`;
    // Entró desde otro dispositivo: la cuenta recuerda para qué se registró (por ejemplo, abrir su estudio).
    const { data: { session } } = await supabase.auth.getSession();
    const intent = session?.user.user_metadata?.signup_next;
    return typeof intent === 'string' && NEXT_OK.test(intent) ? intent : '/empezar';
  }

  // Try to apply any pending instrument selection from the auth flow
  const instrument = await applyPendingInstrument(userId);
  if (instrument === 'production') return '/portal/produccion';
  return '/portal';
};
