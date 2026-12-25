-- Approved by Jay on Dec 25 ("I like the idea of approving instant posting"), with real-time admin alerts.
-- Trusted businesses' deals go live the moment they're posted, so a slow-hour deal isn't stuck waiting for review.
-- Trusted = active business, 3+ approved deals, no rejected deal in the last 30 days, and not switched off by an admin.
-- businesses.auto_approve: null = follow the rule, true = always instant, false = always review.

alter table public.businesses add column if not exists auto_approve boolean;
alter table public.deals add column if not exists approved_at timestamptz;
alter table public.deals add column if not exists auto_approved boolean not null default false;

update public.deals set approved_at = coalesce(approved_at, created_at) where status in ('live', 'ended') and approved_at is null;

create or replace function public.review_deal(p_deal_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.deals
     set status = case when p_approve then 'live' else 'rejected' end,
         review_note = p_note,
         approved_at = case when p_approve then coalesce(approved_at, now()) else approved_at end,
         auto_approved = case when p_approve then auto_approved else false end
   where id = p_deal_id;
  if p_approve then
    update public.businesses set status = 'active'
     where id = (select business_id from public.deals where id = p_deal_id) and status = 'new';
  end if;
end;
$$;

create or replace function public.business_is_trusted(p_business uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when b.auto_approve is false then false
    when b.auto_approve is true then true
    else b.status = 'active'
      and (select count(*) from public.deals d where d.business_id = b.id and d.approved_at is not null) >= 3
      and not exists (select 1 from public.deals d where d.business_id = b.id and d.status = 'rejected' and d.created_at > now() - interval '30 days')
  end
  from public.businesses b where b.id = p_business;
$$;

create or replace function public.auto_approve_trusted_deal()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending_review' and public.business_is_trusted(new.business_id) then
    update public.deals set status = 'live', approved_at = now(), auto_approved = true where id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists deals_auto_approve on public.deals;
create trigger deals_auto_approve after insert on public.deals
  for each row execute function public.auto_approve_trusted_deal();

create or replace function public.my_business_trusted()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.business_is_trusted(public.my_business_id()), false);
$$;

revoke all on function public.business_is_trusted(uuid), public.auto_approve_trusted_deal(), public.my_business_trusted() from public, anon, authenticated;
grant execute on function public.my_business_trusted() to authenticated;
grant execute on function public.business_is_trusted(uuid) to authenticated;

-- Admins still review instant deals afterwards: mark when an admin has looked.
alter table public.deals add column if not exists admin_checked_at timestamptz;
update public.deals set admin_checked_at = coalesce(admin_checked_at, approved_at) where approved_at is not null;

create or replace function public.mark_deal_checked(p_deal_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.deals set admin_checked_at = now() where id = p_deal_id;
end;
$$;
revoke all on function public.mark_deal_checked(uuid) from public, anon;
grant execute on function public.mark_deal_checked(uuid) to authenticated;

-- review_deal also counts as an admin check.
create or replace function public.review_deal(p_deal_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.deals
     set status = case when p_approve then 'live' else 'rejected' end,
         review_note = p_note,
         approved_at = case when p_approve then coalesce(approved_at, now()) else approved_at end,
         auto_approved = case when p_approve then auto_approved else false end,
         admin_checked_at = now()
   where id = p_deal_id;
  if p_approve then
    update public.businesses set status = 'active'
     where id = (select business_id from public.deals where id = p_deal_id) and status = 'new';
  end if;
end;
$$;

-- Real-time alerts in the admin console: stream deal changes to signed-in admins (row security still applies).
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'deals') then
    alter publication supabase_realtime add table public.deals;
  end if;
end $$;
