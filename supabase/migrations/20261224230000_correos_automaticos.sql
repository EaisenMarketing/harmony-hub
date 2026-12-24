-- Recordatorios automáticos, cada hora, contra el proyecto propio.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create or replace function public.run_email_automations()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
begin
  select value into v_secret from public.app_settings where key = 'cron_secret';
  if v_secret is null then
    return;
  end if;

  perform net.http_post(
    url := 'https://wyzkpmtkuwnhwyqopvre.supabase.co/functions/v1/email-automations',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke all on function public.run_email_automations() from public, anon, authenticated;

select cron.schedule('acorde-email-automations', '5 * * * *', $$select public.run_email_automations();$$);
