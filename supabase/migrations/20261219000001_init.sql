-- Holler Deals: initial schema
-- Businesses post deals; visitors claim coupons anonymously; staff redeem them.

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('Attraction','Restaurant','Show','Outdoors','Shop')),
  address text,
  phone text,
  plan text not null default 'founding' check (plan in ('founding','standard','pro')),
  status text not null default 'new' check (status in ('new','active','paused')),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'owner' check (role in ('owner','staff','admin')),
  business_id uuid references public.businesses(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null,
  fine_print text,
  badge text not null,              -- e.g. '40%', '2 for 1', 'FREE'
  badge_sub text,                   -- e.g. 'OFF', 'ROUNDS'
  regular_price_cents integer check (regular_price_cents >= 0),
  deal_price_cents integer check (deal_price_cents >= 0),
  is_indoor boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  coupon_limit integer not null default 25 check (coupon_limit > 0),
  text_alert boolean not null default false,
  status text not null default 'pending_review'
    check (status in ('draft','pending_review','live','ended','rejected')),
  review_note text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.cabin_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,        -- used in QR links: /welcome?p=<slug>
  cabins_count integer not null default 0,
  share_pct numeric(5,2) not null default 10,
  created_at timestamptz not null default now()
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  code text not null unique,
  visitor_token uuid not null,      -- random id kept on the visitor's phone
  partner_id uuid references public.cabin_partners(id) on delete set null,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users(id) on delete set null
);

create table public.qr_scans (
  id bigint generated always as identity primary key,
  partner_id uuid not null references public.cabin_partners(id) on delete cascade,
  scanned_at timestamptz not null default now()
);

create index deals_business_idx on public.deals(business_id);
create index deals_live_idx on public.deals(status, ends_at);
create index claims_deal_idx on public.claims(deal_id);
create index claims_visitor_idx on public.claims(visitor_token);
create index profiles_business_idx on public.profiles(business_id);
create index qr_scans_partner_idx on public.qr_scans(partner_id);
create index claims_partner_idx on public.claims(partner_id);
create index claims_redeemed_by_idx on public.claims(redeemed_by);

-- ---------- Helper functions ----------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create or replace function public.my_business_id()
returns uuid language sql stable security definer set search_path = public as $$
  select business_id from public.profiles where id = (select auth.uid());
$$;

-- New sign-ups get a profile row automatically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row level security ----------

alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.deals enable row level security;
alter table public.cabin_partners enable row level security;
alter table public.claims enable row level security;
alter table public.qr_scans enable row level security;

-- businesses: anyone may read active ones; members read/update their own; admins everything
create policy "public reads active businesses" on public.businesses
  for select using (status = 'active' or id = (select public.my_business_id()) or (select public.is_admin()));
create policy "signed-in users create a business" on public.businesses
  for insert to authenticated with check (true);
create policy "owners update own business" on public.businesses
  for update to authenticated
  using (id = (select public.my_business_id()) or (select public.is_admin()))
  with check (id = (select public.my_business_id()) or (select public.is_admin()));

-- profiles: you read and edit your own; admins all. Role/business changes go through functions below.
create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "update own name" on public.profiles
  for update to authenticated using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- deals: anyone reads live, current deals; members manage their own; admins all
create policy "read deals" on public.deals
  for select using (
    (status = 'live' and now() between starts_at and ends_at)
    or business_id = (select public.my_business_id())
    or (select public.is_admin())
  );
create policy "members create deals" on public.deals
  for insert to authenticated
  with check (business_id = (select public.my_business_id()) and status in ('draft','pending_review'));
create policy "members update deals" on public.deals
  for update to authenticated
  using (business_id = (select public.my_business_id()) or (select public.is_admin()))
  with check (
    (select public.is_admin())
    or (business_id = (select public.my_business_id()) and status in ('draft','pending_review','ended'))
  );

-- cabin partners and scans: admins only (visitors log scans through log_scan())
create policy "admins manage partners" on public.cabin_partners
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read scans" on public.qr_scans
  for select to authenticated using ((select public.is_admin()));

-- claims: businesses see claims on their own deals; admins all. Visitors use functions below.
create policy "members read own claims" on public.claims
  for select to authenticated using (
    (select public.is_admin())
    or exists (select 1 from public.deals d where d.id = deal_id and d.business_id = (select public.my_business_id()))
  );

-- ---------- Functions the app calls ----------

-- Visitor claims a coupon. Returns the claim with its code.
create or replace function public.claim_deal(p_deal_id uuid, p_visitor_token uuid, p_partner_slug text default null)
returns table (claim_id uuid, code text)
language plpgsql security definer set search_path = public as $$
declare
  v_deal public.deals;
  v_used integer;
  v_code text;
  v_partner uuid;
  v_existing public.claims;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  select * into v_deal from public.deals where id = p_deal_id for update;
  if not found or v_deal.status <> 'live' or now() not between v_deal.starts_at and v_deal.ends_at then
    raise exception 'This deal is no longer available';
  end if;

  select * into v_existing from public.claims where deal_id = p_deal_id and visitor_token = p_visitor_token;
  if found then
    return query select v_existing.id, v_existing.code;
    return;
  end if;

  select count(*) into v_used from public.claims where deal_id = p_deal_id;
  if v_used >= v_deal.coupon_limit then
    raise exception 'All coupons for this deal have been claimed';
  end if;

  if p_partner_slug is not null then
    select id into v_partner from public.cabin_partners where slug = p_partner_slug;
  end if;

  loop
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.claims where claims.code = v_code);
  end loop;

  return query
    insert into public.claims (deal_id, code, visitor_token, partner_id)
    values (p_deal_id, v_code, p_visitor_token, v_partner)
    returning id, claims.code;
end;
$$;

-- Visitor lists their own claimed coupons.
create or replace function public.my_claims(p_visitor_token uuid)
returns table (claim_id uuid, code text, claimed_at timestamptz, redeemed_at timestamptz,
               deal_id uuid, title text, badge text, badge_sub text, deal_price_cents integer,
               regular_price_cents integer, ends_at timestamptz, business_name text)
language sql stable security definer set search_path = public as $$
  select c.id, c.code, c.created_at, c.redeemed_at, d.id, d.title, d.badge, d.badge_sub,
         d.deal_price_cents, d.regular_price_cents, d.ends_at, b.name
  from public.claims c
  join public.deals d on d.id = c.deal_id
  join public.businesses b on b.id = d.business_id
  where c.visitor_token = p_visitor_token
  order by c.created_at desc;
$$;

-- Staff look up a code before redeeming (only codes for their own business).
create or replace function public.lookup_coupon(p_code text)
returns table (claim_id uuid, code text, title text, deal_price_cents integer, regular_price_cents integer,
               claimed_at timestamptz, ends_at timestamptz, redeemed_at timestamptz, is_valid boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.code, d.title, d.deal_price_cents, d.regular_price_cents, c.created_at, d.ends_at,
         c.redeemed_at, (c.redeemed_at is null and now() <= d.ends_at)
  from public.claims c
  join public.deals d on d.id = c.deal_id
  where c.code = upper(trim(p_code))
    and (d.business_id = public.my_business_id() or public.is_admin());
$$;

-- Staff mark a code as redeemed. This is what Holler bills for.
create or replace function public.redeem_coupon(p_code text)
returns table (claim_id uuid, redeemed_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_claim public.claims;
  v_deal public.deals;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select c.* into v_claim from public.claims c where c.code = upper(trim(p_code)) for update;
  if not found then raise exception 'Code not found'; end if;
  select * into v_deal from public.deals where id = v_claim.deal_id;
  if v_deal.business_id is distinct from public.my_business_id() and not public.is_admin() then
    raise exception 'This coupon is for another business';
  end if;
  if v_claim.redeemed_at is not null then raise exception 'Already redeemed'; end if;
  if now() > v_deal.ends_at + interval '30 minutes' then raise exception 'This coupon has expired'; end if;

  return query
    update public.claims set redeemed_at = now(), redeemed_by = auth.uid()
    where id = v_claim.id
    returning id, claims.redeemed_at;
end;
$$;

-- Business sign-up: creates the business and links the signed-in owner to it.
create or replace function public.create_my_business(p_name text, p_category text, p_address text, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  if public.my_business_id() is not null then raise exception 'You already have a business'; end if;
  insert into public.businesses (name, category, address, phone) values (p_name, p_category, p_address, p_phone)
  returning id into v_id;
  update public.profiles set business_id = v_id, role = 'owner' where id = auth.uid();
  return v_id;
end;
$$;

-- QR scans from cabin partners (anonymous).
create or replace function public.log_scan(p_slug text)
returns void language sql security definer set search_path = public as $$
  insert into public.qr_scans (partner_id) select id from public.cabin_partners where slug = p_slug;
$$;

-- Admin approves or rejects a deal.
create or replace function public.review_deal(p_deal_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.deals
     set status = case when p_approve then 'live' else 'rejected' end, review_note = p_note
   where id = p_deal_id;
  if p_approve then
    update public.businesses set status = 'active'
     where id = (select business_id from public.deals where id = p_deal_id) and status = 'new';
  end if;
end;
$$;

-- Business stats for the dashboard.
create or replace function public.my_stats(p_days integer default 7)
returns table (day date, claimed bigint, redeemed bigint)
language sql stable security definer set search_path = public as $$
  with days as (
    select generate_series(current_date - (p_days - 1), current_date, interval '1 day')::date as day
  )
  select days.day,
         count(c.id) filter (where c.created_at::date = days.day),
         count(c.id) filter (where c.redeemed_at::date = days.day)
  from days
  left join public.claims c on (c.created_at::date = days.day or c.redeemed_at::date = days.day)
    and exists (select 1 from public.deals d where d.id = c.deal_id and d.business_id = public.my_business_id())
  group by days.day order by days.day;
$$;

-- Lock down who may call what.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.claim_deal(uuid, uuid, text) to anon, authenticated;
grant execute on function public.my_claims(uuid) to anon, authenticated;
grant execute on function public.log_scan(text) to anon, authenticated;
grant execute on function public.lookup_coupon(text) to authenticated;
grant execute on function public.redeem_coupon(text) to authenticated;
grant execute on function public.create_my_business(text, text, text, text) to authenticated;
grant execute on function public.review_deal(uuid, boolean, text) to authenticated;
grant execute on function public.my_stats(integer) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.my_business_id() to anon, authenticated;
