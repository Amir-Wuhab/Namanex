-- NamaNex Release 1: accounts, applications, cohorts, fees, public content, enquiries.
-- Every table has row-level security. Decisions go through functions that check for an admin.

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  city text not null default '' check (char_length(city) <= 120),
  role text not null default 'member' check (role in ('member', 'trainer', 'admin')),
  created_at timestamptz not null default now()
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed', 'running', 'completed')),
  schedule text not null default '',
  starts_on date,
  apply_by date,
  capacity int not null default 30 check (capacity between 1 and 1000),
  fee_etb int not null default 3000 check (fee_etb >= 0),
  created_at timestamptz not null default now()
);
-- Only one cohort can take applications at a time.
create unique index one_open_cohort on public.cohorts (status) where status = 'open';

-- Kept apart from cohorts so account numbers are never public.
create table public.payment_details (
  cohort_id uuid primary key references public.cohorts (id) on delete cascade,
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  instructions text not null default '',
  qr_image text not null default '' check (qr_image = '' or (char_length(qr_image) <= 400000 and qr_image ~ '^data:image/(png|jpeg|webp);base64,'))
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id),
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'accepted', 'waitlisted', 'declined')),
  group_type text not null default '' check (group_type in ('', 'university', 'high_school', 'community')),
  background text not null default '' check (char_length(background) <= 3000),
  motivation text not null default '' check (char_length(motivation) <= 3000),
  availability text not null default '' check (char_length(availability) <= 1000),
  internet_access text not null default '' check (internet_access in ('', 'reliable', 'sometimes', 'limited')),
  idea text not null default '' check (char_length(idea) <= 3000),
  waiver_requested boolean not null default false,
  waiver_reason text not null default '' check (char_length(waiver_reason) <= 1000),
  consent boolean not null default false,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  decided_at timestamptz,
  unique (user_id, cohort_id)
);
create index applications_cohort on public.applications (cohort_id, status);

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index application_notes_app on public.application_notes (application_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  amount_etb int not null check (amount_etb > 0),
  receipt_path text not null unique,
  status text not null default 'submitted' check (status in ('submitted', 'confirmed', 'rejected')),
  review_note text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id)
);
create index payments_app on public.payments (application_id);

create table public.fee_waivers (
  application_id uuid primary key references public.applications (id) on delete cascade,
  granted_by uuid not null references public.profiles (id),
  reason text not null default '',
  created_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 1 and 300),
  answer text not null check (char_length(answer) between 1 and 3000),
  sort int not null default 0,
  published boolean not null default false
);
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  title text not null default '',
  bio text not null default '',
  sort int not null default 0,
  published boolean not null default false
);
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  headline text not null default '',
  body text not null default '',
  consent_confirmed boolean not null default false,
  sort int not null default 0,
  published boolean not null default false,
  constraint story_needs_consent check (not published or consent_confirmed)
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '',
  sort int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'mentor', 'lecturer', 'institution', 'investor')),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200 and position('@' in email) > 1),
  organisation text not null default '' check (char_length(organisation) <= 200),
  message text not null check (char_length(message) between 1 and 3000),
  status text not null default 'new' check (status in ('new', 'handled')),
  created_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- Helpers ----------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can do this' using errcode = '42501';
  end if;
end $$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.sync_user_email();

-- An application can only be started or submitted while its cohort is open.
create function public.guard_application() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c public.cohorts;
begin
  if tg_op = 'INSERT' or (old.status = 'draft' and new.status = 'submitted') then
    select * into c from public.cohorts where id = new.cohort_id;
    if c.status is distinct from 'open'
       or (c.apply_by is not null and c.apply_by < (now() at time zone 'Africa/Addis_Ababa')::date) then
      raise exception 'Applications for this cohort are closed' using errcode = 'P0001';
    end if;
  end if;
  if new.status = 'submitted' and (tg_op = 'INSERT' or old.status = 'draft') then
    if new.group_type = '' or btrim(new.background) = '' or btrim(new.motivation) = ''
       or btrim(new.availability) = '' or new.internet_access = '' or not new.consent
       or (new.waiver_requested and btrim(new.waiver_reason) = '') then
      raise exception 'Complete every required answer before submitting' using errcode = 'P0001';
    end if;
    new.submitted_at := now();
  end if;
  return new;
end $$;
create trigger guard_application before insert or update on public.applications
  for each row execute function public.guard_application();

-- ---------- Admin decisions ----------
create function public.decide_application(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.applications; cap int; taken int;
begin
  perform public.require_admin();
  if p_status is null or p_status not in ('accepted', 'waitlisted', 'declined') then
    raise exception 'Unknown decision' using errcode = 'P0001';
  end if;
  select * into a from public.applications where id = p_id for update;
  if a.id is null or a.status = 'draft' then
    raise exception 'This application has not been submitted' using errcode = 'P0001';
  end if;
  if p_status = 'accepted' and a.status <> 'accepted' then
    -- Lock the cohort so two admins cannot fill the last place twice.
    select capacity into cap from public.cohorts where id = a.cohort_id for update;
    select count(*) into taken from public.applications where cohort_id = a.cohort_id and status = 'accepted';
    if taken >= cap then
      raise exception 'This cohort is full' using errcode = 'P0001';
    end if;
  end if;
  update public.applications set status = p_status, decided_at = now() where id = p_id;
  insert into public.activity_log (actor_id, action, entity, entity_id, detail)
  values (auth.uid(), 'decide', 'application', p_id, jsonb_build_object('from', a.status, 'to', p_status));
end $$;

create function public.review_payment(p_id uuid, p_status text, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_status is null or p_status not in ('confirmed', 'rejected') then
    raise exception 'Unknown decision' using errcode = 'P0001';
  end if;
  update public.payments
     set status = p_status, review_note = left(coalesce(p_note, ''), 500), reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_id;
  if not found then raise exception 'Payment not found' using errcode = 'P0001'; end if;
  insert into public.activity_log (actor_id, action, entity, entity_id, detail)
  values (auth.uid(), 'review', 'payment', p_id, jsonb_build_object('to', p_status));
end $$;

create function public.set_waiver(p_application uuid, p_granted boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_granted then
    insert into public.fee_waivers (application_id, granted_by, reason)
    values (p_application, auth.uid(), left(coalesce(p_reason, ''), 500))
    on conflict (application_id) do update set granted_by = excluded.granted_by, reason = excluded.reason;
  else
    delete from public.fee_waivers where application_id = p_application;
  end if;
  insert into public.activity_log (actor_id, action, entity, entity_id, detail)
  values (auth.uid(), 'waiver', 'application', p_application, jsonb_build_object('granted', p_granted));
end $$;

create function public.set_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  -- Serialise role changes so two admins cannot remove each other at once.
  perform 1 from public.profiles where role = 'admin' order by id for update;
  if p_role is null or p_role not in ('member', 'trainer', 'admin') then
    raise exception 'Unknown role' using errcode = 'P0001';
  end if;
  if p_role <> 'admin' and not exists (select 1 from public.profiles where role = 'admin' and id <> p_user) then
    raise exception 'NamaNex needs at least one admin' using errcode = 'P0001';
  end if;
  update public.profiles set role = p_role where id = p_user;
  insert into public.activity_log (actor_id, action, entity, entity_id, detail)
  values (auth.uid(), 'role', 'profile', p_user, jsonb_build_object('to', p_role));
end $$;

create function public.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.activity_log (actor_id, action, entity, entity_id)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(r ->> 'id', r ->> 'cohort_id')::uuid);
  return null;
end $$;
create trigger log_cohorts after insert or update or delete on public.cohorts for each row execute function public.log_change();
create trigger log_payment_details after insert or update or delete on public.payment_details for each row execute function public.log_change();
create trigger log_stories after insert or update or delete on public.stories for each row execute function public.log_change();

-- ---------- Views ----------
create view public.open_cohort with (security_invoker = true) as
  select id, name, schedule, starts_on, apply_by, capacity, fee_etb
    from public.cohorts
   where status = 'open'
     and (apply_by is null or apply_by >= (now() at time zone 'Africa/Addis_Ababa')::date);

create view public.application_overview with (security_invoker = true) as
  select a.*, p.full_name, p.email, p.phone, p.city,
         c.name as cohort_name, c.fee_etb,
         (w.application_id is not null) as fee_waived,
         coalesce((select sum(amount_etb) from public.payments x where x.application_id = a.id and x.status = 'confirmed'), 0)::int as paid_etb,
         (select count(*) from public.payments x where x.application_id = a.id and x.status = 'submitted')::int as receipts_waiting
    from public.applications a
    join public.profiles p on p.id = a.user_id
    join public.cohorts c on c.id = a.cohort_id
    left join public.fee_waivers w on w.application_id = a.id;

-- ---------- Row-level security ----------
alter table public.profiles enable row level security;
alter table public.cohorts enable row level security;
alter table public.payment_details enable row level security;
alter table public.applications enable row level security;
alter table public.application_notes enable row level security;
alter table public.payments enable row level security;
alter table public.fee_waivers enable row level security;
alter table public.faqs enable row level security;
alter table public.team_members enable row level security;
alter table public.stories enable row level security;
alter table public.announcements enable row level security;
alter table public.enquiries enable row level security;
alter table public.activity_log enable row level security;

create policy "own profile or admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "edit own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "public cohorts" on public.cohorts for select using (status <> 'draft' or public.is_admin());
create policy "admin cohorts" on public.cohorts for all using (public.is_admin()) with check (public.is_admin());

create policy "accepted people see payment details" on public.payment_details for select using (
  public.is_admin() or exists (
    select 1 from public.applications a
     where a.cohort_id = payment_details.cohort_id and a.user_id = auth.uid() and a.status = 'accepted'));
create policy "admin payment details" on public.payment_details for all using (public.is_admin()) with check (public.is_admin());

create policy "own application or admin" on public.applications for select using (user_id = auth.uid() or (public.is_admin() and status <> 'draft'));
create policy "start own draft" on public.applications for insert with check (user_id = auth.uid() and status = 'draft');
create policy "edit own draft" on public.applications for update
  using (user_id = auth.uid() and status = 'draft')
  with check (user_id = auth.uid() and status in ('draft', 'submitted'));

create policy "admin reads notes" on public.application_notes for select using (public.is_admin());
create policy "admin writes notes" on public.application_notes for insert with check (public.is_admin() and author_id = auth.uid());

create policy "own payments or admin" on public.payments for select using (
  public.is_admin() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "accepted people submit receipts" on public.payments for insert with check (
  status = 'submitted' and split_part(receipt_path, '/', 1) = auth.uid()::text
  and exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid() and a.status = 'accepted'));

create policy "own waiver or admin" on public.fee_waivers for select using (
  public.is_admin() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));

create policy "published faqs" on public.faqs for select using (published or public.is_admin());
create policy "admin faqs" on public.faqs for all using (public.is_admin()) with check (public.is_admin());
create policy "published team" on public.team_members for select using (published or public.is_admin());
create policy "admin team" on public.team_members for all using (public.is_admin()) with check (public.is_admin());
create policy "published stories" on public.stories for select using (published or public.is_admin());
create policy "admin stories" on public.stories for all using (public.is_admin()) with check (public.is_admin());
create policy "published announcements" on public.announcements for select using (published or public.is_admin());
create policy "admin announcements" on public.announcements for all using (public.is_admin()) with check (public.is_admin());

create policy "anyone can enquire" on public.enquiries for insert with check (status = 'new');
create policy "admin reads enquiries" on public.enquiries for select using (public.is_admin());
create policy "admin updates enquiries" on public.enquiries for update using (public.is_admin()) with check (public.is_admin());

create policy "admin reads log" on public.activity_log for select using (public.is_admin());

-- ---------- Grants: start from nothing, then allow exactly what is needed ----------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.cohorts, public.open_cohort, public.faqs, public.team_members, public.stories, public.announcements to anon, authenticated;
grant insert (kind, name, email, organisation, message) on public.enquiries to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

grant select on public.profiles, public.payment_details, public.applications, public.application_notes, public.payments,
  public.fee_waivers, public.enquiries, public.activity_log, public.application_overview to authenticated;
grant update (full_name, phone, city) on public.profiles to authenticated;
grant insert (user_id, cohort_id, status, group_type, background, motivation, availability, internet_access, idea, waiver_requested, waiver_reason, consent),
      update (status, group_type, background, motivation, availability, internet_access, idea, waiver_requested, waiver_reason, consent)
  on public.applications to authenticated;
grant insert (application_id, body) on public.application_notes to authenticated;
grant insert (application_id, amount_etb, receipt_path) on public.payments to authenticated;
grant update (status) on public.enquiries to authenticated;
grant insert, update, delete on public.cohorts, public.payment_details, public.faqs, public.team_members, public.stories, public.announcements to authenticated;
grant execute on function public.decide_application(uuid, text), public.review_payment(uuid, text, text),
  public.set_waiver(uuid, boolean, text), public.set_role(uuid, text) to authenticated;

-- ---------- Private receipt storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
create policy "upload own receipt" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own receipt or admin" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- Starting content ----------
insert into public.cohorts (name, status, schedule, capacity, fee_etb)
values ('Pilot cohort 1', 'open', 'Live online, 2 days a week, 2 hours a day, for 3 months', 30, 3000);

insert into public.faqs (question, answer, sort, published) values
('Who can apply?', 'University students, high-school graduates and community members with an existing or proposed business idea. The first pilot recruits in Ethiopia.', 1, true),
('Do I need a business idea?', 'No. An idea is welcome, but the programme teaches you how to find and test a real problem first.', 2, true),
('How is the programme delivered?', 'Live online, 2 days a week and 2 hours a day, for 3 months. That is 48 lecture hours, plus practical work between sessions.', 3, true),
('How much does it cost?', 'The contribution is 3,000 ETB in total. You only pay after you are accepted, by bank transfer. You can ask for a fee waiver in your application.', 4, true),
('Does NamaNex guarantee funding?', 'No. Completing the training earns a certificate. Ventures go through a separate validation step, and funding is never guaranteed.', 5, true),
('Is this a university credit course?', 'No. The programme is 48 lecture hours and does not currently carry university credit.', 6, true);
