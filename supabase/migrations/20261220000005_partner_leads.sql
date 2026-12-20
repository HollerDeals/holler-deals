-- Interest form on /partners: anyone may submit; only admins read.
create table if not exists public.partner_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  company text check (length(company) <= 160),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  phone text check (length(phone) <= 40),
  properties_count integer check (properties_count between 0 and 100000),
  message text check (length(message) <= 2000),
  status text not null default 'new' check (status in ('new','contacted','partner','declined')),
  created_at timestamptz not null default now()
);
alter table public.partner_leads enable row level security;
create policy "anyone can send interest" on public.partner_leads
  for insert to anon, authenticated with check (status = 'new');
create policy "admins manage leads" on public.partner_leads
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
