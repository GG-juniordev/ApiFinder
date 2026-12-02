-- Team plan: seats, shared project stacks and team API favorites.
--
-- A Team-plan subscriber owns one team and invites up to 5 developers in
-- total (owner included; TEAM_SEATS in lib/pricing.ts) with an invite link.
-- Members get the owner's Team plan for as long as the owner's subscription
-- is active (see my_team_plan below and lib/ai/plan.ts).
--
-- All reads and writes go through server code with the service role, after
-- the session and team membership are verified (lib/team/*). So RLS is on
-- with no policies: browsers can't touch these tables directly.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  -- One team per owner.
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- Secret part of the current invite link; resetting it revokes old links.
  invite_token text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  -- A developer belongs to at most one team.
  user_id uuid not null unique references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- Project chats whose stack is visible to the rest of the team.
create table if not exists public.team_shared_projects (
  team_id uuid not null references public.teams (id) on delete cascade,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  shared_by uuid not null references auth.users (id) on delete cascade,
  shared_at timestamptz not null default now(),
  primary key (team_id, session_id)
);

create table if not exists public.team_favorites (
  team_id uuid not null references public.teams (id) on delete cascade,
  api_id uuid not null references public.apis (id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (team_id, api_id)
);

create index if not exists team_shared_projects_session_idx
  on public.team_shared_projects (session_id);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_shared_projects enable row level security;
alter table public.team_favorites enable row level security;

revoke all on public.teams, public.team_members, public.team_shared_projects, public.team_favorites
  from anon, authenticated;
grant select, insert, update, delete
  on public.teams, public.team_members, public.team_shared_projects, public.team_favorites
  to service_role;

-- Seat limit, enforced in the database so two people accepting an invite at
-- the same moment can't both take the last seat (the team row is locked).
create or replace function public.enforce_team_seats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  seats int;
begin
  perform 1 from public.teams where id = new.team_id for update;
  select count(*) into seats from public.team_members where team_id = new.team_id;
  if seats >= 5 then
    raise exception 'team_full';
  end if;
  return new;
end;
$$;

drop trigger if exists team_members_seat_limit on public.team_members;
create trigger team_members_seat_limit
  before insert on public.team_members
  for each row execute function public.enforce_team_seats();

-- The Team plan a member gets through their team: 'team' while the team
-- owner's subscription is active, otherwise null. Callable by signed-in
-- users for themselves only (auth.uid()).
create or replace function public.my_team_plan()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select up.plan
  from public.team_members m
  join public.teams t on t.id = m.team_id
  join public.user_plans up on up.user_id = t.owner_id
  where m.user_id = (select auth.uid())
    and up.plan = 'team'
  limit 1
$$;

revoke all on function public.my_team_plan() from public, anon;
grant execute on function public.my_team_plan() to authenticated;
revoke all on function public.enforce_team_seats() from public, anon, authenticated;
