import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { adminClient, corsHeaders, json, resolveStudioIdentity, sendEmail, userClient } from "../_shared/resend.ts";
import { emailLayout, fmt } from "../_shared/email-layout.ts";

const appUrl = () => Deno.env.get("APP_URL") ?? "https://www.acordelive.com";

type TemplateKey =
  | "welcome"
  | "trial_started"
  | "subscription_active"
  | "class_registered"
  | "practice_submitted"
  | "practice_reviewed"
  | "certificate_issued"
  | "question_submitted"
  | "question_answered"
  | "admin_alert";

async function adminEmails(db: ReturnType<typeof adminClient>): Promise<string[]> {
  const { data: roles } = await db.from("user_roles").select("user_id").eq("role", "admin");
  const emails: string[] = [];
  for (const r of roles ?? []) {
    const { data } = await db.auth.admin.getUserById(r.user_id);
    if (data?.user?.email) emails.push(data.user.email);
  }
  return emails;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const { data: { user } } = await userClient(authHeader).auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const template = String(body?.template ?? "") as TemplateKey;
    const data = (body?.data ?? {}) as Record<string, string>;

    const db = adminClient();
    const { data: profile } = await db
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .maybeSingle();
    const name = profile?.full_name?.split(" ")[0] ?? "";

    const portal = `${appUrl()}/portal`;
    const who = profile?.full_name && profile.full_name !== user.email
      ? `${profile.full_name} (${user.email})`
      : user.email!;

    let subject = "";
    let html = "";
    let idempotencyKey: string | undefined;
    let adminSubject = "";
    let adminHtml = "";

    // Los datos salen siempre de la base de datos: el navegador solo dice qué correo toca.
    switch (template) {
      case "welcome": {
        // Solo cuentas recién confirmadas; las antiguas no reciben una bienvenida tardía.
        const confirmed = user.email_confirmed_at ? Date.parse(user.email_confirmed_at) : 0;
        if (Date.now() - confirmed > 24 * 3600 * 1000) return json({ ok: true, status: "skipped" });

        const next = String(user.user_metadata?.signup_next ?? "");
        const { data: studio } = await db
          .from("teacher_accounts").select("id").eq("owner_user_id", user.id).maybeSingle();
        const teacher = !!studio || next.startsWith("/estudio");
        const invited = !teacher && /^\/(invitacion\/|mi-estudio|[\w-]+\/unirme)/.test(next);
        const v = teacher
          ? {
            kind: "maestro",
            paragraphs: [
              "Ya puedes abrir tu estudio, ponerle nombre e invitar a tus alumnos.",
              "Desde tu panel programas clases, mandas tareas, charts y partituras, y llevas el seguimiento de tus interesados.",
            ],
            ctaLabel: "Entrar a mi estudio",
            ctaUrl: `${appUrl()}/estudio`,
          }
          : invited
          ? {
            kind: "alumno de un estudio",
            paragraphs: ["Ya puedes entrar al estudio de tu maestro y ver tus clases, tareas y herramientas de práctica."],
            ctaLabel: "Entrar a mis clases",
            ctaUrl: `${appUrl()}/mi-estudio`,
          }
          : {
            kind: "alumno",
            paragraphs: [
              "Ya puedes elegir tu plan y tu instrumento, y empezar tu prueba de 3 días sin tarjeta.",
              "Dentro encontrarás tus clases en vivo, cursos grabados, partituras y las herramientas de Acorde AI.",
            ],
            ctaLabel: "Empezar",
            ctaUrl: `${appUrl()}/empezar`,
          };

        subject = "¡Bienvenido a Acorde Live! 🎶";
        html = emailLayout({ heading: "Tu cuenta está lista", intro: name ? `Hola ${name},` : "Hola,", ...v });
        idempotencyKey = `welcome-${user.id}`;
        adminSubject = `Nuevo registro: ${v.kind}`;
        adminHtml = emailLayout({ heading: `Nuevo registro: ${v.kind}`, paragraphs: [`${who} creó su cuenta.`] });
        break;
      }
      case "trial_started": {
        const { data: trial } = await db
          .from("trials").select("id, plan_key, ends_at")
          .eq("user_id", user.id).eq("status", "trialing").gt("ends_at", new Date().toISOString())
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (!trial) return json({ error: "Sin prueba activa" }, 400);
        const { data: plan } = await db.from("plans").select("name").eq("key", trial.plan_key).maybeSingle();
        const planName = plan?.name ?? trial.plan_key;

        subject = "Tu prueba de 3 días ya empezó 🎸";
        html = emailLayout({
          heading: "Prueba activada",
          intro: name ? `Hola ${name},` : "Hola,",
          paragraphs: [
            `Tu prueba del plan ${planName} está activa y termina el ${fmt(trial.ends_at)}.`,
            "No te pedimos tarjeta y no se cobra nada al terminar. Te avisaremos un día antes.",
          ],
          ctaLabel: "Empezar mi primera clase",
          ctaUrl: portal,
        });
        idempotencyKey = `trial-started-${trial.id}`;
        adminSubject = "Nueva prueba iniciada";
        adminHtml = emailLayout({ heading: "Prueba iniciada", paragraphs: [`${who} inició la prueba del plan ${planName}.`] });
        break;
      }
      case "subscription_active": {
        const { data: sub } = await db
          .from("subscriptions").select("id, plan")
          .eq("user_id", user.id).eq("status", "active").limit(1).maybeSingle();
        if (!sub) return json({ error: "Sin membresía activa" }, 400);

        subject = "Tu membresía de Acorde Live está activa";
        html = emailLayout({
          heading: "Membresía activa",
          intro: name ? `Hola ${name},` : "Hola,",
          paragraphs: [`Gracias por suscribirte al plan ${sub.plan}. Ya tienes acceso completo a tu instrumento y a tus herramientas.`],
          ctaLabel: "Ir a mi portal",
          ctaUrl: portal,
        });
        idempotencyKey = `subscription-active-${sub.id}`;
        adminSubject = "Nueva suscripción activa";
        adminHtml = emailLayout({ heading: "Nueva suscripción", paragraphs: [`${who} activó el plan ${sub.plan}.`] });
        break;
      }
      case "class_registered": {
        const { data: reg } = await db
          .from("live_class_registrations").select("live_class_id, live_classes(title, scheduled_at)")
          .eq("user_id", user.id).eq("live_class_id", String(data.classId ?? "")).maybeSingle();
        const cls = reg?.live_classes as unknown as { title: string; scheduled_at: string } | null;
        if (!cls) return json({ error: "Sin inscripción" }, 400);

        subject = `Estás inscrito: ${cls.title}`;
        html = emailLayout({
          heading: "Inscripción confirmada",
          intro: name ? `Hola ${name},` : "Hola,",
          paragraphs: [
            `${cls.title}: ${fmt(cls.scheduled_at)}.`,
            "Te mandaremos un recordatorio durante las 24 horas anteriores a la clase.",
          ],
          ctaLabel: "Ver mi calendario",
          ctaUrl: `${appUrl()}/portal/calendario`,
        });
        idempotencyKey = `class-reg-${user.id}-${data.classId}`;
        break;
      }
      case "certificate_issued": {
        const { data: cert } = await db.from("certificates").select("id, course_title")
          .eq("id", String(data.certificateId ?? "")).eq("user_id", user.id).maybeSingle();
        if (!cert) return json({ error: "Sin certificado" }, 400);

        subject = `Terminaste ${cert.course_title}: tu certificado está listo`;
        html = emailLayout({
          heading: "Tu certificado está listo",
          intro: name && !name.includes("@") ? `Felicidades, ${name}.` : "Felicidades.",
          paragraphs: [
            `Completaste todas las lecciones de ${cert.course_title}.`,
            "Confirma cómo se escribe tu nombre y descárgalo en PDF, o comparte su enlace.",
          ],
          ctaLabel: "Ver mi certificado",
          ctaUrl: `${portal}/certificados`,
        });
        idempotencyKey = `certificate-${cert.id}`;
        break;
      }
      // Práctica enviada: avisa a quien puede responderla. Solo la pide su propio alumno.
      case "practice_submitted": {
        const { data: p } = await db.from("practice_submissions").select("id, title, student_name")
          .eq("id", String(data.practiceId ?? "")).eq("student_id", user.id).eq("status", "pending").maybeSingle();
        if (!p) return json({ error: "Sin práctica pendiente" }, 400);
        const { data: reviewers } = await db.rpc("practice_reviewers", { _id: p.id });
        for (const r of (reviewers ?? []) as { user_id: string; link: string }[]) {
          const { data: t } = await db.auth.admin.getUserById(r.user_id);
          if (!t?.user?.email) continue;
          await sendEmail(db, {
            to: t.user.email,
            subject: `${p.student_name} te envió una práctica`,
            html: emailLayout({
              heading: "Tienes una práctica por responder",
              paragraphs: [`${p.student_name} se grabó tocando: ${p.title}.`, "Escúchala y dile qué corregir."],
              ctaLabel: "Escuchar y responder",
              ctaUrl: `${appUrl()}${r.link}`,
            }),
            template,
            userId: r.user_id,
            idempotencyKey: `practice-submitted-${p.id}-${r.user_id}`,
          });
        }
        return json({ ok: true, notified: reviewers?.length ?? 0 });
      }
      // Práctica respondida: avisa al alumno. Solo la pide quien la respondió.
      case "practice_reviewed": {
        const { data: p } = await db.from("practice_submissions")
          .select("id, title, student_id, student_name, reviewer_name, teacher_account_id")
          .eq("id", String(data.practiceId ?? "")).eq("reviewed_by", user.id).eq("status", "reviewed").maybeSingle();
        if (!p) return json({ error: "Sin práctica respondida" }, 400);
        const { data: s } = await db.auth.admin.getUserById(p.student_id);
        if (!s?.user?.email) return json({ ok: true, status: "skipped" });
        // El alumno de un estudio recibe el correo con el nombre de su estudio.
        const studio = p.teacher_account_id ? await resolveStudioIdentity(db, p.teacher_account_id) : null;
        const sent = await sendEmail(db, {
          to: s.user.email,
          subject: `Tu maestro respondió: ${p.title}`,
          html: emailLayout({
            ...(studio ? { brand: studio.brand, footerNote: studio.footerNote } : {}),
            heading: "Tu maestro respondió tu práctica",
            intro: `Hola ${p.student_name.split(" ")[0]},`,
            paragraphs: [`${p.reviewer_name} escuchó tu grabación de ${p.title} y te dejó su respuesta.`],
            ctaLabel: "Leer la respuesta",
            ctaUrl: `${portal}/practicas`,
          }),
          ...(studio ? { from: studio.from, replyTo: studio.replyTo } : {}),
          template,
          userId: p.student_id,
          teacherAccountId: p.teacher_account_id,
          idempotencyKey: `practice-reviewed-${p.id}`,
        });
        return json({ ok: sent.ok, status: sent.status });
      }
      // Pregunta al Maestro: avisa a quien le toca responder.
      case "question_submitted": {
        const { data: q } = await db.from("teacher_questions").select("id, title")
          .eq("id", String(data.questionId ?? "")).eq("student_id", user.id).eq("status", "open").maybeSingle();
        if (!q) return json({ error: "Sin pregunta pendiente" }, 400);
        const { data: people } = await db.rpc("question_recipients", { _id: q.id });
        for (const r of (people ?? []) as { user_id: string; link: string }[]) {
          const { data: t } = await db.auth.admin.getUserById(r.user_id);
          if (!t?.user?.email) continue;
          await sendEmail(db, {
            to: t.user.email,
            subject: `Un alumno pregunta: ${q.title}`,
            html: emailLayout({
              heading: "Tienes una pregunta por responder",
              paragraphs: [`Pregunta: ${q.title}.`, "Léela completa y responde desde tu panel."],
              ctaLabel: "Leer y responder",
              ctaUrl: `${appUrl()}${r.link}`,
            }),
            template,
            userId: r.user_id,
            idempotencyKey: `question-submitted-${q.id}-${r.user_id}`,
          });
        }
        return json({ ok: true, notified: people?.length ?? 0 });
      }
      // Pregunta respondida: avisa al alumno. Solo la pide quien la respondió.
      case "question_answered": {
        const { data: q } = await db.from("teacher_questions").select("id, title, student_id")
          .eq("id", String(data.questionId ?? "")).eq("answered_by", user.id).eq("status", "answered").maybeSingle();
        if (!q) return json({ error: "Sin pregunta respondida" }, 400);
        const { data: s } = await db.auth.admin.getUserById(q.student_id);
        if (!s?.user?.email) return json({ ok: true, status: "skipped" });
        const sent = await sendEmail(db, {
          to: s.user.email,
          subject: `Tu maestro respondió: ${q.title}`,
          html: emailLayout({
            heading: "Tu maestro respondió tu pregunta",
            paragraphs: [`Ya tienes respuesta a: ${q.title}.`],
            ctaLabel: "Leer la respuesta",
            ctaUrl: `${appUrl()}/portal/consultas`,
          }),
          template,
          userId: q.student_id,
          idempotencyKey: `question-answered-${q.id}`,
        });
        return json({ ok: sent.ok, status: sent.status });
      }
      case "admin_alert": {
        const { data: isAdmin } = await db.rpc("has_role", { _user_id: user.id, _role: "admin" });
        if (!isAdmin) return json({ error: "Forbidden" }, 403);
        const emails = await adminEmails(db);
        for (const to of emails) {
          await sendEmail(db, {
            to,
            subject: data.subject ?? "Aviso de Acorde Live",
            html: emailLayout({ heading: data.subject ?? "Aviso", paragraphs: [data.message ?? ""] }),
            template: "admin-alert",
          });
        }
        return json({ ok: true, notified: emails.length });
      }
      default:
        return json({ error: "template inválido" }, 400);
    }

    const result = await sendEmail(db, {
      to: user.email!,
      subject,
      html,
      template,
      userId: user.id,
      idempotencyKey,
    });

    // Solo la primera vez: repetir la llamada no vuelve a avisar al administrador.
    if (adminSubject && result.status === "sent") {
      for (const to of await adminEmails(db)) {
        await sendEmail(db, { to, subject: adminSubject, html: adminHtml, template: "admin-alert" });
      }
    }

    return json({ ok: result.ok, status: result.status, error: result.error });
  } catch (e) {
    console.error("send-system-email error", e);
    return json({ error: e instanceof Error ? e.message : "unknown_error" }, 500);
  }
});
