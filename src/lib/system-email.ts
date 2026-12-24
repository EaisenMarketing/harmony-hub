import { supabase } from '@/integrations/supabase/client';

/** Pide un correo de la plataforma. El servidor comprueba que toca y no lo repite; si falla, no molesta a nadie. */
export const sendSystemEmail = (
  template: 'welcome' | 'trial_started' | 'class_registered' | 'practice_submitted' | 'practice_reviewed' | 'certificate_issued' | 'question_submitted' | 'question_answered',
  data: Record<string, string> = {},
) => {
  supabase.functions.invoke('send-system-email', { body: { template, data } })
    .then(({ error }) => { if (error) console.warn('Correo no enviado:', template, error.message); });
};
