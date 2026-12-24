import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, Lock, User, Loader2, Music } from 'lucide-react';
import logo from '@/assets/logo.webp';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import {
  authCallbackUrl,
  saveNext,
  resolveDestination,
  savePendingInstrument,
  readPendingInstrument,
} from '@/lib/auth-redirect';
import { INSTRUMENT_PLAN_MAP, isValidInstrument } from '@/lib/instrument-access';
import { googleEnabled, signInWithGoogle } from '@/lib/google-auth';


const emailSchema = z.string().email('Email inválido').max(255, 'Email muy largo');
const passwordSchema = z.string().min(6, 'La contraseña debe tener al menos 6 caracteres').max(72, 'Contraseña muy larga');
const nameSchema = z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'Nombre muy largo');

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, signIn, signUp, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [google, setGoogle] = useState(false);
  const [sentTo, setSentTo] = useState('');
  useEffect(() => { void googleEnabled().then(setGoogle); }, []);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [defaultTab, setDefaultTab] = useState<'login' | 'signup'>('login');

  // Persist any ?plan= from the pricing page so we can apply it after signup / email verification.
  const planParam = searchParams.get('plan');
  const selectedInstrument = isValidInstrument(planParam)
    ? planParam
    : readPendingInstrument();
  const selectedPlan = selectedInstrument ? INSTRUMENT_PLAN_MAP[selectedInstrument] : null;

  const modeParam = searchParams.get('mode');
  const nextParam = searchParams.get('next');
  const { state } = useLocation();
  const from = (state as { from?: string } | null)?.from;

  // Va antes de los demás efectos: con sesión abierta se redirige enseguida.
  useEffect(() => { saveNext(nextParam ?? from); }, [nextParam, from]);

  useEffect(() => {
    if (modeParam === 'register' || modeParam === 'signup') setDefaultTab('signup');
  }, [modeParam]);

  useEffect(() => {
    if (planParam) {
      savePendingInstrument(planParam);
      // If the user landed with a plan, they most likely want to create an account.
      setDefaultTab('signup');
    }
  }, [planParam]);

  // Único sitio que redirige tras entrar: hacerlo dos veces pisaba el destino recordado.
  useEffect(() => {
    if (user) {
      resolveDestination(user.id).then((dest) => navigate(dest, { replace: true }));
    }
  }, [user, navigate]);



  const validateLogin = () => {
    const newErrors: Record<string, string> = {};
    
    const emailResult = emailSchema.safeParse(loginEmail);
    if (!emailResult.success) {
      newErrors.loginEmail = emailResult.error.errors[0].message;
    }
    
    const passwordResult = passwordSchema.safeParse(loginPassword);
    if (!passwordResult.success) {
      newErrors.loginPassword = passwordResult.error.errors[0].message;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignup = () => {
    const newErrors: Record<string, string> = {};
    
    const nameResult = nameSchema.safeParse(signupName);
    if (!nameResult.success) {
      newErrors.signupName = nameResult.error.errors[0].message;
    }
    
    const emailResult = emailSchema.safeParse(signupEmail);
    if (!emailResult.success) {
      newErrors.signupEmail = emailResult.error.errors[0].message;
    }
    
    const passwordResult = passwordSchema.safeParse(signupPassword);
    if (!passwordResult.success) {
      newErrors.signupPassword = passwordResult.error.errors[0].message;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLogin()) return;
    
    setIsLoading(true);
    setShowResendVerification(false);
    const { error } = await signIn(loginEmail, loginPassword);
    
    if (error) {
      let message = 'Error al iniciar sesión';
      if (error.message.includes('Invalid login credentials')) {
        message = 'Email o contraseña incorrectos';
      } else if (error.message.includes('Email not confirmed')) {
        message = 'Por favor confirma tu email antes de iniciar sesión';
        setShowResendVerification(true);
      }
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: '¡Bienvenido!',
        description: 'Has iniciado sesión correctamente',
      });
    }

    setIsLoading(false);
  };

  const handleResendVerification = async () => {
    const emailResult = emailSchema.safeParse(loginEmail);
    if (!emailResult.success) {
      toast({
        title: 'Ingresa tu email',
        description: 'Escribe tu email en el campo de arriba para reenviar el enlace de verificación.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.resend({
      email: loginEmail,
      type: 'signup',
      options: {
        emailRedirectTo: authCallbackUrl(),
      },
    });
    setIsLoading(false);
    if (error) {
      let message = error.message;
      if (error.message.includes('over_email_send_rate_limit')) {
        message = 'Espera un momento antes de volver a solicitar el correo.';
      }
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } else {
      toast({
        title: 'Correo reenviado',
        description: `Revisa tu bandeja de entrada (${loginEmail}) y también la carpeta de spam.`,
      });
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignup()) return;
    
    setIsLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupName);
    
    if (error) {
      let message = 'Error al crear la cuenta';
      if (error.message.includes('User already registered')) {
        message = 'Este email ya está registrado. Intenta iniciar sesión.';
      } else if (error.message.includes('Password')) {
        message = 'La contraseña no cumple los requisitos de seguridad';
      }
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: '¡Revisa tu email!',
        description: `Enviamos un enlace de verificación a ${signupEmail}. Confírmalo para activar tu cuenta.`,
      });
      setSentTo(signupEmail);
      setSignupEmail('');
      setSignupPassword('');
      setSignupName('');
    }
    setIsLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    const result = await signInWithGoogle();
    if (result.error) {
      toast({
        title: 'Error',
        description: result.error.message || 'No se pudo iniciar sesión con Google',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    if (!result.redirected) {
      const { data } = await supabase.auth.getUser();
      if (!data.user) setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const emailResult = emailSchema.safeParse(loginEmail);
    if (!emailResult.success) {
      toast({
        title: 'Ingresa tu email',
        description: 'Escribe tu email en el campo de arriba para enviarte el enlace de recuperación.',
        variant: 'destructive',
      });
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(loginEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setIsLoading(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({
        title: 'Revisa tu email',
        description: 'Te enviamos un enlace para restablecer tu contraseña.',
      });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl mb-4">
            <img loading="lazy" decoding="async" src={logo} alt="Acorde Live" className="w-24 h-24 rounded-2xl object-cover" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Acorde Live</h1>
          <p className="text-muted-foreground mt-2">Aprende música desde cualquier lugar</p>
        </div>

        <Card className="border-border/50 shadow-xl">
          {selectedPlan && (
            <div className="mx-4 mt-4 rounded-lg border border-primary/40 bg-primary/10 p-3 flex items-center gap-3">
              <div className="text-2xl">{selectedPlan.emoji}</div>
              <div className="flex-1 text-sm">
                <div className="font-semibold text-foreground flex items-center gap-1">
                  <Music className="w-3.5 h-3.5" /> Plan seleccionado: {selectedPlan.label}
                </div>
                <div className="text-xs text-muted-foreground">
                  Se activará al crear tu cuenta.
                </div>
              </div>
            </div>
          )}
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl text-center">Accede a tu cuenta</CardTitle>
            <CardDescription className="text-center">
              {selectedPlan
                ? `Crea tu cuenta para empezar con ${selectedPlan.label}.`
                : 'Inicia sesión o crea una cuenta nueva'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {google && (<>
            <Button
              type="button"
              variant="outline"
              className="w-full mb-4"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
            >
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continuar con Google
            </Button>
            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">O continúa con email</span>
              </div>
            </div>
            </>)}
            <Tabs value={defaultTab} onValueChange={(v) => setDefaultTab(v as 'login' | 'signup')} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
                <TabsTrigger value="signup">Registrarse</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="tu@email.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="pl-10"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.loginEmail && (
                      <p className="text-sm text-destructive">{errors.loginEmail}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Contraseña</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="pl-10"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.loginPassword && (
                      <p className="text-sm text-destructive">{errors.loginPassword}</p>
                    )}
                  </div>

                  <div className="text-right">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs text-primary hover:underline"
                      disabled={isLoading}
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>

                  {showResendVerification && (
                    <div className="rounded-lg border border-border bg-muted/50 p-3 space-y-2">
                      <p className="text-sm text-muted-foreground">
                        ¿No recibiste el correo de verificación?
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleResendVerification}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Reenviando...
                          </>
                        ) : (
                          'Reenviar correo de verificación'
                        )}
                      </Button>
                    </div>
                  )}

                  <Button type="submit" className="w-full" variant="gradient" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Iniciando sesión...
                      </>
                    ) : (
                      'Iniciar Sesión'
                    )}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup">
                {sentTo && (
                  <div role="status" className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-foreground">
                    <p className="font-semibold">Te falta un paso: confirma tu correo</p>
                    <p className="mt-1 break-words">Abre el mensaje que enviamos a <strong>{sentTo}</strong> y toca el enlace. Si no lo ves, busca en spam.</p>
                  </div>
                )}
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Nombre completo</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Tu nombre"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        className="pl-10"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.signupName && (
                      <p className="text-sm text-destructive">{errors.signupName}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="tu@email.com"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        className="pl-10"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.signupEmail && (
                      <p className="text-sm text-destructive">{errors.signupEmail}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Contraseña</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        className="pl-10"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.signupPassword && (
                      <p className="text-sm text-destructive">{errors.signupPassword}</p>
                    )}
                  </div>
                  
                  <Button type="submit" className="w-full" variant="gradient" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creando cuenta...
                      </>
                    ) : (
                      'Crear Cuenta'
                    )}
                  </Button>
                  
                  <p className="text-xs text-center text-muted-foreground">
                    Al registrarte, aceptas nuestros términos y condiciones
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          <a href="/" className="hover:text-primary transition-colors">
            ← Volver al inicio
          </a>
        </p>
      </div>
    </div>
  );
};

export default Auth;
