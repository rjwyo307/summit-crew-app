-- Crew app database. Run once in the Supabase SQL editor (or via the Supabase connector).
-- Roles: field, office, estimator, management. Change the list here AND in admin-users/index.ts AND in index.html data-roles.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text not null unique check (phone ~ '^[0-9]{10}$'),
  role text not null check (role in ('field','office','estimator','management')),
  must_change_pw boolean not null default false,
  created_at timestamptz not null default now()
);

-- Keys for encrypted documents (office-only SOPs). Each row: a slug, which roles may read it, and the AES key.
create table public.doc_keys (
  slug text primary key,
  roles text[] not null,
  key_b64 text not null
);

-- Looks up the signed-in user's role without tripping row-level security on profiles.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

alter table public.profiles enable row level security;
alter table public.doc_keys enable row level security;

create policy "own profile or management sees all" on public.profiles
  for select using (id = (select auth.uid()) or public.my_role() = 'management');

create policy "doc keys by role" on public.doc_keys
  for select using (public.my_role() = any (roles));

-- IMPORTANT: new Supabase projects do not grant table access automatically.
-- Without these lines sign-in fails with "Couldn't reach the server" and adding people fails with "Management only".
grant select on public.profiles, public.doc_keys to authenticated;
grant select, insert, update, delete on public.profiles, public.doc_keys to service_role;
grant execute on function public.my_role() to authenticated;

-- ---------- The 20 (one-on-one meetings) ----------
-- Each employee sees only their own 20s. The leader who ran a 20 sees it and their private leader notes.
-- People with sees_field_20s = true (set per person, e.g. the owner and a field manager) also see every FIELD employee's recaps.
alter table public.profiles add column if not exists sees_field_20s boolean not null default false;

create or replace function public.role_of(uid uuid) returns text
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = uid $$;
create or replace function public.i_see_field_20s() returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select sees_field_20s from public.profiles where id = auth.uid()), false) $$;
grant execute on function public.role_of(uuid), public.i_see_field_20s() to authenticated;

create table public.twenties (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles(id) on delete cascade,
  leader_id uuid not null references public.profiles(id) on delete cascade,
  person_name text not null,          -- must match the employee's profile name (checked below)
  person_phone_last4 text not null,   -- must match the last 4 of their cell (checked below)
  meeting_date date not null,
  next_date date,
  golden_lane text,
  recap jsonb not null default '{}'::jsonb,   -- what the employee sees; kind:'note' = short meeting notes
  created_at timestamptz not null default now()
);
create index twenties_person_idx on public.twenties(person_id, meeting_date desc);
create table public.twenty_leader_notes (
  twenty_id uuid primary key references public.twenties(id) on delete cascade,
  leader_id uuid not null references public.profiles(id) on delete cascade,
  notes jsonb not null default '{}'::jsonb    -- private: only the leader who ran the 20
);
alter table public.twenties enable row level security;
alter table public.twenty_leader_notes enable row level security;
create policy "own 20s, the leader who ran them, or field-20s viewers" on public.twenties
  for select using (person_id = (select auth.uid()) or leader_id = (select auth.uid())
    or (public.i_see_field_20s() and public.role_of(person_id) = 'field'));
create policy "leader notes: only the leader who ran the 20" on public.twenty_leader_notes
  for select using (leader_id = (select auth.uid()));
grant select on public.twenties, public.twenty_leader_notes to authenticated;
grant select, insert, update, delete on public.twenties, public.twenty_leader_notes to service_role;

-- Wrong-person guard: a 20 is rejected unless its name AND cell last-4 match the employee it's posted to.
create or replace function public.twenty_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select name, phone into p from public.profiles where id = new.person_id;
  if p is null then raise exception 'No employee with that id.'; end if;
  if lower(trim(p.name)) <> lower(trim(new.person_name)) then
    raise exception 'Name check failed: this 20 says "%" but that employee is "%". Nothing was saved.', new.person_name, p.name; end if;
  if right(p.phone, 4) <> new.person_phone_last4 then
    raise exception 'Phone check failed: this 20 says cell ending %, but % has cell ending %. Nothing was saved.', new.person_phone_last4, p.name, right(p.phone, 4); end if;
  if new.person_id = new.leader_id then raise exception 'The employee and the leader are the same person. Nothing was saved.'; end if;
  return new;
end $$;
create trigger twenty_guard before insert or update on public.twenties for each row execute function public.twenty_guard();
create or replace function public.twenty_notes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.twenties where id = new.twenty_id and leader_id = new.leader_id) then
    raise exception 'Leader notes must belong to a 20 run by the same leader. Nothing was saved.'; end if;
  return new;
end $$;
create trigger twenty_notes_guard before insert or update on public.twenty_leader_notes for each row execute function public.twenty_notes_guard();

-- Job numbers (Job # tab). Filled from Jobber by a scheduled sync; the app only reads it.
create table if not exists public.jobs (
  job_number integer primary key,
  title text, client text, address text, status text,
  start_at timestamptz, completed_at timestamptz, created_at timestamptz, updated_at timestamptz,
  jobber_url text,
  synced_at timestamptz not null default now()
);
create index if not exists jobs_updated_idx on public.jobs (updated_at desc);
alter table public.jobs enable row level security;
create policy jobs_read on public.jobs for select to authenticated using (public.my_role() is not null);
revoke insert, update, delete on public.jobs from anon, authenticated;
grant select on public.jobs to authenticated;
