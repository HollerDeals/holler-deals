-- Only admins may change a business's plan or status.
create or replace function public.protect_business_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.plan := old.plan;
    new.status := old.status;
  end if;
  return new;
end;
$$;
revoke execute on function public.protect_business_fields() from public, anon, authenticated;
create trigger protect_business_fields before update on public.businesses
  for each row execute function public.protect_business_fields();

-- Only admins may change someone's role or business link directly.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null and current_setting('holler.allow_profile_link', true) is distinct from 'on' then
    new.role := old.role;
    new.business_id := old.business_id;
  end if;
  return new;
end;
$$;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
create trigger protect_profile_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Let create_my_business link the new business to the owner's profile.
create or replace function public.create_my_business(p_name text, p_category text, p_address text, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  if public.my_business_id() is not null then raise exception 'You already have a business'; end if;
  insert into public.businesses (name, category, address, phone) values (p_name, p_category, p_address, p_phone)
  returning id into v_id;
  perform set_config('holler.allow_profile_link', 'on', true);
  update public.profiles set business_id = v_id, role = 'owner' where id = auth.uid();
  perform set_config('holler.allow_profile_link', 'off', true);
  return v_id;
end;
$$;
