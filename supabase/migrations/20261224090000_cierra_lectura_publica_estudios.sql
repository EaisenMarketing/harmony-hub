-- Los visitantes podían leer correo, teléfono y código de invitación de cada maestro.
-- Las páginas públicas usan studio_public_profile(), que solo expone datos de presentación.
DROP POLICY IF EXISTS "Public can read active studios for invites" ON public.teacher_accounts;
