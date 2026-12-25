-- Up to 6 extra photos per business, shown as a gallery on deal pages.
alter table public.businesses add column if not exists gallery text[] not null default '{}' check (cardinality(gallery) <= 6);
