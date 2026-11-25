-- The "Key endpoints" section was removed from API pages, so the curated
-- endpoint lists are no longer seeded or read anywhere.
alter table public.apis drop column if exists endpoints;
