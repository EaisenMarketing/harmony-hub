-- Sin sesión solo se entra por submit_contact (con la prueba). Con sesión, soporte y planes siguen igual.
DROP POLICY "Anyone can submit contact" ON public.contact_leads;
CREATE POLICY "Signed in users submit contact" ON public.contact_leads FOR INSERT TO authenticated
  WITH CHECK (char_length(full_name) BETWEEN 2 AND 100 AND char_length(email) BETWEEN 5 AND 255 AND char_length(message) BETWEEN 10 AND 2000);
