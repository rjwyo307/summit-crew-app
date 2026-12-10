-- Flat rate tab: tickets the field sends to the office.
-- Anyone on the crew list (not the demo login) can send; they see their own.
-- Office and management see all of them and mark them invoiced.
create table if not exists public.flat_rate_tickets (
  id bigint generated always as identity primary key,
  client_ref text not null unique,            -- id made on the tablet, so a resend never doubles up
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  tech_name text not null default '',
  job_number integer,
  customer text not null default '',
  address text not null default '',
  notes text not null default '',
  items jsonb not null default '[]'::jsonb,   -- [{id, name, qty, price}]
  service_call boolean not null default true,
  total numeric(10,2) not null default 0,
  summary text not null default '',           -- the "Copy for Jobber" text
  price_version text not null default '',
  status text not null default 'new' check (status in ('new','invoiced')),
  invoiced_at timestamptz
);
create index if not exists flat_rate_tickets_status_created on public.flat_rate_tickets (status, created_at desc);
alter table public.flat_rate_tickets enable row level security;

create policy "crew sends tickets" on public.flat_rate_tickets for insert to authenticated
  with check (created_by = (select auth.uid()) and public.my_role() in ('field','office','estimator','management'));
create policy "own tickets, office and management see all" on public.flat_rate_tickets for select to authenticated
  using (created_by = (select auth.uid()) or public.my_role() in ('office','management'));
create policy "office and management mark invoiced" on public.flat_rate_tickets for update to authenticated
  using (public.my_role() in ('office','management')) with check (public.my_role() in ('office','management'));

grant select, insert, update on public.flat_rate_tickets to authenticated;
grant all on public.flat_rate_tickets to service_role;

-- 2026-12-10: which discount was used (e.g. "Veteran 10%"), blank for none.
alter table public.flat_rate_tickets add column if not exists discount text not null default '';
