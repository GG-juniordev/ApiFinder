-- Baseline: the core schema as it exists in production (project
-- nejockvbjrjhvihzvvxt), reconstructed from the live catalog on 2026-12-02.
--
-- These objects were originally created from the SQL editor / migrations
-- that were never committed (create_apis, lock_apis_writes, api_details,
-- ai_limits_and_context, api_key_urls, …). This file restores them to source
-- control so `supabase db reset` can rebuild the database and the schema can
-- be reviewed. Everything is idempotent: running it against production is a
-- no-op. Later migrations (user_plans, teams, …) build on top of it.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

create table if not exists public.apis (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null,
  name             text not null,
  tagline          text not null,
  description      text not null,
  logo_url         text,
  category         text not null,
  protocol         text not null,
  auth_type        text not null,
  pricing          text not null,
  languages        text[] not null default '{}'::text[],
  popularity_score integer not null default 0,
  docs_url         text not null,
  is_featured      boolean not null default false,
  created_at       timestamptz not null default now(),
  website_url      text,
  base_url         text,
  github_url       text,
  status_url       text,
  curl_example     text,
  sdks             jsonb not null default '[]'::jsonb,
  api_key_url      text,
  is_sponsored     boolean not null default false,
  constraint apis_slug_key unique (slug),
  constraint apis_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint apis_name_check check (char_length(name) between 1 and 80),
  constraint apis_tagline_check check (char_length(tagline) between 1 and 120),
  constraint apis_category_check check (category = any (array[
    'AI & ML', 'Payments', 'Finance', 'Maps & Geo', 'Cloud & DevTools',
    'Communication', 'Media', 'Social', 'Weather & Science', 'Security & Auth',
    'Data & Search', 'Productivity', 'Gaming'])),
  constraint apis_protocol_check check (protocol = any (array['REST', 'GraphQL', 'WebSocket', 'gRPC'])),
  constraint apis_auth_type_check check (auth_type = any (array['API Key', 'OAuth2', 'Bearer', 'None'])),
  constraint apis_pricing_check check (pricing = any (array['Free', 'Freemium', 'Paid'])),
  constraint apis_popularity_score_check check (popularity_score >= 0),
  constraint apis_sdks_is_array check (jsonb_typeof(sdks) = 'array'),
  constraint apis_api_key_url_https check (api_key_url is null or api_key_url ~ '^https://'),
  constraint apis_website_url_https check (website_url is null or website_url ~ '^https://'),
  constraint apis_github_url_https check (github_url is null or github_url ~ '^https://'),
  constraint apis_status_url_https check (status_url is null or status_url ~ '^https://')
);

create index if not exists apis_category_idx on public.apis (category);
create index if not exists apis_pricing_idx on public.apis (pricing);
create index if not exists apis_protocol_idx on public.apis (protocol);
create index if not exists apis_popularity_idx on public.apis (popularity_score desc);
create index if not exists apis_created_at_idx on public.apis (created_at desc);
create index if not exists apis_featured_idx on public.apis (is_featured desc, popularity_score desc);
create index if not exists apis_languages_idx on public.apis using gin (languages);

alter table public.apis enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'apis'
                 and policyname = 'APIs are readable by everyone') then
    create policy "APIs are readable by everyone" on public.apis
      for select to anon, authenticated using (true);
  end if;
end $$;
-- The directory is read-only for API clients (admin writes use the service role).
revoke insert, update, delete, truncate on public.apis from anon, authenticated;

create table if not exists public.saved_apis (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  api_id     uuid not null references public.apis (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, api_id)
);
create index if not exists saved_apis_api_id_idx on public.saved_apis (api_id);

alter table public.saved_apis enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'saved_apis'
                 and policyname = 'Users read their saved APIs') then
    create policy "Users read their saved APIs" on public.saved_apis
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users save APIs for themselves" on public.saved_apis
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy "Users remove their saved APIs" on public.saved_apis
      for delete to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;
revoke update, truncate on public.saved_apis from anon, authenticated;
revoke all on public.saved_apis from anon;

-- popularity_score = number of saves (kept in sync by trigger).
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
revoke all on function private.sync_api_popularity() from public;

drop trigger if exists saved_apis_sync_popularity on public.saved_apis;
create trigger saved_apis_sync_popularity
  after insert or delete on public.saved_apis
  for each row execute function private.sync_api_popularity();

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  user_id                 uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name            text,
  username                text,
  avatar_url              text,
  default_language        text,
  default_package_manager text,
  default_budget          text,
  updated_at              timestamptz not null default now(),
  notifications_seen_at   timestamptz,
  constraint profiles_display_name_check check (display_name is null or char_length(display_name) between 1 and 60),
  constraint profiles_username_check check (username is null or username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_avatar_url_check check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500)),
  constraint profiles_default_package_manager_check check (default_package_manager is null or default_package_manager ~ '^[a-z0-9.+-]{1,20}$'),
  constraint profiles_default_budget_check check (default_budget is null or default_budget = any (array['free', 'indie', 'startup', 'growth', 'enterprise']))
);
create unique index if not exists profiles_username_key on public.profiles (lower(username)) where username is not null;

alter table public.profiles enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles'
                 and policyname = 'Users read their profile') then
    create policy "Users read their profile" on public.profiles
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users create their profile" on public.profiles
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy "Users update their profile" on public.profiles
      for update to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- AI Workspace: project chats, messages, stacks
-- ---------------------------------------------------------------------------

create table if not exists public.chat_sessions (
  id              uuid primary key,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title           text not null default 'New project chat',
  language        text,
  budget          text,
  seed_api_slug   text,
  seed_context    text,
  pinned          boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  package_manager text,
  agent_prompt    text,
  agent_prompt_at timestamptz,
  constraint chat_sessions_title_check check (char_length(title) between 1 and 120),
  constraint chat_sessions_budget_check check (budget = any (array['free', 'indie', 'startup', 'growth', 'enterprise'])),
  constraint chat_sessions_package_manager_check check (package_manager is null or package_manager ~ '^[a-z0-9.+-]{1,20}$'),
  constraint chat_sessions_agent_prompt_check check (agent_prompt is null or char_length(agent_prompt) <= 100000)
);
create index if not exists chat_sessions_user_idx on public.chat_sessions (user_id, pinned desc, updated_at desc);
create index if not exists chat_sessions_user_created_idx on public.chat_sessions (user_id, created_at desc);

alter table public.chat_sessions enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'chat_sessions'
                 and policyname = 'Users read their chats') then
    create policy "Users read their chats" on public.chat_sessions
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users create their chats" on public.chat_sessions
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy "Users update their chats" on public.chat_sessions
      for update to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
    create policy "Users delete their chats" on public.chat_sessions
      for delete to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;

-- Explorer (free) plan: at most 5 saved project chats (lib/pricing.ts
-- EXPLORER_PROJECT_LIMIT). Serialized per user so parallel creates can't race.
create or replace function private.enforce_project_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan  text;
  v_count integer;
begin
  select plan into v_plan from public.user_plans where user_id = new.user_id;
  if coalesce(v_plan, 'explorer') <> 'explorer' then
    return new;
  end if;

  -- Serialize concurrent creates for the same user.
  perform pg_advisory_xact_lock(hashtextextended('chat_sessions:' || new.user_id::text, 0));

  select count(*) into v_count from public.chat_sessions where user_id = new.user_id;
  if v_count >= 5 then
    raise exception 'PROJECT_LIMIT_REACHED'
      using errcode = 'P0001',
            hint = 'The Explorer plan includes 5 saved project chats.';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_project_limit() from public;
-- (public.user_plans is created in 20261127000000_stripe_billing.sql; plpgsql
-- resolves it at run time, so the trigger can be created here.)

drop trigger if exists chat_sessions_project_limit on public.chat_sessions;
create trigger chat_sessions_project_limit
  before insert on public.chat_sessions
  for each row execute function private.enforce_project_limit();

create table if not exists public.chat_messages (
  id         text primary key,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role       text not null,
  parts      jsonb not null,
  metadata   jsonb,
  created_at timestamptz not null default now(),
  constraint chat_messages_id_check check (char_length(id) between 1 and 100),
  constraint chat_messages_role_check check (role = any (array['user', 'assistant'])),
  constraint chat_messages_parts_check check (jsonb_typeof(parts) = 'array')
);
create index if not exists chat_messages_session_idx on public.chat_messages (session_id, created_at);

alter table public.chat_messages enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'chat_messages'
                 and policyname = 'Users read their messages') then
    create policy "Users read their messages" on public.chat_messages
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users write their messages" on public.chat_messages
      for insert to authenticated with check (
        (select auth.uid()) = user_id
        and exists (select 1 from public.chat_sessions s
                     where s.id = chat_messages.session_id and s.user_id = (select auth.uid())));
    create policy "Users update their messages" on public.chat_messages
      for update to authenticated using ((select auth.uid()) = user_id)
      with check (
        (select auth.uid()) = user_id
        and exists (select 1 from public.chat_sessions s
                     where s.id = chat_messages.session_id and s.user_id = (select auth.uid())));
    create policy "Users delete their messages" on public.chat_messages
      for delete to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;

create table if not exists public.project_stack_items (
  id                   uuid primary key default gen_random_uuid(),
  session_id           uuid not null references public.chat_sessions (id) on delete cascade,
  user_id              uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source               text not null,
  api_id               uuid references public.apis (id) on delete set null,
  slug                 text,
  name                 text not null,
  docs_url             text not null,
  domain               text,
  logo_url             text,
  tier                 text not null,
  est_monthly_cost_usd numeric,
  pricing_note         text,
  install_language     text,
  install_command      text,
  created_at           timestamptz not null default now(),
  constraint project_stack_items_source_check check (source = any (array['catalog', 'web'])),
  constraint project_stack_items_name_check check (char_length(name) between 1 and 80),
  constraint project_stack_items_docs_url_check check (docs_url ~ '^https?://'),
  constraint project_stack_items_tier_check check (tier = any (array['free', 'freemium', 'paid'])),
  constraint project_stack_items_est_monthly_cost_usd_check check (est_monthly_cost_usd >= 0)
);
create unique index if not exists project_stack_items_unique_name on public.project_stack_items (session_id, lower(name));

alter table public.project_stack_items enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'project_stack_items'
                 and policyname = 'Users read their stack') then
    create policy "Users read their stack" on public.project_stack_items
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users add to their stack" on public.project_stack_items
      for insert to authenticated with check (
        (select auth.uid()) = user_id
        and exists (select 1 from public.chat_sessions s
                     where s.id = project_stack_items.session_id and s.user_id = (select auth.uid())));
    create policy "Users remove from their stack" on public.project_stack_items
      for delete to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- AI usage (free-plan daily allowance, paid fair use)
-- ---------------------------------------------------------------------------

create table if not exists public.ai_usage_events (
  id         bigint generated by default as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null,
  created_at timestamptz not null default now(),
  constraint ai_usage_events_kind_check check (kind = any (array['message', 'agent_prompt']))
);
create index if not exists ai_usage_events_user_time_idx on public.ai_usage_events (user_id, created_at desc);

alter table public.ai_usage_events enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ai_usage_events'
                 and policyname = 'Users read their AI usage') then
    create policy "Users read their AI usage" on public.ai_usage_events
      for select to authenticated using ((select auth.uid()) = user_id);
  end if;
end $$;

-- Count one AI request against the caller's rolling 24-hour allowance,
-- atomically (advisory lock per user). p_limit null = record only.
create or replace function public.consume_ai_message(p_kind text, p_limit integer default null)
returns table (allowed boolean, used integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_used   integer;
  v_oldest timestamptz;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if p_kind not in ('message', 'agent_prompt') then
    raise exception 'Invalid usage kind' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('ai_usage:' || v_uid::text, 0));

  select count(*), min(e.created_at)
    into v_used, v_oldest
    from public.ai_usage_events e
   where e.user_id = v_uid
     and e.created_at > now() - interval '24 hours';

  if p_limit is not null and v_used >= p_limit then
    return query select false, v_used, v_oldest + interval '24 hours';
    return;
  end if;

  insert into public.ai_usage_events (user_id, kind) values (v_uid, p_kind);
  return query select true, v_used + 1, coalesce(v_oldest, now()) + interval '24 hours';
end;
$$;
revoke all on function public.consume_ai_message(text, integer) from public, anon;
grant execute on function public.consume_ai_message(text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- API submissions
-- ---------------------------------------------------------------------------

create table if not exists public.api_submissions (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name               text not null,
  docs_url           text not null,
  website_url        text,
  suggested_category text,
  pricing            text,
  summary            text,
  status             text not null default 'pending',
  created_at         timestamptz not null default now(),
  tagline            text,
  description        text,
  logo_url           text,
  protocol           text,
  auth_type          text,
  languages          text[] not null default '{}'::text[],
  wants_featured     boolean not null default false,
  api_key_url        text,
  review_note        text,
  reviewed_at        timestamptz,
  published_api_id   uuid references public.apis (id) on delete set null,
  review_message     text,
  constraint api_submissions_name_check check (char_length(name) between 1 and 80),
  constraint api_submissions_docs_url_check check (docs_url ~ '^https?://'),
  constraint api_submissions_pricing_check check (pricing = any (array['Free', 'Freemium', 'Paid'])),
  constraint api_submissions_summary_check check (char_length(summary) <= 600),
  constraint api_submissions_status_check check (status = any (array['pending', 'approved', 'rejected'])),
  constraint api_submissions_tagline_check check (tagline is null or char_length(tagline) between 1 and 120),
  constraint api_submissions_description_check check (description is null or char_length(description) <= 2000),
  constraint api_submissions_logo_url_check check (logo_url is null or logo_url ~ '^https://'),
  constraint api_submissions_protocol_check check (protocol is null or protocol = any (array['REST', 'GraphQL', 'WebSocket', 'gRPC'])),
  constraint api_submissions_auth_type_check check (auth_type is null or auth_type = any (array['API Key', 'OAuth2', 'Bearer', 'None'])),
  constraint api_submissions_languages_check check (cardinality(languages) <= 15),
  constraint api_submissions_api_key_url_check check (api_key_url is null or api_key_url ~ '^https://')
);
create unique index if not exists api_submissions_unique_per_user on public.api_submissions (user_id, lower(name));

alter table public.api_submissions enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'api_submissions'
                 and policyname = 'Users read their submissions') then
    create policy "Users read their submissions" on public.api_submissions
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users submit APIs" on public.api_submissions
      for insert to authenticated with check ((select auth.uid()) = user_id and status = 'pending');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Account deletion: removes the auth user; every user-owned row cascades
-- (profiles, saved_apis, chat_*, project_stack_items, ai_usage_events,
-- api_submissions, user_plans, teams/team_members). The app cancels any
-- Stripe subscription BEFORE calling this (lib/account/actions.ts).
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
