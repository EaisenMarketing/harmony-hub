-- La escuela está en California: es la zona inicial de cuentas y solicitudes nuevas.
ALTER TABLE public.profiles ALTER COLUMN timezone SET DEFAULT 'America/Los_Angeles';
ALTER TABLE public.instructor_applications ALTER COLUMN timezone SET DEFAULT 'America/Los_Angeles';

-- ¿La membresía vigente de esta persona incluye esta clase? Mismo instrumento y plan suficiente.
-- basic = Esencial, standard = Pro, pro = Premium. En la prueba gratis entran las clases de Esencial.
CREATE OR REPLACE FUNCTION public.plan_covers_live_class(
  _status text, _plan text, _slug text, _is_admin boolean, _instrument text, _required text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT COALESCE(_is_admin, false) OR COALESCE(
    _status IN ('trialing', 'active')
    AND (_instrument IS NULL OR _instrument = _slug)
    AND CASE WHEN _status = 'trialing' THEN 1
             ELSE CASE _plan WHEN 'premium' THEN 3 WHEN 'pro' THEN 2 WHEN 'standard' THEN 2 ELSE 1 END END
        >= CASE _required WHEN 'pro' THEN 3 WHEN 'standard' THEN 2 ELSE 1 END, false)
$$;

-- Los enlaces de la sala y de la grabación solo salen por esta vista, a quien le tocan.
DROP VIEW IF EXISTS public.live_classes_with_zoom;
CREATE VIEW public.live_classes_with_zoom WITH (security_barrier = true) AS
SELECT x.id, x.title, x.description, x.instructor_id, x.instrument, x.scheduled_at, x.duration_minutes,
       x.required_plan, x.max_attendees, x.is_recorded, x.created_at,
       x.is_registered, x.can_join, (x.recording_url IS NOT NULL) AS has_recording,
       (SELECT count(*)::int FROM public.live_class_registrations r WHERE r.live_class_id = x.id) AS registered_count,
       CASE WHEN x.manages OR (x.can_join AND x.is_registered) THEN x.zoom_meeting_id END AS zoom_meeting_id,
       CASE WHEN x.manages OR (x.can_join AND x.is_registered) THEN x.zoom_join_url END AS zoom_join_url,
       CASE WHEN x.manages OR x.can_join THEN x.recording_url END AS recording_url
  FROM (
    SELECT lc.*, (me.is_admin OR lc.instructor_id = me.uid) AS manages,
           public.plan_covers_live_class(me.status, me.plan_key, me.instrument_slug, me.is_admin,
                                         lc.instrument::text, lc.required_plan::text) AS can_join,
           EXISTS (SELECT 1 FROM public.live_class_registrations r
                    WHERE r.live_class_id = lc.id AND r.user_id = me.uid) AS is_registered
      FROM (SELECT auth.uid() AS uid, e.status, e.plan_key, e.instrument_slug, e.is_admin
              FROM public.current_entitlement(auth.uid()) e WHERE auth.uid() IS NOT NULL) me
     CROSS JOIN public.live_classes lc
  ) x
 WHERE x.manages OR x.scheduled_at > now() - interval '1 day' OR (x.recording_url IS NOT NULL AND x.can_join);
REVOKE ALL ON public.live_classes_with_zoom FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.live_classes_with_zoom TO authenticated;

REVOKE SELECT ON public.live_classes FROM anon, authenticated;
GRANT SELECT (id, title, description, instructor_id, instrument, scheduled_at, duration_minutes,
              required_plan, max_attendees, is_recorded, created_at) ON public.live_classes TO anon, authenticated;

-- El calendario público anuncia las próximas clases; antes solo lo veía quien ya tenía cuenta.
DROP POLICY IF EXISTS "Authenticated users can view upcoming live classes" ON public.live_classes;
CREATE POLICY "Anyone can view upcoming live classes" ON public.live_classes FOR SELECT TO anon, authenticated
  USING (scheduled_at > now() - interval '1 day');

-- Inscribirse: con plan que la incluya, antes de que termine y si queda lugar.
CREATE OR REPLACE FUNCTION public.check_live_class_registration()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.live_classes; e record;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO c FROM public.live_classes WHERE id = NEW.live_class_id FOR UPDATE;
  SELECT * INTO e FROM public.current_entitlement(NEW.user_id);
  IF NOT public.plan_covers_live_class(e.status, e.plan_key, e.instrument_slug, e.is_admin, c.instrument::text, c.required_plan::text) THEN
    RAISE EXCEPTION 'Tu plan o tu instrumento no incluye esta clase.';
  END IF;
  IF c.scheduled_at + make_interval(mins => COALESCE(c.duration_minutes, 60)) < now() THEN
    RAISE EXCEPTION 'Esta clase ya terminó.';
  END IF;
  IF c.max_attendees IS NOT NULL
     AND (SELECT count(*) FROM public.live_class_registrations WHERE live_class_id = c.id) >= c.max_attendees THEN
    RAISE EXCEPTION 'La clase está llena.';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_check_live_class_registration ON public.live_class_registrations;
CREATE TRIGGER trg_check_live_class_registration BEFORE INSERT OR UPDATE OF live_class_id, user_id ON public.live_class_registrations
  FOR EACH ROW EXECUTE FUNCTION public.check_live_class_registration();

-- Grabación lista: aviso en el portal a los inscritos.
CREATE OR REPLACE FUNCTION public.notify_class_recording()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.push_notification(r.user_id, 'class_recording', 'Ya está la grabación de tu clase', NEW.title, '/portal/calendario')
     FROM public.live_class_registrations r WHERE r.live_class_id = NEW.id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_class_recording ON public.live_classes;
CREATE TRIGGER trg_notify_class_recording AFTER UPDATE OF recording_url ON public.live_classes
  FOR EACH ROW WHEN (OLD.recording_url IS NULL AND NEW.recording_url IS NOT NULL)
  EXECUTE FUNCTION public.notify_class_recording();

-- Pregunta al Maestro: a quién le toca. Si no hay maestro aprobado del instrumento, a la administración.
CREATE OR REPLACE FUNCTION public.question_recipients(_id uuid)
RETURNS TABLE(user_id uuid, link text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH q AS (SELECT * FROM public.teacher_questions WHERE id = _id),
  m AS (SELECT ip.user_id FROM public.instructor_profiles ip, q
         WHERE ip.status = 'approved'
           AND (ip.user_id = q.instructor_id OR (q.instructor_id IS NULL AND ip.instrument = q.instrument)))
  SELECT m.user_id, '/instructor/consultas' FROM m
  UNION ALL
  SELECT ur.user_id, '/admin/consultas' FROM public.user_roles ur, q
   WHERE ur.role = 'admin' AND NOT EXISTS (SELECT 1 FROM m)
$$;

CREATE OR REPLACE FUNCTION public.notify_teacher_question()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.push_notification(t.user_id, 'teacher_question', 'Un alumno tiene una pregunta', NEW.title, t.link)
       FROM public.question_recipients(NEW.id) t;
  ELSIF NEW.status = 'answered' AND OLD.status <> 'answered' THEN
    PERFORM public.push_notification(NEW.student_id, 'question_answered', 'Tu maestro respondió tu pregunta', NEW.title, '/portal/consultas');
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_teacher_question ON public.teacher_questions;
CREATE TRIGGER trg_notify_teacher_question AFTER INSERT OR UPDATE OF status ON public.teacher_questions
  FOR EACH ROW EXECUTE FUNCTION public.notify_teacher_question();

REVOKE ALL ON FUNCTION public.question_recipients(uuid), public.check_live_class_registration(),
  public.notify_class_recording(), public.notify_teacher_question() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.question_recipients(uuid) TO service_role;
