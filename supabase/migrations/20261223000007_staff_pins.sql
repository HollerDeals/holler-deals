-- Staff PINs: owners add employees who can only redeem coupons, using the shop's private staff link and their own PIN.
-- No email, password or two-step sign-in for staff: a redeem-only PIN can't reach deals, results or billing.

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index staff_business_idx on public.staff (business_id) where active;

create table public.staff_links (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now()
);

create table public.staff_pin_attempts (
  token text not null,
  at timestamptz not null default now()
);
create index staff_pin_attempts_idx on public.staff_pin_attempts (token, at);

-- Only reachable through the functions below.
alter table public.staff enable row level security;
alter table public.staff_links enable row level security;
alter table public.staff_pin_attempts enable row level security;

alter table public.claims add column redeemed_by_staff uuid references public.staff(id) on delete set null;

-- ---------- Owner side ----------

create or replace function public.my_staff()
returns table (id uuid, name text, created_at timestamptz, last_used_at timestamptz, redemptions bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.created_at, s.last_used_at,
         (select count(*) from public.claims c where c.redeemed_by_staff = s.id)
  from public.staff s
  where s.business_id = public.my_business_id() and s.active
  order by s.created_at;
$$;

create or replace function public._staff_pin_taken(p_business uuid, p_pin text, p_except uuid)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.staff s
    where s.business_id = p_business and s.active and s.id is distinct from p_except
      and s.pin_hash = extensions.crypt(p_pin, s.pin_hash)
  );
$$;

create or replace function public.add_staff(p_name text, p_pin text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  v_biz uuid := public.my_business_id();
  v_id uuid;
begin
  if v_biz is null then raise exception 'Please sign in to your business account'; end if;
  if p_pin !~ '^[0-9]{4,6}$' then raise exception 'PINs are 4 to 6 digits'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 then raise exception 'Add a name (up to 40 characters)'; end if;
  if (select count(*) from public.staff where business_id = v_biz and active) >= 50 then raise exception 'You can have up to 50 staff'; end if;
  if public._staff_pin_taken(v_biz, p_pin, null) then raise exception 'Someone on your team already uses that PIN. Pick another.'; end if;
  insert into public.staff (business_id, name, pin_hash)
  values (v_biz, btrim(p_name), extensions.crypt(p_pin, extensions.gen_salt('bf', 8)))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.set_staff_pin(p_id uuid, p_pin text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v_biz uuid := public.my_business_id();
begin
  if v_biz is null then raise exception 'Please sign in to your business account'; end if;
  if p_pin !~ '^[0-9]{4,6}$' then raise exception 'PINs are 4 to 6 digits'; end if;
  if public._staff_pin_taken(v_biz, p_pin, p_id) then raise exception 'Someone on your team already uses that PIN. Pick another.'; end if;
  update public.staff set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8))
  where id = p_id and business_id = v_biz and active;
  if not found then raise exception 'Staff member not found'; end if;
end;
$$;

create or replace function public.remove_staff(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_biz uuid := public.my_business_id();
begin
  if v_biz is null then raise exception 'Please sign in to your business account'; end if;
  -- kept, switched off, so past redemptions still show who did them
  update public.staff set active = false where id = p_id and business_id = v_biz;
end;
$$;

create or replace function public.my_staff_link(p_new boolean default false)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  v_biz uuid := public.my_business_id();
  v_token text;
begin
  if v_biz is null then raise exception 'Please sign in to your business account'; end if;
  if p_new then
    insert into public.staff_links (business_id) values (v_biz)
    on conflict (business_id) do update set token = encode(extensions.gen_random_bytes(18), 'hex'), created_at = now()
    returning token into v_token;
  else
    insert into public.staff_links (business_id) values (v_biz) on conflict (business_id) do nothing;
    select token into v_token from public.staff_links where business_id = v_biz;
  end if;
  return v_token;
end;
$$;

-- ---------- Staff side (no sign-in; the link + PIN is the key) ----------

-- Returns the staff member and business for a link + PIN, or a reason it failed.
-- Wrong PINs are recorded; 10 wrong tries on one link in 15 minutes locks that link for 15 minutes.
create or replace function public._staff_auth(p_token text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_biz uuid;
  v_name text;
  v_staff public.staff;
begin
  select l.business_id, b.name into v_biz, v_name
  from public.staff_links l join public.businesses b on b.id = l.business_id
  where l.token = p_token;
  if v_biz is null then return jsonb_build_object('ok', false, 'error', 'This staff link no longer works. Ask your manager for the new one.'); end if;

  delete from public.staff_pin_attempts where at < now() - interval '1 day';
  if (select count(*) from public.staff_pin_attempts where token = p_token and at > now() - interval '15 minutes') >= 10 then
    return jsonb_build_object('ok', false, 'error', 'Too many wrong PINs. Wait 15 minutes, then try again.');
  end if;

  if coalesce(p_pin, '') ~ '^[0-9]{4,6}$' then
    select s.* into v_staff from public.staff s
    where s.business_id = v_biz and s.active and s.pin_hash = extensions.crypt(p_pin, s.pin_hash)
    limit 1;
  end if;
  if v_staff.id is null then
    insert into public.staff_pin_attempts (token) values (p_token);
    return jsonb_build_object('ok', false, 'error', 'That PIN didn’t match. Try again.', 'pin', true);
  end if;

  update public.staff set last_used_at = now() where id = v_staff.id;
  return jsonb_build_object('ok', true, 'staff_id', v_staff.id, 'staff_name', v_staff.name, 'business_id', v_biz, 'business_name', v_name);
end;
$$;

create or replace function public.staff_check(p_token text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb := public._staff_auth(p_token, p_pin);
begin
  if not (v->>'ok')::boolean then return v; end if;
  return jsonb_build_object('ok', true, 'staff_name', v->>'staff_name', 'business_name', v->>'business_name');
end;
$$;

create or replace function public.staff_lookup(p_token text, p_pin text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v jsonb := public._staff_auth(p_token, p_pin);
  r record;
begin
  if not (v->>'ok')::boolean then return v; end if;
  select c.code, d.title, d.deal_price_cents, c.created_at as claimed_at, d.ends_at, c.redeemed_at,
         (c.redeemed_at is null and now() <= d.ends_at + interval '30 minutes') as is_valid
    into r
  from public.claims c join public.deals d on d.id = c.deal_id
  where c.code = upper(btrim(p_code)) and d.business_id = (v->>'business_id')::uuid;
  if not found then return jsonb_build_object('ok', false, 'error', 'No coupon with that code for this business.'); end if;
  return jsonb_build_object('ok', true, 'coupon', to_jsonb(r));
end;
$$;

create or replace function public.staff_redeem(p_token text, p_pin text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v jsonb := public._staff_auth(p_token, p_pin);
  v_claim public.claims;
  v_deal public.deals;
begin
  if not (v->>'ok')::boolean then return v; end if;
  select c.* into v_claim from public.claims c where c.code = upper(btrim(p_code)) for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'Code not found.'); end if;
  select * into v_deal from public.deals where id = v_claim.deal_id;
  if v_deal.business_id is distinct from (v->>'business_id')::uuid then return jsonb_build_object('ok', false, 'error', 'This coupon is for another business.'); end if;
  if v_claim.redeemed_at is not null then return jsonb_build_object('ok', false, 'error', 'Already redeemed.'); end if;
  if now() > v_deal.ends_at + interval '30 minutes' then return jsonb_build_object('ok', false, 'error', 'This coupon has expired.'); end if;
  update public.claims set redeemed_at = now(), redeemed_by_staff = (v->>'staff_id')::uuid where id = v_claim.id;
  return jsonb_build_object('ok', true, 'code', v_claim.code, 'deal_price_cents', v_deal.deal_price_cents, 'staff_name', v->>'staff_name');
end;
$$;

-- ---------- Who can call what ----------
revoke all on function public.my_staff(), public._staff_pin_taken(uuid, text, uuid), public.add_staff(text, text),
  public.set_staff_pin(uuid, text), public.remove_staff(uuid), public.my_staff_link(boolean),
  public._staff_auth(text, text), public.staff_check(text, text), public.staff_lookup(text, text, text),
  public.staff_redeem(text, text, text) from public, anon, authenticated;
grant execute on function public.my_staff(), public.add_staff(text, text), public.set_staff_pin(uuid, text),
  public.remove_staff(uuid), public.my_staff_link(boolean) to authenticated;
grant execute on function public.staff_check(text, text), public.staff_lookup(text, text, text),
  public.staff_redeem(text, text, text) to anon, authenticated;
