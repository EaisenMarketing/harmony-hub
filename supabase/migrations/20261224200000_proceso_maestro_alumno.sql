-- 1) Cada maestro solo toca los videos de su propia carpeta: estudios/<id del estudio>/...
DROP POLICY IF EXISTS "Studio owners delete course content" ON storage.objects;
DROP POLICY IF EXISTS "Studio owners read course content" ON storage.objects;
DROP POLICY IF EXISTS "Studio owners update course content" ON storage.objects;
DROP POLICY IF EXISTS "Studio owners upload course content" ON storage.objects;
DROP POLICY IF EXISTS "Studio owners manage their folder" ON storage.objects;
CREATE POLICY "Studio owners manage their folder" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'course-content' AND (storage.foldername(name))[1] = 'estudios'
         AND (storage.foldername(name))[2] = public.my_teacher_account_id()::text)
  WITH CHECK (bucket_id = 'course-content' AND (storage.foldername(name))[1] = 'estudios'
         AND (storage.foldername(name))[2] = public.my_teacher_account_id()::text);

-- 2) Un estudio vencido no suma alumnos nuevos (antes solo se miraba el estado, no la fecha).
CREATE OR REPLACE FUNCTION public.studio_is_active(a public.teacher_accounts)
RETURNS boolean LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT (a.status = 'active' AND (a.subscription_expires_at IS NULL OR a.subscription_expires_at > now()))
      OR (a.status = 'trial' AND a.trial_ends_at > now())
$$;

CREATE OR REPLACE FUNCTION public.enforce_studio_seats()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.teacher_accounts; v_used int;
BEGIN
  -- El bloqueo evita que dos alumnos ocupen a la vez el último cupo.
  SELECT * INTO a FROM public.teacher_accounts WHERE id = NEW.teacher_account_id FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'studio_not_found'; END IF;
  IF NEW.status = 'inactive' THEN RETURN NEW; END IF;
  IF NOT public.studio_is_active(a) THEN RAISE EXCEPTION 'studio_inactive'; END IF;

  IF TG_OP = 'INSERT' OR OLD.status = 'inactive' THEN
    SELECT COUNT(*)::int INTO v_used FROM public.teacher_students
      WHERE teacher_account_id = NEW.teacher_account_id AND status <> 'inactive' AND id <> NEW.id;
    IF v_used >= a.seat_limit THEN RAISE EXCEPTION 'seat_limit_reached'; END IF;
  END IF;
  RETURN NEW;
END $$;

-- 3) Unirse a un estudio.
CREATE OR REPLACE FUNCTION public.claim_studio_invite(_invite_code text)
RETURNS TABLE(account_id uuid, studio_name text, joined boolean, message text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.teacher_accounts; v_email text; v_name text; r public.teacher_students; v_msg text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN QUERY SELECT NULL::uuid, NULL::text, false, 'not_authenticated'; RETURN; END IF;

  SELECT * INTO a FROM public.teacher_accounts t
    WHERE t.invite_code = _invite_code OR lower(t.public_slug) = lower(coalesce(_invite_code, '')) LIMIT 1;
  IF a.id IS NULL THEN RETURN QUERY SELECT NULL::uuid, NULL::text, false, 'invalid_code'; RETURN; END IF;
  IF a.owner_user_id = auth.uid() THEN RETURN QUERY SELECT a.id, a.studio_name, false, 'own_studio'; RETURN; END IF;

  SELECT * INTO r FROM public.teacher_students s WHERE s.teacher_account_id = a.id AND s.student_user_id = auth.uid() LIMIT 1;
  IF r.status = 'active' THEN RETURN QUERY SELECT a.id, a.studio_name, true, 'already_member'; RETURN; END IF;
  -- Si el maestro lo dio de baja, el enlace no lo vuelve a meter.
  IF r.status = 'inactive' THEN RETURN QUERY SELECT a.id, a.studio_name, false, 'removed'; RETURN; END IF;
  IF NOT public.studio_is_active(a) THEN RETURN QUERY SELECT a.id, a.studio_name, false, 'studio_inactive'; RETURN; END IF;

  SELECT u.email INTO v_email FROM auth.users u WHERE u.id = auth.uid();
  IF r.id IS NULL THEN
    SELECT * INTO r FROM public.teacher_students s
      WHERE s.teacher_account_id = a.id AND lower(s.email) = lower(v_email) AND s.student_user_id IS NULL LIMIT 1;
    IF r.status = 'inactive' THEN RETURN QUERY SELECT a.id, a.studio_name, false, 'removed'; RETURN; END IF;
  END IF;

  IF r.id IS NOT NULL THEN
    UPDATE public.teacher_students s SET student_user_id = auth.uid(), status = 'active', joined_at = COALESCE(s.joined_at, now()) WHERE s.id = r.id;
    v_name := r.full_name; v_msg := 'claimed';
  ELSE
    IF public.teacher_seats_used(a.id) >= a.seat_limit THEN RETURN QUERY SELECT a.id, a.studio_name, false, 'seats_full'; RETURN; END IF;
    SELECT p.full_name INTO v_name FROM public.profiles p WHERE p.user_id = auth.uid() LIMIT 1;
    v_name := COALESCE(NULLIF(v_name, ''), v_email); v_msg := 'joined';
    INSERT INTO public.teacher_students (teacher_account_id, student_user_id, full_name, email, instrument, status, joined_at)
      VALUES (a.id, auth.uid(), v_name, v_email, a.primary_instrument, 'active', now());
  END IF;

  PERFORM public.push_notification(a.owner_user_id, 'studio_student', v_name || ' ya entró a tu estudio',
    'Ya puedes mandarle tareas y agendar sus clases.', '/estudio/alumnos');
  RETURN QUERY SELECT a.id, a.studio_name, true, v_msg;
END $$;

-- 4) Avisos que faltaban: tarea hecha e interesado nuevo (al maestro) y mensajes de contacto (al administrador).
CREATE OR REPLACE FUNCTION public.notify_homework_done()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.push_notification(
    (SELECT owner_user_id FROM public.teacher_accounts WHERE id = NEW.teacher_account_id), 'studio_homework',
    COALESCE((SELECT full_name FROM public.teacher_students WHERE id = NEW.teacher_student_id), 'Tu alumno') || ' hizo su tarea',
    NEW.title || COALESCE(E'\n' || NULLIF(NEW.student_notes, ''), ''), '/estudio/tareas');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_homework_done ON public.teacher_assignments;
CREATE TRIGGER trg_notify_homework_done AFTER UPDATE OF status ON public.teacher_assignments
  FOR EACH ROW WHEN (OLD.status = 'pending' AND NEW.status = 'completed') EXECUTE FUNCTION public.notify_homework_done();

CREATE OR REPLACE FUNCTION public.notify_teacher_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.push_notification(
    (SELECT owner_user_id FROM public.teacher_accounts WHERE id = NEW.teacher_account_id), 'studio_lead',
    NEW.full_name || ' quiere clases contigo', COALESCE(NULLIF(NEW.message, ''), 'Dejó sus datos en tu página.'), '/estudio/crm');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_teacher_lead ON public.teacher_leads;
CREATE TRIGGER trg_notify_teacher_lead AFTER INSERT ON public.teacher_leads
  FOR EACH ROW WHEN (NEW.source = 'form') EXECUTE FUNCTION public.notify_teacher_lead();

CREATE OR REPLACE FUNCTION public.notify_contact_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.push_notification(ur.user_id, 'contact_lead',
    CASE WHEN NEW.source LIKE 'plan\_%' THEN 'Quiere activar un plan: ' ELSE 'Mensaje nuevo de ' END || NEW.full_name,
    left(NEW.message, 300), '/admin/crm')
  FROM public.user_roles ur WHERE ur.role = 'admin';
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_contact_lead ON public.contact_leads;
CREATE TRIGGER trg_notify_contact_lead AFTER INSERT ON public.contact_leads
  FOR EACH ROW EXECUTE FUNCTION public.notify_contact_lead();

REVOKE EXECUTE ON FUNCTION public.notify_homework_done(), public.notify_teacher_lead(), public.notify_contact_lead() FROM PUBLIC, anon, authenticated;

-- 5) La bienvenida servía solo para alumnos de la escuela; la reciben también maestros e invitados.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, avatar_url)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email), NEW.raw_user_meta_data ->> 'avatar_url');
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');
  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (NEW.id, 'welcome', '¡Bienvenido a Acorde Live! 🎶', 'Aquí te avisamos de tus clases, tareas y novedades.');
  RETURN NEW;
END $$;

-- 6) Alumno invitado que se registra sin abrir su enlace: así el sitio lo lleva a su invitación.
CREATE OR REPLACE FUNCTION public.my_pending_invite()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT a.invite_code FROM public.teacher_students s
    JOIN public.teacher_accounts a ON a.id = s.teacher_account_id
    JOIN auth.users u ON u.id = auth.uid()
   WHERE u.email_confirmed_at IS NOT NULL AND lower(s.email) = lower(u.email)
     AND s.student_user_id IS NULL AND s.status = 'invited' AND public.studio_is_active(a)
   ORDER BY s.created_at DESC LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.my_pending_invite() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_pending_invite() TO authenticated;
