-- Comunidad con niveles: títulos, fijados, respuestas, me gusta en comentarios, puntos y clasificación.
-- Los puntos se calculan siempre en el servidor a partir de lo que existe: si se borra algo, sus puntos se van.

ALTER TABLE public.community_posts
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT community_posts_user_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT community_posts_title_len CHECK (title IS NULL OR char_length(title) BETWEEN 1 AND 120),
  ADD CONSTRAINT community_posts_content_len CHECK (char_length(btrim(content)) BETWEEN 1 AND 5000),
  ADD CONSTRAINT community_posts_tag_ok CHECK (tag IN ('general','progress','question','cover','tip','announcement')),
  ADD CONSTRAINT community_posts_image_ok CHECK (image_url IS NULL OR image_url LIKE 'https://wyzkpmtkuwnhwyqopvre.supabase.co/storage/v1/object/public/community-media/%');

ALTER TABLE public.community_comments
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.community_comments(id) ON DELETE CASCADE,
  ADD CONSTRAINT community_comments_user_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT community_comments_len CHECK (char_length(btrim(content)) BETWEEN 1 AND 2000);
CREATE INDEX IF NOT EXISTS idx_community_comments_user ON public.community_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_parent ON public.community_comments(parent_id);

ALTER TABLE public.community_likes
  ADD CONSTRAINT community_likes_user_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE TABLE public.community_comment_likes (
  comment_id uuid NOT NULL REFERENCES public.community_comments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);
ALTER TABLE public.community_comment_likes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_comment_likes FROM anon;
GRANT SELECT, INSERT, DELETE ON public.community_comment_likes TO authenticated;
CREATE POLICY "Pro users view comment likes" ON public.community_comment_likes FOR SELECT TO authenticated
  USING ((SELECT public.has_pro_access(auth.uid())));
CREATE POLICY "Pro users like comments" ON public.community_comment_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.has_pro_access(auth.uid()));
CREATE POLICY "Users unlike own comments likes" ON public.community_comment_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Último nivel avisado a cada alumno. Solo lo usa el servidor.
CREATE TABLE public.community_levels (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  level int NOT NULL DEFAULT 1
);
ALTER TABLE public.community_levels ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.community_levels FROM anon, authenticated;

-- ---------------------------------------------------------------- reglas al escribir

CREATE OR REPLACE FUNCTION public.guard_community_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_admin boolean; v_parent public.community_comments;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  v_admin := public.has_role(auth.uid(), 'admin');

  IF TG_OP = 'UPDATE' THEN
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_at := now();
  END IF;

  IF TG_TABLE_NAME = 'community_posts' THEN
    IF NOT v_admin THEN
      NEW.pinned := CASE WHEN TG_OP = 'UPDATE' THEN OLD.pinned ELSE false END;
      IF NEW.tag = 'announcement' THEN RAISE EXCEPTION 'Solo la escuela puede publicar avisos'; END IF;
      IF TG_OP = 'INSERT' AND (SELECT count(*) FROM public.community_posts
          WHERE user_id = NEW.user_id AND created_at > now() - interval '1 hour') >= 10 THEN
        RAISE EXCEPTION 'Publicaste mucho en poco tiempo. Espera un rato.';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'community_comments' THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.post_id := OLD.post_id;
      NEW.parent_id := OLD.parent_id;
    ELSE
      IF NEW.parent_id IS NOT NULL THEN
        SELECT * INTO v_parent FROM public.community_comments WHERE id = NEW.parent_id;
        IF v_parent.id IS NULL OR v_parent.post_id <> NEW.post_id THEN RAISE EXCEPTION 'Ese comentario ya no existe'; END IF;
        NEW.parent_id := COALESCE(v_parent.parent_id, v_parent.id); -- un solo nivel de respuestas
      END IF;
      IF NOT v_admin AND (SELECT count(*) FROM public.community_comments
          WHERE user_id = NEW.user_id AND created_at > now() - interval '1 hour') >= 60 THEN
        RAISE EXCEPTION 'Comentaste mucho en poco tiempo. Espera un rato.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_guard_community_posts BEFORE INSERT OR UPDATE ON public.community_posts FOR EACH ROW EXECUTE FUNCTION public.guard_community_write();
CREATE TRIGGER trg_guard_community_comments BEFORE INSERT OR UPDATE ON public.community_comments FOR EACH ROW EXECUTE FUNCTION public.guard_community_write();
CREATE TRIGGER trg_guard_community_likes BEFORE INSERT ON public.community_likes FOR EACH ROW EXECUTE FUNCTION public.guard_community_write();
CREATE TRIGGER trg_guard_community_comment_likes BEFORE INSERT ON public.community_comment_likes FOR EACH ROW EXECUTE FUNCTION public.guard_community_write();

-- ---------------------------------------------------------------- puntos y niveles

-- Publicar 5 (hasta 3 al día), comentar a otro 2 (hasta 10 al día), me gusta recibido 2, lección completada 5.
CREATE OR REPLACE FUNCTION public.community_points(_since timestamptz DEFAULT NULL, _only uuid DEFAULT NULL)
RETURNS TABLE(user_id uuid, points int) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH ev AS (
    SELECT p.user_id, 5 AS pts, p.created_at AS at, row_number() OVER (PARTITION BY p.user_id, p.created_at::date ORDER BY p.created_at) AS n, 3 AS cap
      FROM community_posts p WHERE _only IS NULL OR p.user_id = _only
    UNION ALL
    SELECT c.user_id, 2, c.created_at, row_number() OVER (PARTITION BY c.user_id, c.created_at::date ORDER BY c.created_at), 10
      FROM community_comments c JOIN community_posts p ON p.id = c.post_id
     WHERE p.user_id <> c.user_id AND (_only IS NULL OR c.user_id = _only)
    UNION ALL
    SELECT p.user_id, 2, l.created_at, 1, 1
      FROM community_likes l JOIN community_posts p ON p.id = l.post_id
     WHERE l.user_id <> p.user_id AND (_only IS NULL OR p.user_id = _only)
    UNION ALL
    SELECT c.user_id, 2, l.created_at, 1, 1
      FROM community_comment_likes l JOIN community_comments c ON c.id = l.comment_id
     WHERE l.user_id <> c.user_id AND (_only IS NULL OR c.user_id = _only)
    UNION ALL
    SELECT u.user_id, 5, COALESCE(u.last_watched_at, u.created_at), 1, 1
      FROM user_progress u WHERE u.completed AND (_only IS NULL OR u.user_id = _only)
  )
  SELECT ev.user_id, sum(pts)::int FROM ev
   WHERE n <= cap AND (_since IS NULL OR at >= _since) GROUP BY ev.user_id
$$;

CREATE OR REPLACE FUNCTION public.community_level(_points int) RETURNS int
LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT count(*)::int FROM unnest(ARRAY[0,10,30,70,150,300,600,1200,2400]) t WHERE t <= COALESCE(_points, 0)
$$;

DROP FUNCTION public.community_authors(uuid[]);
CREATE FUNCTION public.community_authors(_ids uuid[])
RETURNS TABLE(user_id uuid, full_name text, avatar_url text, level int, instrument text, is_team boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.user_id,
         CASE WHEN p.full_name LIKE '%@%' THEN NULL ELSE NULLIF(trim(p.full_name), '') END,
         p.avatar_url,
         public.community_level((SELECT cp.points FROM public.community_points(NULL, p.user_id) cp)),
         public.active_instrument(p.user_id)::text,
         public.has_role(p.user_id, 'admin')
           OR EXISTS (SELECT 1 FROM public.instructor_profiles i WHERE i.user_id = p.user_id AND i.status = 'approved')
    FROM public.profiles p
   WHERE p.user_id = ANY (_ids)
     AND public.has_pro_access(auth.uid())
     AND (EXISTS (SELECT 1 FROM public.community_posts x WHERE x.user_id = p.user_id)
          OR EXISTS (SELECT 1 FROM public.community_comments x WHERE x.user_id = p.user_id))
$$;

-- Los diez primeros y tu lugar. Solo aparecen quienes participan; el equipo de la escuela no compite.
CREATE OR REPLACE FUNCTION public.community_ranking(_days int DEFAULT NULL)
RETURNS TABLE(user_id uuid, full_name text, avatar_url text, instrument text, points int, total int, level int, place int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH period AS (
    SELECT * FROM public.community_points(CASE WHEN _days IS NULL THEN NULL ELSE now() - make_interval(days => LEAST(GREATEST(_days, 1), 365)) END)
  ), totals AS (SELECT * FROM public.community_points()),
  ranked AS (
    SELECT p.user_id, p.points, rank() OVER (ORDER BY p.points DESC)::int AS place FROM period p
     WHERE NOT public.has_role(p.user_id, 'admin')
       AND (EXISTS (SELECT 1 FROM public.community_posts x WHERE x.user_id = p.user_id)
            OR EXISTS (SELECT 1 FROM public.community_comments x WHERE x.user_id = p.user_id))
  )
  SELECT pr.user_id, CASE WHEN pr.full_name LIKE '%@%' THEN NULL ELSE NULLIF(trim(pr.full_name), '') END, pr.avatar_url,
         public.active_instrument(pr.user_id)::text, COALESCE(r.points, 0), COALESCE(t.points, 0), public.community_level(t.points), r.place
    FROM public.profiles pr
    LEFT JOIN ranked r ON r.user_id = pr.user_id
    LEFT JOIN totals t ON t.user_id = pr.user_id
   WHERE public.has_pro_access(auth.uid()) AND (r.place <= 10 OR pr.user_id = auth.uid())
   ORDER BY r.place NULLS LAST, pr.user_id
   LIMIT 30
$$;

-- ---------------------------------------------------------------- avisos

CREATE OR REPLACE FUNCTION public.community_check_level(_user_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_level int; v_old int;
BEGIN
  v_level := public.community_level((SELECT points FROM public.community_points(NULL, _user_id)));
  SELECT level INTO v_old FROM public.community_levels WHERE user_id = _user_id;
  -- Se guarda el más alto: borrar y volver a publicar no repite el aviso.
  INSERT INTO public.community_levels (user_id, level) VALUES (_user_id, v_level)
    ON CONFLICT (user_id) DO UPDATE SET level = GREATEST(community_levels.level, EXCLUDED.level);
  IF v_level > COALESCE(v_old, 1) THEN
    PERFORM public.push_notification(_user_id, 'community_level', 'Subiste al nivel ' || v_level,
      'Sigue participando para llegar al siguiente.', '/portal/comunidad');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.after_community_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_author uuid; v_parent uuid; v_name text; v_link text;
BEGIN
  IF TG_TABLE_NAME = 'community_posts' THEN
    PERFORM public.community_check_level(NEW.user_id);
  ELSIF TG_TABLE_NAME = 'community_likes' THEN
    SELECT user_id INTO v_author FROM community_posts WHERE id = NEW.post_id;
    IF v_author <> NEW.user_id THEN PERFORM public.community_check_level(v_author); END IF;
  ELSIF TG_TABLE_NAME = 'community_comment_likes' THEN
    SELECT user_id INTO v_author FROM community_comments WHERE id = NEW.comment_id;
    IF v_author <> NEW.user_id THEN PERFORM public.community_check_level(v_author); END IF;
  ELSE
    SELECT user_id INTO v_author FROM community_posts WHERE id = NEW.post_id;
    SELECT CASE WHEN full_name LIKE '%@%' THEN NULL ELSE NULLIF(trim(full_name), '') END INTO v_name FROM profiles WHERE user_id = NEW.user_id;
    v_name := COALESCE(v_name, 'Un alumno');
    v_link := '/portal/comunidad?post=' || NEW.post_id;
    IF NEW.parent_id IS NOT NULL THEN SELECT user_id INTO v_parent FROM community_comments WHERE id = NEW.parent_id; END IF;
    IF v_author <> NEW.user_id THEN
      PERFORM public.push_notification(v_author, 'community_comment', v_name || ' comentó tu publicación', left(NEW.content, 160), v_link);
      PERFORM public.community_check_level(NEW.user_id);
    END IF;
    IF v_parent IS NOT NULL AND v_parent <> NEW.user_id AND v_parent <> v_author THEN
      PERFORM public.push_notification(v_parent, 'community_comment', v_name || ' respondió tu comentario', left(NEW.content, 160), v_link);
    END IF;
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER trg_after_community_posts AFTER INSERT ON public.community_posts FOR EACH ROW EXECUTE FUNCTION public.after_community_write();
CREATE TRIGGER trg_after_community_comments AFTER INSERT ON public.community_comments FOR EACH ROW EXECUTE FUNCTION public.after_community_write();
CREATE TRIGGER trg_after_community_likes AFTER INSERT ON public.community_likes FOR EACH ROW EXECUTE FUNCTION public.after_community_write();
CREATE TRIGGER trg_after_community_comment_likes AFTER INSERT ON public.community_comment_likes FOR EACH ROW EXECUTE FUNCTION public.after_community_write();

REVOKE ALL ON FUNCTION public.community_points(timestamptz, uuid), public.community_check_level(uuid), public.guard_community_write(), public.after_community_write() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.community_authors(uuid[]), public.community_ranking(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_authors(uuid[]), public.community_ranking(int) TO authenticated;

-- Las fotos de la comunidad: solo imágenes, hasta 8 MB y solo de quien tiene acceso.
UPDATE storage.buckets SET file_size_limit = 8388608, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif'] WHERE id = 'community-media';
DROP POLICY "Auth users upload community media" ON storage.objects;
CREATE POLICY "Auth users upload community media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'community-media' AND auth.uid()::text = (storage.foldername(name))[1] AND public.has_pro_access(auth.uid()));
