-- Plans in the owner portal, a sign-up pipeline for admins, and admin-only business fields.

-- 1. Plan tiers and billing state (billing itself arrives with Stripe; this records the choice and status).
alter table public.businesses add column if not exists tier text check (tier in ('trailhead', 'ridge', 'summit'));
alter table public.businesses add column if not exists tier_chosen_at timestamptz;
alter table public.businesses add column if not exists founding_member boolean not null default true;
alter table public.businesses add column if not exists billing_status text not null default 'founding_free'
  check (billing_status in ('founding_free', 'trial', 'active', 'past_due', 'canceled', 'none'));
-- Admin follow-ups for the sign-up pipeline.
alter table public.businesses add column if not exists next_followup_at date;
alter table public.businesses add column if not exists followup_note text;

-- 2. Owners may edit their own details, but not admin-only fields. Plan choice goes through choose_tier().
create or replace function public.protect_business_admin_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  new.plan := old.plan;
  new.status := old.status;
  new.admin_notes := old.admin_notes;
  new.auto_approve := old.auto_approve;
  new.founding_member := old.founding_member;
  new.billing_status := old.billing_status;
  new.next_followup_at := old.next_followup_at;
  new.followup_note := old.followup_note;
  if coalesce(current_setting('holler.allow_tier', true), '') <> '1' then
    new.tier := old.tier;
    new.tier_chosen_at := old.tier_chosen_at;
  end if;
  return new;
end;
$$;
drop trigger if exists businesses_protect_admin_fields on public.businesses;
create trigger businesses_protect_admin_fields before update on public.businesses
  for each row execute function public.protect_business_admin_fields();

-- New businesses always start as founding members on the free period, whatever the sign-up form sends.
create or replace function public.business_insert_defaults()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.founding_member := true;
    new.billing_status := 'founding_free';
    new.auto_approve := null;
    new.next_followup_at := null;
    new.followup_note := null;
  end if;
  return new;
end;
$$;
drop trigger if exists businesses_insert_defaults on public.businesses;
create trigger businesses_insert_defaults before insert on public.businesses
  for each row execute function public.business_insert_defaults();

create or replace function public.choose_tier(p_tier text)
returns void language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.my_business_id();
begin
  if v_biz is null then raise exception 'Please sign in to your business account'; end if;
  if p_tier not in ('trailhead', 'ridge', 'summit') then raise exception 'Pick Trailhead, Ridge or Summit'; end if;
  perform set_config('holler.allow_tier', '1', true);
  update public.businesses set tier = p_tier, tier_chosen_at = now() where id = v_biz;
end;
$$;

-- 3. The sign-up pipeline: every account and business, how far it got, and when to follow up.
create or replace function public.admin_pipeline()
returns table (
  business_id uuid, business_name text, category text, status text, tier text, tier_chosen_at timestamptz,
  founding_member boolean, billing_status text, created_at timestamptz,
  owner_email text, owner_name text, last_sign_in_at timestamptz, contact_phone text,
  deals_posted bigint, first_deal_at timestamptz, last_deal_at timestamptz, live_now bigint,
  claims bigint, redemptions bigint, next_followup_at date, followup_note text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select b.id, b.name, b.category, b.status, b.tier, b.tier_chosen_at, b.founding_member, b.billing_status, b.created_at,
           o.email::text, o.full_name, o.last_sign_in_at, b.phone,
           (select count(*) from public.deals d where d.business_id = b.id),
           (select min(d.created_at) from public.deals d where d.business_id = b.id),
           (select max(d.created_at) from public.deals d where d.business_id = b.id),
           (select count(*) from public.deals d where d.business_id = b.id and d.status = 'live' and now() between d.starts_at and d.ends_at),
           (select count(*) from public.claims c join public.deals d on d.id = c.deal_id where d.business_id = b.id),
           (select count(*) from public.claims c join public.deals d on d.id = c.deal_id where d.business_id = b.id and c.redeemed_at is not null),
           b.next_followup_at, b.followup_note
    from public.businesses b
    left join lateral (
      select u.email, p.full_name, u.last_sign_in_at
      from public.profiles p join auth.users u on u.id = p.id
      where p.business_id = b.id and p.role <> 'admin'
      order by u.created_at limit 1
    ) o on true
    union all
    -- People who made an account but never set up a business.
    select null, null, null, 'account_only', null, null, null, null, u.created_at,
           u.email::text, p.full_name, u.last_sign_in_at, null,
           0, null, null, 0, 0, 0, null, null
    from auth.users u join public.profiles p on p.id = u.id
    where p.business_id is null and coalesce(p.role, '') <> 'admin'
    order by 9 desc;
end;
$$;

create or replace function public.admin_set_followup(p_business_id uuid, p_date date, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.businesses set next_followup_at = p_date, followup_note = nullif(btrim(coalesce(p_note, '')), '') where id = p_business_id;
end;
$$;

revoke all on function public.protect_business_admin_fields(), public.business_insert_defaults(), public.choose_tier(text),
  public.admin_pipeline(), public.admin_set_followup(uuid, date, text) from public, anon, authenticated;
grant execute on function public.choose_tier(text), public.admin_pipeline(), public.admin_set_followup(uuid, date, text) to authenticated;

-- 4. Public coupon counts for live deals only (totals, never who claimed), for "Only 6 left" and "12 claimed today".
create or replace function public.deal_claim_counts(p_ids uuid[])
returns table (deal_id uuid, claimed bigint, claimed_today bigint)
language sql stable security definer set search_path = public as $$
  select d.id,
         count(c.id),
         count(c.id) filter (where c.created_at >= (date_trunc('day', now() at time zone 'America/New_York') at time zone 'America/New_York'))
  from public.deals d
  left join public.claims c on c.deal_id = d.id
  where d.id = any (p_ids[1:200]) and d.status = 'live' and now() between d.starts_at and d.ends_at
  group by d.id;
$$;
revoke all on function public.deal_claim_counts(uuid[]) from public;
grant execute on function public.deal_claim_counts(uuid[]) to anon, authenticated;
