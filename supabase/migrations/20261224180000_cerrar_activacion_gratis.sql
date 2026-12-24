-- El plan, el estado y las fechas de un estudio solo los cambia un administrador
-- o el servidor (los pagos, sin auth.uid()). El maestro sigue editando sus datos.
CREATE OR REPLACE FUNCTION public.protect_studio_billing()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'trial';
    NEW.trial_ends_at := now() + interval '14 days';
    NEW.subscription_expires_at := NULL;
    NEW.created_at := now();
  ELSE
    NEW.owner_user_id := OLD.owner_user_id;
    NEW.status := OLD.status;
    NEW.trial_ends_at := OLD.trial_ends_at;
    NEW.subscription_expires_at := OLD.subscription_expires_at;
    NEW.created_at := OLD.created_at;
    NEW.seat_limit := OLD.seat_limit;
    IF NEW.plan IS NOT DISTINCT FROM OLD.plan THEN RETURN NEW; END IF;
    IF OLD.status <> 'trial' THEN
      RAISE EXCEPTION 'Escríbenos para cambiar tu plan.';
    END IF;
  END IF;

  -- En la prueba el maestro elige plan; los cupos salen del plan, no del navegador.
  NEW.seat_limit := CASE NEW.plan::text WHEN 'academy' THEN 250 WHEN 'pro' THEN 40 ELSE 10 END;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protect_studio_billing ON public.teacher_accounts;
CREATE TRIGGER trg_protect_studio_billing BEFORE INSERT OR UPDATE ON public.teacher_accounts
  FOR EACH ROW EXECUTE FUNCTION public.protect_studio_billing();

-- Sin borrar: borrar y volver a crear el estudio reiniciaba los 14 días.
DROP POLICY IF EXISTS "Owners manage their teacher account" ON public.teacher_accounts;
CREATE POLICY "Owners view their teacher account" ON public.teacher_accounts
  FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
CREATE POLICY "Owners create their teacher account" ON public.teacher_accounts
  FOR INSERT TO authenticated WITH CHECK (owner_user_id = auth.uid());
CREATE POLICY "Owners update their teacher account" ON public.teacher_accounts
  FOR UPDATE TO authenticated USING (owner_user_id = auth.uid()) WITH CHECK (owner_user_id = auth.uid());

-- Unirse a un estudio pasa siempre por claim_studio_invite(), que revisa invitación y cupos.
DROP POLICY IF EXISTS "Students can claim their invite" ON public.teacher_students;

-- La prueba de alumno solo nace en start_trial(). Después se puede cancelar o cambiar de plan, no alargar.
DROP POLICY IF EXISTS trials_own_insert ON public.trials;
CREATE OR REPLACE FUNCTION public.protect_trial()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  NEW.user_id := OLD.user_id;
  NEW.started_at := OLD.started_at;
  NEW.ends_at := OLD.ends_at;
  NEW.converted_at := OLD.converted_at;
  IF NOT (OLD.status = 'trialing' AND NEW.status = 'canceled') THEN NEW.status := OLD.status; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_protect_trial ON public.trials;
CREATE TRIGGER trg_protect_trial BEFORE UPDATE ON public.trials
  FOR EACH ROW EXECUTE FUNCTION public.protect_trial();

-- Nadie se registra como instructor ya aprobado: la aprobación es del administrador.
DROP POLICY IF EXISTS "Anyone can request to become instructor" ON public.instructor_profiles;
CREATE POLICY "Anyone can request to become instructor" ON public.instructor_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'pending');

REVOKE EXECUTE ON FUNCTION public.protect_studio_billing(), public.protect_trial() FROM PUBLIC, anon, authenticated;
