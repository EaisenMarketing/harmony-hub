import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { adminClient, sendEmail } from "../_shared/resend.ts";
import { emailLayout } from "../_shared/email-layout.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Los mismos ids de src/lib/instruments.ts.
const INSTRUMENTS = ['guitar', 'electric_guitar', 'bass', 'drums', 'piano', 'trumpet'];

const appUrl = () => (Deno.env.get('APP_URL') ?? 'https://www.acordelive.com').replace(/\/+$/, '');

/** Correo de bienvenida. Si `tokenHash` viene, el botón lo lleva a crear su contraseña. */
const welcomeEmail = (fullName: string, tokenHash: string | null) => emailLayout({
  heading: 'Ya eres maestro de Acorde Live',
  intro: `Hola ${fullName.trim().split(/\s+/)[0]},`,
  paragraphs: tokenHash
    ? [
      'Aprobamos tu solicitud. Crea tu contraseña para entrar a tu panel, donde publicas tus cursos, programas tus clases y respondes a tus alumnos.',
      'Por seguridad, el botón vence en poco tiempo. Si ya venció, ábrelo de todos modos: ahí mismo puedes pedir un enlace nuevo.',
    ]
    : [
      'Aprobamos tu solicitud. Entra con la cuenta que ya tienes en Acorde Live, usando este mismo correo.',
      'En tu panel publicas tus cursos, programas tus clases y respondes a tus alumnos.',
    ],
  ctaLabel: tokenHash ? 'Crear mi contraseña' : 'Entrar a mi panel',
  ctaUrl: tokenHash
    ? `${appUrl()}/reset-password?type=recovery&token_hash=${encodeURIComponent(tokenHash)}`
    : `${appUrl()}/instructor`,
});

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify admin
    const { data: isAdmin } = await userClient.rpc('has_role', {
      _user_id: userData.user.id,
      _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { applicationId } = await req.json();
    if (!applicationId) {
      return new Response(JSON.stringify({ error: 'applicationId required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const { data: app, error: appErr } = await admin
      .from('instructor_applications')
      .select('*')
      .eq('id', applicationId)
      .single();
    if (appErr || !app) throw new Error('Application not found');
    if (app.status === 'approved') {
      return new Response(JSON.stringify({ error: 'Ya aprobada' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!INSTRUMENTS.includes(app.instrument)) {
      return new Response(JSON.stringify({ error: `Instrumento no reconocido: ${app.instrument}` }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Solo se le muestra al administrador si el correo de bienvenida no sale.
    const tempPassword = `Acorde-${crypto.randomUUID().slice(0, 13)}!`;

    // Check if a user with this email already exists
    const { data: existingUsers } = await admin.auth.admin.listUsers({ perPage: 1000 });
    let userId: string;
    const existing = existingUsers?.users?.find((u) => u.email?.toLowerCase() === app.email.toLowerCase());

    if (existing) {
      userId = existing.id;
    } else {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: app.email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: app.full_name },
      });
      if (createErr || !created.user) throw new Error(createErr?.message || 'No se pudo crear el usuario');
      userId = created.user.id;
    }

    // Cada paso se comprueba: la solicitud solo queda aprobada si el maestro ya puede entrar.
    const now = new Date().toISOString();
    const { error: profileErr } = await admin.from('instructor_profiles').upsert({
      user_id: userId,
      instrument: app.instrument,
      status: 'approved',
      years_experience: app.years_experience,
      bio: app.bio,
      approved_by: userData.user.id,
      approved_at: now,
    }, { onConflict: 'user_id' });
    if (profileErr) throw new Error(`No se pudo crear el perfil del maestro: ${profileErr.message}`);

    const { error: roleErr } = await admin.from('user_roles').upsert(
      { user_id: userId, role: 'instructor' },
      { onConflict: 'user_id,role' }
    );
    if (roleErr) throw new Error(`No se pudo dar el permiso de maestro: ${roleErr.message}`);

    const { error: statusErr } = await admin
      .from('instructor_applications')
      .update({ status: 'approved', reviewed_at: now, reviewed_by: userData.user.id })
      .eq('id', applicationId);
    if (statusErr) throw new Error(`No se pudo marcar la solicitud: ${statusErr.message}`);

    // El maestro ya quedó aprobado: si el correo falla, se avisa pero no se deshace nada.
    let emailed = false;
    try {
      let tokenHash: string | null = null;
      if (!existing?.last_sign_in_at) {
        const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: 'recovery', email: app.email });
        if (linkErr) throw linkErr;
        tokenHash = link.properties.hashed_token;
      }
      const sent = await sendEmail(adminClient(), {
        to: app.email,
        subject: 'Tu solicitud de maestro fue aprobada',
        html: welcomeEmail(app.full_name, tokenHash),
        template: 'teacher_approved',
        userId,
        idempotencyKey: `teacher-approved-${app.id}`,
      });
      emailed = sent.ok;
    } catch (e) {
      console.error('teacher_approved email error', (e as Error).message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        userId,
        emailed,
        tempPassword: existing || emailed ? null : tempPassword,
        alreadyExisted: !!existing,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('approve-instructor-application error', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
