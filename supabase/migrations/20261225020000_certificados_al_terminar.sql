-- Certificados: se entregan solos cuando el alumno completa todas las lecciones de un curso publicado de la escuela.

-- El alumno confirma una vez cómo se escribe su nombre; hasta entonces el certificado no se puede verificar en público.
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS name_confirmed_at timestamptz;

-- Borrar un curso no le quita al alumno el certificado que ya ganó (el título queda guardado en él).
ALTER TABLE public.certificates ALTER COLUMN course_id DROP NOT NULL;
ALTER TABLE public.certificates DROP CONSTRAINT certificates_course_id_fkey;
ALTER TABLE public.certificates ADD CONSTRAINT certificates_course_id_fkey
  FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE SET NULL;

-- Esta regla dejaba leer la lista completa con los nombres de los alumnos. Para comprobar uno está verify_certificate.
DROP POLICY IF EXISTS "Anyone can verify certificate by code" ON public.certificates;
REVOKE ALL ON public.certificates FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.certificates FROM authenticated;

CREATE OR REPLACE FUNCTION public.verify_certificate(_code text)
RETURNS TABLE(id uuid, student_name text, course_title text, issued_at timestamptz, verification_code text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT id, student_name, course_title, issued_at, verification_code
    FROM public.certificates
   WHERE verification_code = lower(trim(_code)) AND name_confirmed_at IS NOT NULL
   LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.issue_certificate_on_completion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_course public.courses;
  v_name text;
  v_id uuid;
BEGIN
  SELECT c.* INTO v_course
    FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id JOIN public.courses c ON c.id = m.course_id
   WHERE l.id = NEW.lesson_id AND c.is_published;
  IF v_course.id IS NULL THEN RETURN NEW; END IF;

  -- ¿Falta alguna lección?
  IF EXISTS (
    SELECT 1 FROM public.lessons l JOIN public.course_modules m ON m.id = l.module_id
     WHERE m.course_id = v_course.id
       AND NOT EXISTS (SELECT 1 FROM public.user_progress p
                        WHERE p.user_id = NEW.user_id AND p.lesson_id = l.id AND p.completed)
  ) THEN RETURN NEW; END IF;

  -- Solo con acceso real al curso: membresía o prueba vigente, o el curso comprado aparte.
  IF NOT public.has_course_access(NEW.user_id, v_course.id) OR NOT (
    EXISTS (SELECT 1 FROM public.current_entitlement(NEW.user_id) e WHERE e.status IN ('active', 'trialing') OR e.is_admin)
    OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.user_id = NEW.user_id AND e.course_id = v_course.id
                AND e.status = 'active' AND (e.expires_at IS NULL OR e.expires_at > now()))
  ) THEN RETURN NEW; END IF;

  -- Quien se registró sin nombre tiene ahí su correo: no debe acabar en un certificado.
  SELECT trim(full_name) INTO v_name FROM public.profiles WHERE user_id = NEW.user_id;
  INSERT INTO public.certificates (user_id, course_id, student_name, course_title)
  VALUES (NEW.user_id, v_course.id, CASE WHEN v_name LIKE '%@%' THEN '' ELSE COALESCE(v_name, '') END, v_course.title)
  ON CONFLICT (user_id, course_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NOT NULL THEN
    PERFORM public.push_notification(NEW.user_id, 'certificate_issued', 'Terminaste el curso: tu certificado está listo',
      v_course.title, '/portal/certificados');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_issue_certificate ON public.user_progress;
CREATE TRIGGER trg_issue_certificate AFTER INSERT OR UPDATE ON public.user_progress
  FOR EACH ROW WHEN (NEW.completed) EXECUTE FUNCTION public.issue_certificate_on_completion();

CREATE OR REPLACE FUNCTION public.confirm_certificate_name(_id uuid, _name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_name text := regexp_replace(trim(COALESCE(_name, '')), '\s+', ' ', 'g');
BEGIN
  IF char_length(v_name) NOT BETWEEN 3 AND 80 OR v_name ~ '[@<>]' THEN
    RAISE EXCEPTION 'Escribe tu nombre completo, sin correo ni símbolos.';
  END IF;
  UPDATE public.certificates SET student_name = v_name, name_confirmed_at = now()
   WHERE id = _id AND user_id = auth.uid() AND name_confirmed_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'El nombre de este certificado ya estaba confirmado.'; END IF;
END $$;

REVOKE ALL ON FUNCTION public.issue_certificate_on_completion(), public.confirm_certificate_name(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_certificate_name(uuid, text) TO authenticated;
