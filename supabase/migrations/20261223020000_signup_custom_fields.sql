-- Perguntas de inscrição por curso e respostas de cada inscrito.
begin;

alter table public.courses
  add column signup_fields jsonb not null default '[]'::jsonb
  check (jsonb_typeof(signup_fields) = 'array');
alter table public.course_signups
  add column answers jsonb not null default '[]'::jsonb
  check (jsonb_typeof(answers) = 'array' and pg_column_size(answers) <= 200000);

drop function public.submit_course_signup(text, text, text, text, text, text, text);
create function public.submit_course_signup(
  p_course text, p_name text, p_phone text, p_email text,
  p_profession text, p_city text, p_message text, p_answers jsonb default '[]'::jsonb
) returns void language plpgsql security invoker set search_path = public as $$
declare v_title text;
begin
  select title into v_title from public.courses
    where id = p_course and is_published = true and status = 'open';
  if not found then raise exception 'Enrollment closed'; end if;
  insert into public.course_signups (course_id, course_title, full_name, phone, email, profession, city, message, answers, lgpd_consent_at)
  values (p_course, v_title, trim(p_name), p_phone, nullif(trim(p_email),''), nullif(trim(p_profession),''),
          nullif(trim(p_city),''), nullif(trim(p_message),''), coalesce(p_answers, '[]'::jsonb), now())
  on conflict (course_id, phone, lower(full_name)) where status <> 'cancelada' do nothing;
end $$;

revoke all on function public.submit_course_signup(text, text, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_course_signup(text, text, text, text, text, text, text, jsonb) to service_role;

notify pgrst, 'reload schema';
commit;
