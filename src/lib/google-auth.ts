import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';

// El intermediario de Lovable (/~oauth) solo existe en sus dominios. En acordelive.com (Vercel)
// se usa el acceso nativo del backend, que requiere credenciales de Google propias.
const onLovable = () => /(^|\.)(lovable\.app|lovableproject\.com|lovable\.dev)$/.test(window.location.hostname);

export async function signInWithGoogle(): Promise<{ error?: Error | null; redirected?: boolean }> {
  const redirectTo = `${window.location.origin}/auth/callback`;
  if (onLovable()) {
    return lovable.auth.signInWithOAuth('google', { redirect_uri: redirectTo, extraParams: { prompt: 'select_account' } });
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' }, skipBrowserRedirect: true },
  });
  if (error) return { error };
  // Sin credenciales el backend responde 400 con un JSON: mejor avisar aquí que mostrar esa página.
  const probe = await fetch(data.url, { redirect: 'manual' }).catch(() => null);
  if (probe && probe.type !== 'opaqueredirect' && !probe.ok) {
    return { error: new Error('El acceso con Google no está disponible ahora. Entra con tu email y contraseña.') };
  }
  window.location.assign(data.url);
  return { redirected: true };
}
