-- Admin console: richer records, a credit ledger, and admin-only tools.

-- ---------- More detail on businesses and partners ----------
alter table public.businesses
  add column if not exists description text,
  add column if not exists website text,
  add column if not exists contact_name text,
  add column if not exists contact_email text,
  add column if not exists admin_notes text;

alter table public.cabin_partners
  add column if not exists contact_name text,
  add column if not exists contact_email text,
  add column if not exists phone text,
  add column if not exists admin_notes text,
  add column if not exists is_active boolean not null default true;

-- ---------- Credits: a ledger, one row per change ----------
create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  amount_cents integer not null check (amount_cents <> 0),   -- positive adds credit, negative removes it
  reason text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_business_idx on public.credit_ledger(business_id);
create index if not exists credit_ledger_created_by_idx on public.credit_ledger(created_by);
alter table public.credit_ledger enable row level security;

create policy "admins manage credits" on public.credit_ledger
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "members read own credits" on public.credit_ledger
  for select to authenticated using (business_id = (select public.my_business_id()));

-- ---------- Admins may create and delete anything they manage ----------
create policy "admins create deals" on public.deals
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete deals" on public.deals
  for delete to authenticated using ((select public.is_admin()));
create policy "admins delete businesses" on public.businesses
  for delete to authenticated using ((select public.is_admin()));
create policy "admins update claims" on public.claims
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete claims" on public.claims
  for delete to authenticated using ((select public.is_admin()));

-- ---------- Admin functions ----------

-- Add or remove credit for a business.
create or replace function public.admin_adjust_credit(p_business_id uuid, p_amount_cents integer, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_amount_cents = 0 then raise exception 'Amount cannot be zero'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Please give a reason'; end if;
  insert into public.credit_ledger (business_id, amount_cents, reason, created_by)
  values (p_business_id, p_amount_cents, trim(p_reason), auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

-- Credit balance per business (admins see all, members their own).
create or replace function public.credit_balances()
returns table (business_id uuid, balance_cents bigint)
language sql stable security definer set search_path = public as $$
  select l.business_id, sum(l.amount_cents)::bigint
  from public.credit_ledger l
  where public.is_admin() or l.business_id = public.my_business_id()
  group by l.business_id;
$$;

-- Every account with its email, for the admin console.
create or replace function public.admin_list_accounts()
returns table (user_id uuid, email text, full_name text, role text, business_id uuid, business_name text,
               created_at timestamptz, confirmed boolean, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select u.id, u.email::text, p.full_name, p.role, p.business_id, b.name, u.created_at,
           u.email_confirmed_at is not null, u.last_sign_in_at
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.businesses b on b.id = p.business_id
    order by u.created_at desc;
end;
$$;

-- Change an account's role or which business it belongs to.
create or replace function public.admin_update_account(p_user_id uuid, p_role text, p_business_id uuid, p_full_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('owner','staff','admin') then raise exception 'Unknown role'; end if;
  if p_user_id = auth.uid() and p_role <> 'admin' then raise exception 'You cannot remove your own admin access'; end if;
  update public.profiles set role = p_role, business_id = p_business_id, full_name = p_full_name where id = p_user_id;
end;
$$;

-- Platform numbers for the admin overview: one row per day.
create or replace function public.admin_daily_stats(p_days integer default 30)
returns table (day date, claimed bigint, redeemed bigint, scans bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    with days as (select generate_series(current_date - (p_days - 1), current_date, interval '1 day')::date as day)
    select d.day,
           (select count(*) from public.claims c where c.created_at::date = d.day),
           (select count(*) from public.claims c where c.redeemed_at::date = d.day),
           (select count(*) from public.qr_scans s where s.scanned_at::date = d.day)
    from days d order by d.day;
end;
$$;

-- Admin marks a coupon used, or un-does a redemption.
create or replace function public.admin_set_redeemed(p_claim_id uuid, p_redeemed boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.claims
     set redeemed_at = case when p_redeemed then coalesce(redeemed_at, now()) else null end,
         redeemed_by = case when p_redeemed then coalesce(redeemed_by, auth.uid()) else null end
   where id = p_claim_id;
end;
$$;

revoke execute on function public.admin_adjust_credit(uuid, integer, text) from public, anon;
revoke execute on function public.credit_balances() from public, anon;
revoke execute on function public.admin_list_accounts() from public, anon;
revoke execute on function public.admin_update_account(uuid, text, uuid, text) from public, anon;
revoke execute on function public.admin_daily_stats(integer) from public, anon;
revoke execute on function public.admin_set_redeemed(uuid, boolean) from public, anon;
grant execute on function public.admin_adjust_credit(uuid, integer, text) to authenticated;
grant execute on function public.credit_balances() to authenticated;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.admin_update_account(uuid, text, uuid, text) to authenticated;
grant execute on function public.admin_daily_stats(integer) to authenticated;
grant execute on function public.admin_set_redeemed(uuid, boolean) to authenticated;
