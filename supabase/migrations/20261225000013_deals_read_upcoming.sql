-- Visitors can also see live deals scheduled to start within the next 12 hours ("Coming up later").
-- Claiming still only works once a deal has started (claim_deal checks starts_at).
drop policy if exists "read deals" on public.deals;
create policy "read deals" on public.deals for select using (
  ((status = 'live') and (now() >= starts_at - interval '12 hours') and (now() <= ends_at))
  or (business_id = (select public.my_business_id()))
  or (select public.is_admin())
);
