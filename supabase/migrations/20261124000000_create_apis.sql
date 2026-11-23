-- =============================================================================
-- API Finder: API directory + saved APIs
-- =============================================================================
-- Run in the Supabase SQL Editor (or `supabase db push`), then run
-- supabase/seed.sql to load the 50 starter APIs.
--
-- Note: this does not touch the existing `public.api` table.

-- -----------------------------------------------------------------------------
-- public.apis: the directory
-- -----------------------------------------------------------------------------
create table if not exists public.apis (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique
                    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              text not null check (char_length(name) between 1 and 80),
  tagline           text not null check (char_length(tagline) between 1 and 120),
  description       text not null,
  logo_url          text,
  category          text not null check (category in (
                      'AI & ML', 'Payments', 'Finance', 'Maps & Geo',
                      'Cloud & DevTools', 'Communication', 'Media', 'Social',
                      'Weather & Science', 'Security & Auth', 'Data & Search',
                      'Productivity', 'Gaming')),
  protocol          text not null
                    check (protocol in ('REST', 'GraphQL', 'WebSocket', 'gRPC')),
  auth_type         text not null
                    check (auth_type in ('API Key', 'OAuth2', 'Bearer', 'None')),
  pricing           text not null check (pricing in ('Free', 'Freemium', 'Paid')),
  languages         text[] not null default '{}',
  popularity_score  integer not null default 0 check (popularity_score >= 0),
  docs_url          text not null,
  is_featured       boolean not null default false,
  created_at        timestamptz not null default now()
);

comment on table public.apis is 'Public API directory shown on /explore.';
comment on column public.apis.popularity_score is
  'Save count: seeded baseline plus live saves (maintained by trigger).';

-- Indexes matching the /explore query patterns.
create index if not exists apis_category_idx   on public.apis (category);
create index if not exists apis_pricing_idx    on public.apis (pricing);
create index if not exists apis_protocol_idx   on public.apis (protocol);
create index if not exists apis_popularity_idx on public.apis (popularity_score desc);
create index if not exists apis_created_at_idx on public.apis (created_at desc);
create index if not exists apis_featured_idx   on public.apis (is_featured desc, popularity_score desc);
create index if not exists apis_languages_idx  on public.apis using gin (languages);

-- Directory content is public: anyone may read, nobody may write via the API.
alter table public.apis enable row level security;

drop policy if exists "APIs are readable by everyone" on public.apis;
create policy "APIs are readable by everyone"
  on public.apis for select
  to anon, authenticated
  using (true);

-- New tables are not exposed to the Data API automatically: grant explicitly.
grant select on public.apis to anon, authenticated;

-- -----------------------------------------------------------------------------
-- public.saved_apis: per-user bookmarks
-- -----------------------------------------------------------------------------
create table if not exists public.saved_apis (
  user_id    uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  api_id     uuid not null references public.apis (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, api_id)
);

create index if not exists saved_apis_api_id_idx on public.saved_apis (api_id);

alter table public.saved_apis enable row level security;

-- Each user can only see, add and remove their own bookmarks.
drop policy if exists "Users read their saved APIs" on public.saved_apis;
create policy "Users read their saved APIs"
  on public.saved_apis for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users save APIs for themselves" on public.saved_apis;
create policy "Users save APIs for themselves"
  on public.saved_apis for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their saved APIs" on public.saved_apis;
create policy "Users remove their saved APIs"
  on public.saved_apis for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.saved_apis to authenticated;

-- -----------------------------------------------------------------------------
-- Keep apis.popularity_score in sync with saves
-- -----------------------------------------------------------------------------
-- Users can't update `apis` directly, so the trigger runs as its owner.
-- It lives in a non-exposed schema (not callable through the Data API),
-- pins search_path, and only ever adds or subtracts 1 for the row involved.
create schema if not exists private;

create or replace function private.sync_api_popularity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.apis
       set popularity_score = popularity_score + 1
     where id = new.api_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.apis
       set popularity_score = greatest(popularity_score - 1, 0)
     where id = old.api_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function private.sync_api_popularity() from public, anon, authenticated;

drop trigger if exists saved_apis_sync_popularity on public.saved_apis;
create trigger saved_apis_sync_popularity
  after insert or delete on public.saved_apis
  for each row execute function private.sync_api_popularity();
