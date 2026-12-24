-- La prueba de las teclas también en: solicitud de maestro, material gratis y páginas de los estudios.

ALTER TABLE public.human_checks ADD COLUMN IF NOT EXISTS form text;

-- Cada visita al formulario gasta una: 200 por hora alcanza para un salón con el mismo internet (los envíos tienen su propio tope).
CREATE OR REPLACE FUNCTION public.new_human_check() RETURNS json
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid; v_keys text[]; v_ip text := public.request_origin();
BEGIN
  DELETE FROM public.human_checks WHERE created_at < now() - interval '1 day';
  IF (SELECT count(*) FROM public.human_checks WHERE ip = v_ip AND created_at > now() - interval '1 hour') >= 200 THEN RETURN NULL; END IF;
  SELECT array_agg(k) INTO v_keys FROM (SELECT k FROM unnest(ARRAY['Do','Re','Mi','Fa','Sol','La','Si']) k ORDER BY random() LIMIT 3) x;
  INSERT INTO public.human_checks (answer, ip) VALUES (v_keys, v_ip) RETURNING id INTO v_id;
  RETURN json_build_object('id', v_id, 'keys', v_keys);
END $$;

-- Gasta la prueba (sirve una vez, se acierte o no). NULL = pasa; si no, 'human' o 'limit'.
CREATE OR REPLACE FUNCTION public.human_gate(_check uuid, _keys text[], _trap text, _form text, _max_hour int) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.human_checks; v_ip text := public.request_origin();
BEGIN
  UPDATE public.human_checks SET used_at = now(), form = _form WHERE id = _check AND used_at IS NULL RETURNING * INTO c;
  IF c.id IS NULL OR c.created_at < now() - interval '1 hour' OR c.created_at > now() - interval '2 seconds'
     OR c.answer IS DISTINCT FROM _keys OR COALESCE(_trap, '') <> '' THEN
    RETURN 'human';
  END IF;
  IF (SELECT count(*) FROM public.human_checks h WHERE h.ip = v_ip AND h.form = _form AND h.sent AND h.used_at > now() - interval '1 hour') >= _max_hour THEN
    RETURN 'limit';
  END IF;
  UPDATE public.human_checks SET sent = true WHERE id = c.id;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.valid_email(_email text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT COALESCE(char_length(_email) <= 255 AND _email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$', false)
$$;

CREATE OR REPLACE FUNCTION public.submit_contact(
  _check uuid, _keys text[], _trap text, _full_name text, _email text, _message text, _phone text DEFAULT NULL, _source text DEFAULT 'contact_page'
) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_email text := lower(btrim(COALESCE(_email, ''))); v_no text;
BEGIN
  IF char_length(btrim(COALESCE(_full_name, ''))) NOT BETWEEN 2 AND 100 OR NOT public.valid_email(v_email)
     OR char_length(btrim(COALESCE(_message, ''))) NOT BETWEEN 10 AND 2000
     OR char_length(COALESCE(_phone, '')) > 50 OR COALESCE(_source, '') !~ '^(contact_page|support:[a-z_]{1,30})$' THEN
    RETURN 'invalid';
  END IF;
  v_no := public.human_gate(_check, _keys, _trap, 'contact', 5);
  IF v_no IS NOT NULL THEN RETURN v_no; END IF;
  IF (SELECT count(*) FROM public.contact_leads WHERE lower(email) = v_email AND created_at > now() - interval '1 day') >= 5 THEN RETURN 'limit'; END IF;
  INSERT INTO public.contact_leads (full_name, email, phone, message, source, status)
  VALUES (btrim(_full_name), v_email, NULLIF(btrim(COALESCE(_phone, '')), ''), btrim(_message), _source, 'new');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.submit_teacher_application(
  _check uuid, _keys text[], _trap text, _full_name text, _email text, _instrument text, _years int, _bio text,
  _phone text DEFAULT NULL, _video_url text DEFAULT NULL, _class_url text DEFAULT NULL, _availability text DEFAULT NULL, _timezone text DEFAULT NULL
) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_email text := lower(btrim(COALESCE(_email, ''))); v_no text;
BEGIN
  IF char_length(btrim(COALESCE(_full_name, ''))) NOT BETWEEN 2 AND 200 OR NOT public.valid_email(v_email)
     OR char_length(btrim(COALESCE(_instrument, ''))) NOT BETWEEN 2 AND 50 OR _years IS NULL OR _years NOT BETWEEN 0 AND 70
     OR char_length(btrim(COALESCE(_bio, ''))) NOT BETWEEN 60 AND 5000 OR char_length(COALESCE(_phone, '')) > 50
     OR char_length(COALESCE(_availability, '')) > 2000 OR char_length(COALESCE(_timezone, '')) > 60
     OR COALESCE(_video_url, 'https://') !~* '^https?://\S*$' OR COALESCE(_class_url, 'https://') !~* '^https?://\S*$'
     OR char_length(COALESCE(_video_url, '')) > 500 OR char_length(COALESCE(_class_url, '')) > 500 THEN
    RETURN 'invalid';
  END IF;
  v_no := public.human_gate(_check, _keys, _trap, 'teacher', 5);
  IF v_no IS NOT NULL THEN RETURN v_no; END IF;
  IF (SELECT count(*) FROM public.instructor_applications WHERE lower(email) = v_email AND created_at > now() - interval '1 day') >= 3 THEN RETURN 'limit'; END IF;
  INSERT INTO public.instructor_applications
    (full_name, email, phone, instrument, years_experience, bio, presentation_video_url, sample_class_url, availability, timezone)
  VALUES (btrim(_full_name), v_email, NULLIF(btrim(_phone), ''), btrim(_instrument), _years, btrim(_bio), _video_url, _class_url,
          NULLIF(btrim(_availability), ''), COALESCE(NULLIF(_timezone, ''), 'America/Los_Angeles'));
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.submit_material_lead(
  _check uuid, _keys text[], _trap text, _material_id uuid, _full_name text, _email text, _phone text DEFAULT NULL, _instagram text DEFAULT NULL
) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_email text := lower(btrim(COALESCE(_email, ''))); v_no text;
BEGIN
  IF char_length(btrim(COALESCE(_full_name, ''))) NOT BETWEEN 1 AND 200 OR NOT public.valid_email(v_email)
     OR char_length(COALESCE(_phone, '')) > 50 OR char_length(COALESCE(_instagram, '')) > 100
     OR NOT EXISTS (SELECT 1 FROM public.free_materials WHERE id = _material_id AND is_active) THEN
    RETURN 'invalid';
  END IF;
  v_no := public.human_gate(_check, _keys, _trap, 'material', 20);
  IF v_no IS NOT NULL THEN RETURN v_no; END IF;
  INSERT INTO public.material_leads (material_id, full_name, email, phone, instagram_handle, source, status)
  VALUES (_material_id, btrim(_full_name), v_email, NULLIF(btrim(_phone), ''), NULLIF(btrim(_instagram), ''), 'landing_free_material', 'new');
  RETURN 'ok';
END $$;

-- Hasta 30 por hora desde el mismo lugar: un maestro puede apuntar a todo un salón con el mismo internet.
CREATE OR REPLACE FUNCTION public.submit_studio_lead(
  _check uuid, _keys text[], _trap text, _invite_code text, _full_name text, _email text,
  _phone text DEFAULT NULL, _instrument text DEFAULT NULL, _message text DEFAULT NULL
) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.teacher_accounts; v_email text := lower(btrim(COALESCE(_email, ''))); v_no text;
BEGIN
  SELECT * INTO a FROM public.teacher_accounts WHERE invite_code = _invite_code LIMIT 1;
  IF a.id IS NULL OR char_length(btrim(COALESCE(_full_name, ''))) NOT BETWEEN 1 AND 200 OR NOT public.valid_email(v_email)
     OR char_length(COALESCE(_phone, '')) > 50 OR char_length(COALESCE(_instrument, '')) > 100 OR char_length(COALESCE(_message, '')) > 2000 THEN
    RETURN 'invalid';
  END IF;
  v_no := public.human_gate(_check, _keys, _trap, 'studio', 30);
  IF v_no IS NOT NULL THEN RETURN v_no; END IF;
  INSERT INTO public.teacher_leads (teacher_account_id, full_name, email, phone, instrument, message, source, stage)
  VALUES (a.id, btrim(_full_name), v_email, NULLIF(btrim(_phone), ''), COALESCE(NULLIF(btrim(_instrument), ''), a.primary_instrument),
          NULLIF(btrim(_message), ''), 'form', 'new');
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.human_gate(uuid, text[], text, text, int) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION
  public.submit_teacher_application(uuid, text[], text, text, text, text, int, text, text, text, text, text, text),
  public.submit_material_lead(uuid, text[], text, uuid, text, text, text, text),
  public.submit_studio_lead(uuid, text[], text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  public.submit_teacher_application(uuid, text[], text, text, text, text, int, text, text, text, text, text, text),
  public.submit_material_lead(uuid, text[], text, uuid, text, text, text, text),
  public.submit_studio_lead(uuid, text[], text, text, text, text, text, text, text) TO anon, authenticated;
