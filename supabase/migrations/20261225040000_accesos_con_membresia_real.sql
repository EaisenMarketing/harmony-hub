-- Comunidad y videos de cursos: el acceso sale de la membresía vigente (current_entitlement),
-- no del plan antiguo guardado en el perfil.

CREATE OR REPLACE FUNCTION public.has_pro_access(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT COALESCE((SELECT e.is_admin OR (e.status = 'active' AND e.plan_key IN ('pro', 'premium'))
                     FROM public.current_entitlement(_user_id) e), false)
$$;

CREATE OR REPLACE FUNCTION public.has_course_access(_user_id uuid, _course_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    public.has_role(_user_id, 'admin')
    OR EXISTS (SELECT 1 FROM public.courses c WHERE c.id = _course_id AND c.instructor_id = _user_id)
    -- Curso comprado aparte.
    OR EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.user_id = _user_id AND e.course_id = _course_id
        AND e.status = 'active' AND (e.expires_at IS NULL OR e.expires_at > now())
    )
    -- Membresía o prueba vigente, y curso publicado de su instrumento.
    OR EXISTS (
      SELECT 1
        FROM public.current_entitlement(_user_id) ent
        JOIN public.courses c ON c.id = _course_id AND c.is_published
        LEFT JOIN public.profiles p ON p.user_id = _user_id
       WHERE ent.status IN ('active', 'trialing')
         AND c.instrument::text = COALESCE(p.primary_instrument, ent.instrument_slug)
    );
$$;

-- Una sola comprobación por consulta, en lugar de una por cada publicación.
ALTER POLICY "Pro users view posts" ON public.community_posts USING ((SELECT public.has_pro_access(auth.uid())));
ALTER POLICY "Pro users view comments" ON public.community_comments USING ((SELECT public.has_pro_access(auth.uid())));
ALTER POLICY "Pro users view likes" ON public.community_likes USING ((SELECT public.has_pro_access(auth.uid())));

-- Nombre y foto de quienes participan en la comunidad (los perfiles son privados).
-- Quien se registró sin nombre tiene ahí su correo: no se muestra.
CREATE OR REPLACE FUNCTION public.community_authors(_ids uuid[])
 RETURNS TABLE(user_id uuid, full_name text, avatar_url text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT p.user_id, CASE WHEN p.full_name LIKE '%@%' THEN NULL ELSE NULLIF(trim(p.full_name), '') END, p.avatar_url
    FROM public.profiles p
   WHERE p.user_id = ANY (_ids)
     AND public.has_pro_access(auth.uid())
     AND (EXISTS (SELECT 1 FROM public.community_posts x WHERE x.user_id = p.user_id)
          OR EXISTS (SELECT 1 FROM public.community_comments x WHERE x.user_id = p.user_id))
$$;
REVOKE ALL ON FUNCTION public.community_authors(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_authors(uuid[]) TO authenticated;
