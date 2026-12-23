-- Lançamento sem EAD: inscrições sem conta, financeiro manual e mensagens de
-- WhatsApp. O sistema apenas registra valores; nenhum pagamento é processado.
begin;

create table public.course_signups (
  id uuid primary key default gen_random_uuid(),
  course_id text references public.courses(id) on delete set null,
  course_title text not null check (length(trim(course_title)) between 1 and 300),
  full_name text not null check (length(trim(full_name)) between 3 and 200),
  phone text not null check (phone ~ '^\+[0-9]{8,15}$'),
  email text check (length(email) <= 254),
  profession text check (length(profession) <= 200),
  city text check (length(city) <= 200),
  message text check (length(message) <= 2000),
  status text not null default 'nova' check (status in ('nova','em_contato','confirmada','cancelada')),
  admin_notes text check (length(admin_notes) <= 4000),
  source text not null default 'site' check (source in ('site','manual')),
  lgpd_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source = 'manual' or lgpd_consent_at is not null)
);
create unique index course_signups_one_active on public.course_signups (course_id, phone, lower(full_name)) where status <> 'cancelada';
create index course_signups_created on public.course_signups (created_at desc);

create table public.finance_charges (
  id uuid primary key default gen_random_uuid(),
  signup_id uuid references public.course_signups(id) on delete restrict,
  payer_name text not null check (length(trim(payer_name)) between 1 and 200),
  payer_phone text check (payer_phone ~ '^\+[0-9]{8,15}$'),
  description text not null check (length(trim(description)) between 1 and 300),
  installment_number integer not null check (installment_number >= 1),
  installment_count integer not null check (installment_count between 1 and 60),
  amount_cents integer not null check (amount_cents > 0),
  due_date date not null,
  status text not null default 'pendente' check (status in ('pendente','paga','cancelada')),
  paid_on date,
  payment_method text check (length(payment_method) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (installment_number <= installment_count),
  check ((status = 'paga') = (paid_on is not null))
);
create index finance_charges_due on public.finance_charges (status, due_date);
create index finance_charges_signup on public.finance_charges (signup_id);

create table public.finance_expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (length(trim(description)) between 1 and 300),
  category text not null check (length(trim(category)) between 1 and 100),
  amount_cents integer not null check (amount_cents > 0),
  spent_on date not null,
  created_at timestamptz not null default now()
);
create index finance_expenses_spent on public.finance_expenses (spent_on desc);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('boas_vindas','vencimento','atraso','lembrete','livre')),
  title text not null check (length(trim(title)) between 1 and 120),
  body text not null check (length(trim(body)) between 1 and 1500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Um modelo por mensagem automática da lista; mensagens livres podem ser várias.
create unique index message_templates_one_per_kind on public.message_templates (kind) where kind <> 'livre';

-- Registra que o WhatsApp foi aberto com a mensagem, não que ela foi enviada.
create table public.message_log (
  id uuid primary key default gen_random_uuid(),
  reference_key text not null check (length(reference_key) between 1 and 200),
  signup_id uuid references public.course_signups(id) on delete cascade,
  charge_id uuid references public.finance_charges(id) on delete cascade,
  opened_by uuid,
  opened_at timestamptz not null default now()
);
create index message_log_reference on public.message_log (reference_key, opened_at desc);
create index message_log_signup on public.message_log (signup_id);
create index message_log_charge on public.message_log (charge_id);

alter table public.course_signups enable row level security;
alter table public.finance_charges enable row level security;
alter table public.finance_expenses enable row level security;
alter table public.message_templates enable row level security;
alter table public.message_log enable row level security;
revoke all on public.course_signups, public.finance_charges, public.finance_expenses, public.message_templates, public.message_log from public, anon, authenticated;
grant select, insert, update, delete on public.course_signups, public.finance_charges, public.finance_expenses, public.message_templates, public.message_log to service_role;

insert into public.message_templates (kind, title, body) values
  ('boas_vindas', 'Boas-vindas', E'Olá, {nome}! Aqui é do Instituto Figura Viva. Recebemos sua inscrição em {curso} e ficamos felizes com seu interesse.\n\nPodemos conversar por aqui para confirmar sua vaga e combinar o pagamento?'),
  ('vencimento', 'Vencimento próximo', E'Olá, {nome}! Tudo bem? Passando para lembrar que a parcela {parcela} de {curso}, no valor de {valor}, vence em {vencimento}.\n\nSe já pagou, pode desconsiderar esta mensagem.'),
  ('atraso', 'Pagamento em atraso', E'Olá, {nome}! Tudo bem? A parcela {parcela} de {curso}, no valor de {valor}, venceu em {vencimento} e ainda não consta como paga por aqui.\n\nSe já pagou, por favor nos envie o comprovante. Se precisar combinar outra data, é só responder.'),
  ('lembrete', 'Lembrete de encontro', E'Olá, {nome}! Lembrando do nosso encontro de {curso} em {data_encontro}, às {horario}. Até lá!');

create function public.assert_active_admin(p_actor uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if p_actor is null or not exists (
    select 1 from public.profiles
    where id = p_actor and is_active = true and role::text in ('admin','administrador')
  ) then
    raise exception 'Administrator required' using errcode = '42501';
  end if;
end $$;

-- Inscrição pública. Repetir o envio não cria outra linha nem revela que a
-- pessoa já estava inscrita: a resposta é a mesma.
create function public.submit_course_signup(
  p_course text, p_name text, p_phone text, p_email text,
  p_profession text, p_city text, p_message text
) returns void language plpgsql security invoker set search_path = public as $$
declare v_title text;
begin
  select title into v_title from public.courses
    where id = p_course and is_published = true and status = 'open';
  if not found then raise exception 'Enrollment closed'; end if;
  insert into public.course_signups (course_id, course_title, full_name, phone, email, profession, city, message, lgpd_consent_at)
  values (p_course, v_title, trim(p_name), p_phone, nullif(trim(p_email),''), nullif(trim(p_profession),''),
          nullif(trim(p_city),''), nullif(trim(p_message),''), now())
  on conflict (course_id, phone, lower(full_name)) where status <> 'cancelada' do nothing;
end $$;

-- p_installments: [{"dueDate":"2027-01-10","amountCents":10000}, ...]
create function public.create_finance_charges(
  p_actor uuid, p_signup uuid, p_payer text, p_phone text,
  p_description text, p_total_cents integer, p_installments jsonb
) returns integer language plpgsql security invoker set search_path = public as $$
declare v_count integer; v_sum bigint;
begin
  perform public.assert_active_admin(p_actor);
  if p_installments is null or jsonb_typeof(p_installments) <> 'array' then raise exception 'Invalid installments'; end if;
  v_count := jsonb_array_length(p_installments);
  if v_count not between 1 and 60 then raise exception 'Invalid installments'; end if;
  select sum((item->>'amountCents')::bigint) into v_sum from jsonb_array_elements(p_installments) item;
  if p_total_cents is null or p_total_cents <= 0 or v_sum is distinct from p_total_cents::bigint then
    raise exception 'Installments do not match total';
  end if;
  insert into public.finance_charges (signup_id, payer_name, payer_phone, description, installment_number, installment_count, amount_cents, due_date)
  select p_signup, trim(p_payer), p_phone, trim(p_description), item.ordinality::integer, v_count,
         (item.value->>'amountCents')::integer, (item.value->>'dueDate')::date
  from jsonb_array_elements(p_installments) with ordinality item(value, ordinality);
  return v_count;
end $$;

-- Total zero e lista vazia confirmam a vaga sem gerar cobrança (ex.: bolsa).
create function public.confirm_course_signup(
  p_actor uuid, p_signup uuid, p_total_cents integer, p_installments jsonb
) returns integer language plpgsql security invoker set search_path = public as $$
declare s public.course_signups%rowtype;
begin
  perform public.assert_active_admin(p_actor);
  select * into s from public.course_signups where id = p_signup for update;
  if not found then raise exception 'Signup not found'; end if;
  if s.status not in ('nova','em_contato') then raise exception 'Signup already decided'; end if;
  update public.course_signups set status = 'confirmada', updated_at = now() where id = p_signup;
  if p_total_cents = 0 and p_installments = '[]'::jsonb then return 0; end if;
  return public.create_finance_charges(p_actor, s.id, s.full_name, s.phone, s.course_title, p_total_cents, p_installments);
end $$;

create function public.set_course_signup_status(p_actor uuid, p_signup uuid, p_status text)
returns void language plpgsql security invoker set search_path = public as $$
declare s public.course_signups%rowtype;
begin
  perform public.assert_active_admin(p_actor);
  if p_status is null or p_status not in ('nova','em_contato','cancelada') then raise exception 'Invalid status'; end if;
  select * into s from public.course_signups where id = p_signup for update;
  if not found then raise exception 'Signup not found'; end if;
  -- Uma confirmada só pode ser cancelada: voltar atrás deixaria cobranças soltas.
  if s.status = 'confirmada' and p_status <> 'cancelada' then raise exception 'Signup already decided'; end if;
  update public.course_signups set status = p_status, updated_at = now() where id = p_signup;
  if p_status = 'cancelada' then
    update public.finance_charges set status = 'cancelada', updated_at = now()
      where signup_id = p_signup and status = 'pendente';
  end if;
end $$;

-- Exclusão a pedido da pessoa (LGPD). Pagamentos recebidos precisam ser mantidos.
create function public.delete_course_signup(p_actor uuid, p_signup uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform public.assert_active_admin(p_actor);
  perform 1 from public.course_signups where id = p_signup for update;
  if not found then raise exception 'Signup not found'; end if;
  if exists (select 1 from public.finance_charges where signup_id = p_signup and status = 'paga') then
    raise exception 'Signup has payments';
  end if;
  delete from public.finance_charges where signup_id = p_signup;
  delete from public.course_signups where id = p_signup;
end $$;

create function public.set_finance_charge(
  p_actor uuid, p_charge uuid, p_command text,
  p_paid_on date default null, p_method text default null,
  p_amount_cents integer default null, p_due_date date default null
) returns void language plpgsql security invoker set search_path = public as $$
declare c public.finance_charges%rowtype;
begin
  perform public.assert_active_admin(p_actor);
  select * into c from public.finance_charges where id = p_charge for update;
  if not found then raise exception 'Charge not found'; end if;
  if p_command = 'undo' then
    if c.status <> 'paga' then raise exception 'Charge changed'; end if;
    update public.finance_charges set status = 'pendente', paid_on = null, payment_method = null, updated_at = now() where id = p_charge;
    return;
  end if;
  if c.status <> 'pendente' then raise exception 'Charge changed'; end if;
  if p_command = 'pay' then
    if p_paid_on is null then raise exception 'Payment date required'; end if;
    update public.finance_charges set status = 'paga', paid_on = p_paid_on, payment_method = nullif(trim(p_method),''), updated_at = now() where id = p_charge;
  elsif p_command = 'cancel' then
    update public.finance_charges set status = 'cancelada', updated_at = now() where id = p_charge;
  elsif p_command = 'edit' then
    if p_amount_cents is null or p_due_date is null then raise exception 'Amount and due date required'; end if;
    update public.finance_charges set amount_cents = p_amount_cents, due_date = p_due_date, updated_at = now() where id = p_charge;
  else
    raise exception 'Invalid command';
  end if;
end $$;

-- Abrir inscrições passa a exigir um valor (integral ou Pix), e não mais o Pix:
-- sem o EAD, a cobrança é criada pela administração ao confirmar a inscrição.
create or replace function public.set_course_commercial_state(p_actor uuid,p_course text,p_command text)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare c public.courses%rowtype; visible boolean; next_status public.course_status;
begin
 if not exists(select 1 from public.profiles where id=p_actor and is_active=true and role::text in ('admin','administrador')) then raise exception 'Administrator required' using errcode='42501'; end if;
 if p_command not in ('publish','unpublish','open','close') or p_command is null then raise exception 'Invalid command'; end if;
 select * into c from public.courses where id=p_course for update;
 if not found then raise exception 'Course not found'; end if;
 if c.status='archived' then raise exception 'Archived course requires separate restoration'; end if;
 visible:=c.is_published; next_status:=c.status;
 if p_command in ('publish','open') then
  if length(trim(coalesce(c.title,'')))=0 or length(trim(coalesce(c.description,'')))=0 or length(trim(coalesce(nullif(c.cover_image_url,''),c.image_url,'')))=0 then raise exception 'Title, description and cover required'; end if;
 end if;
 case p_command
 when 'publish' then visible:=true; if c.status='draft' then next_status:='closed'; end if;
 when 'unpublish' then visible:=false; if c.status='open' then next_status:='closed'; end if;
 when 'open' then
  if not visible then raise exception 'Publish the offer before opening enrollment'; end if;
  if coalesce(c.total_price_cents,0)<=0 and coalesce(c.pix_price_cents,0)<=0 then raise exception 'Course price required'; end if;
  next_status:='open';
 when 'close' then if c.status='open' then next_status:='closed'; end if;
 end case;
 if c.is_published is distinct from visible or c.status is distinct from next_status then
  update public.courses set is_published=visible,status=next_status,content_revision=content_revision+1,updated_at=now() where id=p_course returning * into c;
 end if;
 return jsonb_build_object('id',c.id,'isPublished',c.is_published,'status',c.status,'contentRevision',c.content_revision);
end $$;

revoke all on function
  public.assert_active_admin(uuid),
  public.submit_course_signup(text,text,text,text,text,text,text),
  public.create_finance_charges(uuid,uuid,text,text,text,integer,jsonb),
  public.confirm_course_signup(uuid,uuid,integer,jsonb),
  public.set_course_signup_status(uuid,uuid,text),
  public.delete_course_signup(uuid,uuid),
  public.set_finance_charge(uuid,uuid,text,date,text,integer,date)
from public, anon, authenticated;
grant execute on function
  public.assert_active_admin(uuid),
  public.submit_course_signup(text,text,text,text,text,text,text),
  public.create_finance_charges(uuid,uuid,text,text,text,integer,jsonb),
  public.confirm_course_signup(uuid,uuid,integer,jsonb),
  public.set_course_signup_status(uuid,uuid,text),
  public.delete_course_signup(uuid,uuid),
  public.set_finance_charge(uuid,uuid,text,date,text,integer,date)
to service_role;

notify pgrst, 'reload schema';
commit;
