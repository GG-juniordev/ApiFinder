-- Admin console (/admin): sponsored listings and submission review fields.
--
-- All admin writes go through the service role after a server-side check of
-- ADMIN_EMAIL (lib/admin/auth.ts), so no new RLS policies are needed. The app
-- keeps working before this migration runs: missing columns are skipped.

-- Paid placements must be labelled as advertising ("Sponsored"), separately
-- from editorial "Featured" picks.
alter table public.apis
  add column if not exists is_sponsored boolean not null default false;

-- Review trail for submissions: an internal note (e.g. why it was rejected),
-- when it was reviewed, and the catalog entry it was published as.
alter table public.api_submissions
  add column if not exists review_note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists published_api_id uuid references public.apis (id) on delete set null;
