-- Envío de prácticas: el alumno (Pro o Premium) manda un audio o video y su maestro le responde.
-- Alumno de la escuela -> maestros aprobados de su instrumento y administradores.
-- Alumno de un estudio -> solo el maestro de ese estudio.

CREATE TABLE IF NOT EXISTS public.practice_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  teacher_account_id uuid REFERENCES public.teacher_accounts(id) ON DELETE CASCADE,
  instrument text,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  notes text CHECK (char_length(notes) <= 1000),
  media_path text NOT NULL UNIQUE,
  media_type text NOT NULL,
  priority boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed')),
  feedback text CHECK (char_length(feedback) <= 4000),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_name text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS practice_submissions_student ON public.practice_submissions (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS practice_submissions_inbox ON public.practice_submissions (teacher_account_id, status, created_at);

ALTER TABLE public.practice_submissions ENABLE ROW LEVEL SECURITY;
-- Se crea y se responde solo con las funciones de abajo; desde fuera únicamente se lee o se borra lo pendiente propio.
REVOKE ALL ON public.practice_submissions FROM anon, authenticated;
GRANT SELECT, DELETE ON public.practice_submissions TO authenticated;
GRANT ALL ON public.practice_submissions TO service_role;

CREATE OR REPLACE FUNCTION public.can_review_practice(_teacher_account_id uuid, _instrument text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN _teacher_account_id IS NOT NULL THEN public.owns_teacher_account(_teacher_account_id)
    ELSE public.has_role(auth.uid(), 'admin') OR EXISTS (
      SELECT 1 FROM public.instructor_profiles ip
       WHERE ip.user_id = auth.uid() AND ip.status = 'approved' AND ip.instrument::text = _instrument)
  END
$$;

CREATE POLICY "Alumno ve sus practicas" ON public.practice_submissions
  FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "Maestro ve las practicas que le tocan" ON public.practice_submissions
  FOR SELECT TO authenticated USING (public.can_review_practice(teacher_account_id, instrument));
CREATE POLICY "Alumno retira una practica pendiente" ON public.practice_submissions
  FOR DELETE TO authenticated USING (student_id = auth.uid() AND status = 'pending');

-- Puede enviar quien tiene Pro o Premium activo. El dueño de un estudio no: él es el maestro.
CREATE OR REPLACE FUNCTION public.can_submit_practice()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT auth.uid() IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.teacher_accounts WHERE owner_user_id = auth.uid())
     AND COALESCE((SELECT e.allow_practice_submissions FROM public.current_entitlement(auth.uid()) e), false)
$$;

CREATE OR REPLACE FUNCTION public.submit_practice(_title text, _notes text, _media_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ent record;
  v_account uuid;
  v_instrument text;
  v_name text;
  v_type text;
  v_id uuid;
  v_to uuid;
BEGIN
  IF NOT public.can_submit_practice() THEN
    RAISE EXCEPTION 'El envío de prácticas está incluido en los planes Pro y Premium.';
  END IF;
  -- Un envío a la vez por alumno, para que el límite no se salte con dos pestañas.
  PERFORM pg_advisory_xact_lock(hashtextextended('practica:' || v_uid::text, 0));

  IF split_part(_media_path, '/', 1) <> v_uid::text THEN RAISE EXCEPTION 'Archivo no válido.'; END IF;
  SELECT o.metadata->>'mimetype' INTO v_type FROM storage.objects o
   WHERE o.bucket_id = 'practice-media' AND o.name = _media_path;
  IF v_type IS NULL THEN RAISE EXCEPTION 'No encontramos tu grabación. Vuelve a subirla.'; END IF;

  IF (SELECT count(*) FROM public.practice_submissions WHERE student_id = v_uid AND status = 'pending') >= 5 THEN
    RAISE EXCEPTION 'Ya tienes 5 prácticas esperando respuesta. Espera a que tu maestro responda alguna.';
  END IF;

  SELECT * INTO v_ent FROM public.current_entitlement(v_uid);

  SELECT ts.teacher_account_id INTO v_account
    FROM public.teacher_students ts JOIN public.teacher_accounts ta ON ta.id = ts.teacher_account_id
   WHERE ts.student_user_id = v_uid AND ts.status = 'active' AND public.studio_is_active(ta)
   ORDER BY ts.joined_at DESC NULLS LAST LIMIT 1;

  SELECT COALESCE(NULLIF(trim(p.full_name), ''), 'Alumno'),
         COALESCE(v_ent.instrument_slug, p.primary_instrument::text)
    INTO v_name, v_instrument FROM public.profiles p WHERE p.user_id = v_uid;

  INSERT INTO public.practice_submissions
    (student_id, student_name, teacher_account_id, instrument, title, notes, media_path, media_type, priority)
  VALUES (v_uid, COALESCE(v_name, 'Alumno'), v_account, COALESCE(v_instrument, v_ent.instrument_slug), trim(_title),
          NULLIF(trim(_notes), ''), _media_path, v_type, v_account IS NULL AND v_ent.plan_key = 'premium')
  RETURNING id INTO v_id;

  FOR v_to IN SELECT r.user_id FROM public.practice_reviewers(v_id) r LOOP
    PERFORM public.push_notification(v_to, 'practice_submitted', COALESCE(v_name, 'Un alumno') || ' envió una práctica',
      trim(_title), (SELECT r.link FROM public.practice_reviewers(v_id) r WHERE r.user_id = v_to LIMIT 1));
  END LOOP;
  RETURN v_id;
END $$;

-- A quién se avisa: el maestro del estudio, o los maestros del instrumento, o los administradores si no hay ninguno.
CREATE OR REPLACE FUNCTION public.practice_reviewers(_id uuid)
RETURNS TABLE(user_id uuid, link text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH s AS (SELECT * FROM public.practice_submissions WHERE id = _id),
  school AS (
    SELECT ip.user_id FROM public.instructor_profiles ip, s
     WHERE s.teacher_account_id IS NULL AND ip.status = 'approved' AND ip.instrument::text = s.instrument)
  SELECT ta.owner_user_id, '/estudio/practicas' FROM public.teacher_accounts ta, s WHERE ta.id = s.teacher_account_id
  UNION SELECT school.user_id, '/instructor/practicas' FROM school
  UNION SELECT ur.user_id, '/admin/practicas' FROM public.user_roles ur, s
   WHERE s.teacher_account_id IS NULL AND ur.role = 'admin' AND NOT EXISTS (SELECT 1 FROM school)
$$;

CREATE OR REPLACE FUNCTION public.review_practice(_id uuid, _feedback text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v public.practice_submissions;
  v_name text;
BEGIN
  SELECT * INTO v FROM public.practice_submissions WHERE id = _id FOR UPDATE;
  IF v.id IS NULL OR NOT public.can_review_practice(v.teacher_account_id, v.instrument) THEN
    RAISE EXCEPTION 'No puedes responder esta práctica.';
  END IF;
  IF v.status = 'reviewed' THEN RAISE EXCEPTION 'Esta práctica ya fue respondida.'; END IF;
  IF char_length(trim(COALESCE(_feedback, ''))) < 5 THEN RAISE EXCEPTION 'Escribe una respuesta un poco más larga.'; END IF;

  SELECT NULLIF(trim(full_name), '') INTO v_name FROM public.profiles WHERE user_id = auth.uid();
  UPDATE public.practice_submissions
     SET status = 'reviewed', feedback = trim(_feedback), reviewed_by = auth.uid(),
         reviewer_name = COALESCE(v_name, 'Tu maestro'), reviewed_at = now()
   WHERE id = _id;
  PERFORM public.push_notification(v.student_id, 'practice_reviewed', 'Tu maestro respondió tu práctica', v.title, '/portal/practicas');
END $$;

REVOKE ALL ON FUNCTION public.can_review_practice(uuid, text), public.can_submit_practice(),
  public.submit_practice(text, text, text), public.review_practice(uuid, text), public.practice_reviewers(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_review_practice(uuid, text), public.can_submit_practice(),
  public.submit_practice(text, text, text), public.review_practice(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.practice_reviewers(uuid) TO service_role;

-- Grabaciones privadas: solo las oyen el alumno y quien puede responder.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('practice-media', 'practice-media', false, 52428800, ARRAY['audio/*', 'video/*'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 52428800, allowed_mime_types = ARRAY['audio/*', 'video/*'];

CREATE POLICY "Alumno sube su practica" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'practice-media' AND (storage.foldername(name))[1] = auth.uid()::text AND public.can_submit_practice());
CREATE POLICY "Alumno oye su practica" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'practice-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Maestro oye la practica" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'practice-media' AND EXISTS (
    SELECT 1 FROM public.practice_submissions s
     WHERE s.media_path = objects.name AND public.can_review_practice(s.teacher_account_id, s.instrument)));
-- Se puede borrar lo que no se llegó a enviar o ya se retiró, no una práctica en curso.
CREATE POLICY "Alumno borra lo no enviado" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'practice-media' AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT EXISTS (SELECT 1 FROM public.practice_submissions s WHERE s.media_path = objects.name));
