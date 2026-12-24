import { supabase } from '@/integrations/supabase/client';

export interface HumanAnswer { id: string; keys: string[]; trap: string }

const FAIL: Record<string, string> = {
  human: 'No pudimos comprobar que eres una persona. Toca las teclas otra vez y envía de nuevo.',
  limit: 'Ya recibimos varios mensajes tuyos. Intenta más tarde.',
  invalid: 'Revisa tu nombre, tu correo y tu mensaje.',
};

/** Envía un mensaje sin sesión. El servidor comprueba la prueba de humano. Devuelve null si salió bien. */
export const sendContact = async (
  form: { full_name: string; email: string; message: string; phone?: string; source: string }, human: HumanAnswer,
): Promise<string | null> => {
  const { data, error } = await supabase.rpc('submit_contact', {
    _check: human.id, _keys: human.keys, _trap: human.trap,
    _full_name: form.full_name, _email: form.email, _message: form.message, _phone: form.phone, _source: form.source,
  });
  if (error) return 'No pudimos enviar tu mensaje. Revisa tu conexión e intenta de nuevo.';
  return data === 'ok' ? null : FAIL[data] ?? FAIL.invalid;
};
