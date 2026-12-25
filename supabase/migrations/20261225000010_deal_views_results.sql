-- How many visitors see and open each deal, and a results report owners and admins can read.

create table if not exists public.deal_daily_views (
  deal_id uuid not null references public.deals(id) on delete cascade,
  day date not null,
  impressions integer not null default 0,
  opens integer not null default 0,
  primary key (deal_id, day)
);
alter table public.deal_daily_views enable row level security;
-- No policies: read and written only through the functions below.

-- Called by the visitor site. Counts only live deals, at most 60 at a time. The site sends each deal once per visitor per day.
create or replace function public.record_deal_views(p_ids uuid[], p_kind text default 'impression')
returns void language plpgsql security definer set search_path = public as $$
declare v_day date := (now() at time zone 'America/New_York')::date;
begin
  if p_kind not in ('impression', 'open') or p_ids is null then return; end if;
  insert into public.deal_daily_views as v (deal_id, day, impressions, opens)
  select d.id, v_day, case when p_kind = 'impression' then 1 else 0 end, case when p_kind = 'open' then 1 else 0 end
  from public.deals d
  where d.id = any (p_ids[1:60]) and d.status = 'live' and now() between d.starts_at and d.ends_at
  on conflict (deal_id, day) do update
    set impressions = v.impressions + excluded.impressions, opens = v.opens + excluded.opens;
end;
$$;

-- Results per deal for one business over a date range (Eastern dates, inclusive). Owners see their own; admins see any.
create or replace function public.business_results(p_business_id uuid, p_from date, p_to date)
returns table (deal_id uuid, title text, badge text, status text, starts_at timestamptz, ends_at timestamptz,
               deal_price_cents integer, regular_price_cents integer,
               impressions bigint, opens bigint, claims bigint, redeemed bigint, sales_cents bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_admin() or public.my_business_id() = p_business_id) then raise exception 'Not your business'; end if;
  return query
    select d.id, d.title, d.badge, d.status, d.starts_at, d.ends_at, d.deal_price_cents, d.regular_price_cents,
           coalesce((select sum(v.impressions) from public.deal_daily_views v where v.deal_id = d.id and v.day between p_from and p_to), 0)::bigint,
           coalesce((select sum(v.opens) from public.deal_daily_views v where v.deal_id = d.id and v.day between p_from and p_to), 0)::bigint,
           (select count(*) from public.claims c where c.deal_id = d.id and (c.created_at at time zone 'America/New_York')::date between p_from and p_to),
           (select count(*) from public.claims c where c.deal_id = d.id and c.redeemed_at is not null and (c.redeemed_at at time zone 'America/New_York')::date between p_from and p_to),
           (select count(*) * coalesce(d.deal_price_cents, 0) from public.claims c where c.deal_id = d.id and c.redeemed_at is not null and (c.redeemed_at at time zone 'America/New_York')::date between p_from and p_to)::bigint
    from public.deals d
    where d.business_id = p_business_id
      and d.starts_at::date <= p_to + 1 and d.ends_at::date >= p_from - 1
    order by d.starts_at desc;
end;
$$;

-- Busiest redemption hours for one business over a range: helps owners see when Holler brings people in.
create or replace function public.business_redeem_hours(p_business_id uuid, p_from date, p_to date)
returns table (hour integer, redeemed bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.is_admin() or public.my_business_id() = p_business_id) then raise exception 'Not your business'; end if;
  return query
    select extract(hour from c.redeemed_at at time zone 'America/New_York')::integer, count(*)
    from public.claims c join public.deals d on d.id = c.deal_id
    where d.business_id = p_business_id and c.redeemed_at is not null
      and (c.redeemed_at at time zone 'America/New_York')::date between p_from and p_to
    group by 1 order by 1;
end;
$$;

revoke all on function public.record_deal_views(uuid[], text), public.business_results(uuid, date, date), public.business_redeem_hours(uuid, date, date) from public, anon, authenticated;
grant execute on function public.record_deal_views(uuid[], text) to anon, authenticated;
grant execute on function public.business_results(uuid, date, date), public.business_redeem_hours(uuid, date, date) to authenticated;
