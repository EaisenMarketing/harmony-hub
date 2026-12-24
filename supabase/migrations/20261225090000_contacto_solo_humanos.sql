-- El formulario de contacto pide tocar tres teclas de piano. La respuesta se comprueba aquí, no en la página.

CREATE TABLE public.human_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  answer text[] NOT NULL,
  ip text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz,
  sent boolean NOT NULL DEFAULT false
);
CREATE INDEX idx_human_checks_ip ON public.human_checks(ip, created_at);
ALTER TABLE public.human_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.human_checks FROM anon, authenticated;

-- Huella del origen: sirve para limitar envíos sin guardar la dirección.
CREATE OR REPLACE FUNCTION public.request_origin() RETURNS text
LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT md5('acorde' || COALESCE(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), '-'))
    FROM (SELECT COALESCE(NULLIF(current_setting('request.headers', true), ''), '{}')::json AS h) x
$$;

CREATE OR REPLACE FUNCTION public.new_human_check() RETURNS json
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid; v_keys text[]; v_ip text := public.request_origin();
BEGIN
  DELETE FROM public.human_checks WHERE created_at < now() - interval '1 day';
  IF (SELECT count(*) FROM public.human_checks WHERE ip = v_ip AND created_at > now() - interval '1 hour') >= 60 THEN RETURN NULL; END IF;
  SELECT array_agg(k) INTO v_keys FROM (SELECT k FROM unnest(ARRAY['Do','Re','Mi','Fa','Sol','La','Si']) k ORDER BY random() LIMIT 3) x;
  INSERT INTO public.human_checks (answer, ip) VALUES (v_keys, v_ip) RETURNING id INTO v_id;
  RETURN json_build_object('id', v_id, 'keys', v_keys);
END $$;

-- Devuelve: ok, human (no pasó la prueba), limit (demasiados envíos) o invalid (faltan datos).
CREATE OR REPLACE FUNCTION public.submit_contact(
  _check uuid, _keys text[], _trap text, _full_name text, _email text, _message text, _phone text DEFAULT NULL, _source text DEFAULT 'contact_page'
) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.human_checks; v_ip text := public.request_origin(); v_email text := lower(btrim(COALESCE(_email, '')));
BEGIN
  IF char_length(btrim(COALESCE(_full_name, ''))) NOT BETWEEN 2 AND 100 OR char_length(v_email) > 255
     OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(btrim(COALESCE(_message, ''))) NOT BETWEEN 10 AND 2000
     OR char_length(COALESCE(_phone, '')) > 50 OR COALESCE(_source, '') !~ '^(contact_page|support:[a-z_]{1,30})$' THEN
    RETURN 'invalid';
  END IF;
  -- Cada prueba sirve una sola vez, se acierte o no.
  UPDATE public.human_checks SET used_at = now() WHERE id = _check AND used_at IS NULL RETURNING * INTO c;
  IF c.id IS NULL OR c.created_at < now() - interval '1 hour' OR c.created_at > now() - interval '2 seconds'
     OR c.answer IS DISTINCT FROM _keys OR COALESCE(_trap, '') <> '' THEN
    RETURN 'human';
  END IF;
  IF (SELECT count(*) FROM public.human_checks WHERE ip = v_ip AND sent AND used_at > now() - interval '1 hour') >= 5
     OR (SELECT count(*) FROM public.contact_leads WHERE lower(email) = v_email AND created_at > now() - interval '1 day') >= 5 THEN
    RETURN 'limit';
  END IF;
  INSERT INTO public.contact_leads (full_name, email, phone, message, source, status)
  VALUES (btrim(_full_name), v_email, NULLIF(btrim(COALESCE(_phone, '')), ''), btrim(_message), _source, 'new');
  UPDATE public.human_checks SET sent = true WHERE id = c.id;
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.new_human_check(), public.submit_contact(uuid, text[], text, text, text, text, text, text), public.request_origin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.new_human_check(), public.submit_contact(uuid, text[], text, text, text, text, text, text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.request_origin() FROM anon, authenticated;
