-- Las portadas de los cursos se ven sin iniciar sesión (/cursos), así que van en un
-- espacio público propio. Los videos siguen en course-content, que es privado.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('course-images', 'course-images', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Admins manage course images" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Instructors upload course images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'instructor'::public.app_role));

CREATE POLICY "Instructors read own course images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'course-images' AND owner_id = auth.uid()::text AND public.has_role(auth.uid(), 'instructor'::public.app_role));

CREATE POLICY "Instructors delete own course images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'course-images' AND owner_id = auth.uid()::text AND public.has_role(auth.uid(), 'instructor'::public.app_role));
