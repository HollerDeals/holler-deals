-- Repeating deals: copies scheduled ahead share a series_id; owners can stop the rest.
alter table public.deals add column if not exists series_id uuid;
create index if not exists deals_series_idx on public.deals (series_id) where series_id is not null;
create or replace function public.stop_series(p_series uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.deals set status = 'ended'
  where series_id = p_series and starts_at > now() and status in ('live', 'pending_review', 'draft')
    and (business_id = public.my_business_id() or public.is_admin());
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.stop_series(uuid) from public, anon;
grant execute on function public.stop_series(uuid) to authenticated;
