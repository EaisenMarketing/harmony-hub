import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { resolveDestination } from '@/lib/auth-redirect';
import logo from '@/assets/logo.webp';

const ResetPassword = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'checking' | 'ready' | 'expired'>('checking');
  const [email, setEmail] = useState('');
  const [resent, setResent] = useState(false);
  // Enlace propio (maestro recién aprobado): trae token_hash en vez de la sesión en el hash.
  const [tokenHash] = useState(() => new URLSearchParams(window.location.search).get('token_hash'));
  const ready = status === 'ready';

  useEffect(() => {
    if (tokenHash) {
      // Se canjea antes de mirar la sesión: si hay otra cuenta abierta, no debe cambiarse la suya.
      window.history.replaceState(null, '', window.location.pathname);
      supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
        .then(({ error }) => setStatus(error ? 'expired' : 'ready'));
      return;
    }
    if (/error(_code|_description)?=/.test(window.location.hash + window.location.search)) {
      setStatus('expired');
      return;
    }
    // Supabase parses the recovery token from the URL hash automatically
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setStatus('ready');
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setStatus('ready');
    });
    const late = window.setTimeout(() => setStatus((s) => (s === 'checking' ? 'expired' : s)), 6000);
    return () => { subscription.unsubscribe(); window.clearTimeout(late); };
  }, [tokenHash]);

  const requestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) toast({ title: 'No se pudo enviar', description: 'Espera un minuto e inténtalo de nuevo.', variant: 'destructive' });
    else setResent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: 'Error', description: 'Mínimo 6 caracteres', variant: 'destructive' });
      return;
    }
    if (password !== confirm) {
      toast({ title: 'Error', description: 'Las contraseñas no coinciden', variant: 'destructive' });
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: '¡Listo!', description: 'Contraseña actualizada correctamente' });
    navigate(await resolveDestination(data.user.id), { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src={logo} alt="Acorde Live" className="w-24 h-24 rounded-2xl object-cover mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground">{tokenHash ? 'Bienvenido a Acorde Live' : 'Nueva contraseña'}</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl text-center">
              {status === 'expired' ? 'Pide un enlace nuevo' : tokenHash ? 'Crea tu contraseña' : 'Restablecer contraseña'}
            </CardTitle>
            <CardDescription className="text-center">
              {resent
                ? 'Si ese correo tiene cuenta, te llegará un enlace nuevo. Revisa también spam.'
                : status === 'expired'
                ? 'Este enlace ya venció o ya se usó. Escribe tu correo y te mandamos otro.'
                : ready ? 'Ingresa tu nueva contraseña' : 'Validando enlace...'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {status === 'expired' ? (!resent && (
            <form onSubmit={requestLink} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Tu correo</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
              </div>
              <Button type="submit" className="w-full" variant="gradient" disabled={loading}>
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Enviando...</> : 'Mandarme un enlace nuevo'}
              </Button>
            </form>
            )) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Nueva contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10" placeholder="••••••••" disabled={!ready || loading} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Confirmar contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="pl-10" placeholder="••••••••" disabled={!ready || loading} />
                </div>
              </div>
              <Button type="submit" className="w-full" variant="gradient" disabled={!ready || loading}>
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Guardando...</> : tokenHash ? 'Guardar y entrar' : 'Actualizar contraseña'}
              </Button>
            </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
