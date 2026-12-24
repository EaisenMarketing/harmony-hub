-- Se aplica después de publicar: desde aquí solo se entra con la prueba de humano.
DROP POLICY "Anyone can submit pending applications" ON public.instructor_applications;
DROP POLICY "Anyone can create a lead" ON public.material_leads;
DROP FUNCTION public.submit_teacher_lead(text, text, text, text, text, text);
