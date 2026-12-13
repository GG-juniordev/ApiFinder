-- "Someone saved your API" notifications + "Clear all" for the navbar bell.
--
-- Review notifications stay derived from api_submissions (see
-- 20261201000000_review_notifications.sql). Save events have no row of their
-- own, so they get one table, written only by a trigger on saved_apis.
--
-- Before this migration runs the app keeps working: no save notifications,
-- and "Clear all" reports that the migration is missing.

-- ---------------------------------------------------------------------------
-- 1) Event notifications
-- ---------------------------------------------------------------------------

create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  -- Recipient.
  user_id      uuid not null references auth.users (id) on delete cascade,
  -- Who caused it. Never exposed to the recipient (see the column grants).
  actor_id     uuid references auth.users (id) on delete cascade,
  type         text not null,
  api_id       uuid references public.apis (id) on delete cascade,
  created_at   timestamptz not null default now(),
  read_at      timestamptz,
  -- "Clear all" soft-dismisses: the row stays, so the dedupe index below
  -- still stops unsave/re-save from notifying again.
  dismissed_at timestamptz,
  constraint notifications_type_check check (type = any (array['api_saved'])),
  constraint notifications_api_saved_check check (
    type <> 'api_saved' or (actor_id is not null and api_id is not null)
  )
);

-- Anti-spam: one "saved" notification per (owner, saver, API), ever.
create unique index if not exists notifications_api_saved_once
  on public.notifications (user_id, actor_id, api_id, type)
  where type = 'api_saved';
-- The bell: a user's active notifications, newest first.
create index if not exists notifications_user_active_idx
  on public.notifications (user_id, created_at desc)
  where dismissed_at is null;
-- FK cascades (deleting a user or an API).
create index if not exists notifications_actor_id_idx on public.notifications (actor_id);
create index if not exists notifications_api_id_idx on public.notifications (api_id);

alter table public.notifications enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'notifications'
                 and policyname = 'Users read their notifications') then
    create policy "Users read their notifications" on public.notifications
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy "Users update their notifications" on public.notifications
      for update to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
end $$;

-- Rows are only created by the trigger below and removed by FK cascades.
-- Users may read their own rows (without actor_id, so savers stay
-- anonymous) and set only read_at / dismissed_at.
revoke all on public.notifications from anon, authenticated;
grant select (id, user_id, type, api_id, created_at, read_at, dismissed_at)
  on public.notifications to authenticated;
grant update (read_at, dismissed_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Notify the API's owner when someone saves it
-- ---------------------------------------------------------------------------
-- Owner = the submitter whose approved submission published the API. Seeded
-- and admin-created APIs have no such submission, so no one is notified.
-- Never notifies for self-saves. Any error is swallowed (inner block =
-- savepoint): saving must always succeed.

create or replace function private.notify_api_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
begin
  begin
    select s.user_id
      into owner_id
      from public.api_submissions s
     where s.published_api_id = new.api_id
       and s.status = 'approved'
     order by s.reviewed_at desc nulls last
     limit 1;

    if owner_id is not null and owner_id <> new.user_id then
      insert into public.notifications (user_id, actor_id, type, api_id)
      values (owner_id, new.user_id, 'api_saved', new.api_id)
      on conflict (user_id, actor_id, api_id, type) where type = 'api_saved'
      do nothing;
    end if;
  exception when others then
    raise warning 'notify_api_saved: % (%)', sqlerrm, sqlstate;
  end;
  return new;
end;
$$;
revoke all on function private.notify_api_saved() from public;

drop trigger if exists saved_apis_notify_owner on public.saved_apis;
create trigger saved_apis_notify_owner
  after insert on public.saved_apis
  for each row execute function private.notify_api_saved();

-- ---------------------------------------------------------------------------
-- 3) "Clear all" for derived review notifications
-- ---------------------------------------------------------------------------
-- Reviews older than this are hidden from the bell (the submissions
-- themselves are untouched). Users already upsert their own profile row.

alter table public.profiles
  add column if not exists notifications_cleared_at timestamptz;
