-- Una tarea puede llevar un chart o una partitura del maestro.
ALTER TABLE public.teacher_assignments
  ADD COLUMN IF NOT EXISTS score_id uuid REFERENCES public.scores(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS teacher_assignments_score_id_idx ON public.teacher_assignments(score_id);

-- El alumno solo puede leer lo que su propio maestro le mandó, y solo si es del maestro.
CREATE OR REPLACE FUNCTION public.is_homework_score(_score_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.teacher_assignments t
      JOIN public.teacher_students s ON s.id = t.teacher_student_id AND s.teacher_account_id = t.teacher_account_id
      JOIN public.teacher_accounts a ON a.id = t.teacher_account_id
      JOIN public.scores sc ON sc.id = t.score_id AND sc.user_id = a.owner_user_id
     WHERE t.score_id = _score_id AND s.student_user_id = auth.uid() AND s.status = 'active'
  )
$$;
REVOKE ALL ON FUNCTION public.is_homework_score(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_homework_score(uuid) TO authenticated;

DROP POLICY IF EXISTS "Students can view homework scores" ON public.scores;
CREATE POLICY "Students can view homework scores" ON public.scores
  FOR SELECT TO authenticated USING (public.is_homework_score(id));
