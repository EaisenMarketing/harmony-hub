import { supabase } from '@/integrations/supabase/client';

export interface HumanAnswer { id: string; keys: string[]; trap: string; /** Cuándo llegó la prueba. */ since: number }

export const NEED_KEYS = 'Antes de enviar, toca las tres teclas de piano.';
const FAIL: Record<string, string> = {
  human: 'No pudimos comprobar que eres una persona. Toca las teclas otra vez y envía de nuevo.',
  limit: 'Ya recibimos varios envíos tuyos. Intenta más tarde.',
  invalid: 'Revisa que tus datos estén completos y tu correo bien escrito.',
};

/** Los formularios sin sesión entran por aquí: el servidor comprueba la prueba de humano. Devuelven null si salió bien. */
const result = async (human: HumanAnswer, call: () => PromiseLike<{ data: string | null; error: unknown }>): Promise<string | null> => {
  // El servidor rechaza lo enviado en menos de 2 segundos: a quien toca muy rápido lo esperamos aquí.
  const early = human.since + 2300 - performance.now();
  if (early > 0) await new Promise((r) => setTimeout(r, early));
  const { data, error } = await call();
  if (error) return 'No pudimos enviarlo. Revisa tu conexión e intenta de nuevo.';
  return data === 'ok' ? null : FAIL[data ?? ''] ?? FAIL.invalid;
};
const proof = (h: HumanAnswer) => ({ _check: h.id, _keys: h.keys, _trap: h.trap });
const opt = (text?: string | null) => text?.trim() || undefined;

export const sendContact = (
  f: { full_name: string; email: string; message: string; phone?: string; source: string }, human: HumanAnswer,
) => result(human, () => supabase.rpc('submit_contact', {
  ...proof(human), _full_name: f.full_name, _email: f.email, _message: f.message, _phone: opt(f.phone), _source: f.source,
}));

export const sendTeacherApplication = (
  f: {
    full_name: string; email: string; phone: string; instrument: string; years_experience: number; bio: string;
    presentation_video_url: string; sample_class_url: string; availability: string; timezone: string;
  }, human: HumanAnswer,
) => result(human, () => supabase.rpc('submit_teacher_application', {
  ...proof(human), _full_name: f.full_name, _email: f.email, _phone: opt(f.phone), _instrument: f.instrument, _years: f.years_experience,
  _bio: f.bio, _video_url: opt(f.presentation_video_url), _class_url: opt(f.sample_class_url), _availability: opt(f.availability), _timezone: f.timezone,
}));

export const sendMaterialLead = (
  materialId: string, f: { full_name: string; email: string; phone: string; instagram_handle: string }, human: HumanAnswer,
) => result(human, () => supabase.rpc('submit_material_lead', {
  ...proof(human), _material_id: materialId, _full_name: f.full_name, _email: f.email, _phone: opt(f.phone), _instagram: opt(f.instagram_handle),
}));

export const sendStudioLead = (
  inviteCode: string, f: { full_name: string; email: string; phone: string; message: string; instrument?: string | null }, human: HumanAnswer,
) => result(human, () => supabase.rpc('submit_studio_lead', {
  ...proof(human), _invite_code: inviteCode, _full_name: f.full_name, _email: f.email, _phone: opt(f.phone), _instrument: opt(f.instrument), _message: opt(f.message),
}));
