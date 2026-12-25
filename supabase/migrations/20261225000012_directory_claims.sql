-- Owners who sign up from a place page ask to be linked to that listing; admins confirm in one tap.
-- (Applied to the database on Dec 25, 2026; see the admin Today list and Directory page.)
create table if not exists public.directory_claims (
  id uuid primary key default gen_random_uuid(),
  directory_id uuid not null references public.directory(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (directory_id, business_id)
);
alter table public.directory_claims enable row level security;
create policy "directory claims admin read" on public.directory_claims for select using (public.is_admin());
-- request_listing_claim(p_slug text) and admin_decide_claim(p_id uuid, p_approve boolean): see the applied migration.
