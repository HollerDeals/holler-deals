-- Who a deal suits (kids, date night, groups), set by owners and used for visitor filters.
alter table public.deals add column if not exists good_for text[] not null default '{}'
  check (good_for <@ array['kids', 'date', 'groups']::text[]);
