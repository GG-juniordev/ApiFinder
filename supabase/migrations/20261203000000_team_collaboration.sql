-- Team collaboration on shared project stacks: teammates edit the stack
-- (who added each API), discuss it in a comment thread and react to each
-- API (👍 / 👎 / needs review).
--
-- Like the teams migration, the new tables are service-role only: server
-- code checks the session, the seat and that the stack is shared with the
-- caller's team before every read or write (lib/team/*).

-- Who added an API to a stack (null: the project's owner, or older rows).
alter table public.project_stack_items
  add column if not exists added_by uuid references auth.users (id) on delete set null;

create table if not exists public.team_stack_comments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists team_stack_comments_thread_idx
  on public.team_stack_comments (team_id, session_id, created_at);

-- One reaction per person per API; changing it replaces the old one.
create table if not exists public.team_stack_reactions (
  team_id uuid not null references public.teams (id) on delete cascade,
  item_id uuid not null references public.project_stack_items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reaction text not null check (reaction in ('up', 'down', 'review')),
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

create index if not exists team_stack_reactions_team_idx
  on public.team_stack_reactions (team_id);

-- Cover the FKs used by cascades (account / chat deletion) and lookups.
create index if not exists team_stack_comments_session_idx
  on public.team_stack_comments (session_id);
create index if not exists team_stack_comments_user_idx
  on public.team_stack_comments (user_id);
create index if not exists team_stack_reactions_user_idx
  on public.team_stack_reactions (user_id);
create index if not exists project_stack_items_added_by_idx
  on public.project_stack_items (added_by);

alter table public.team_stack_comments enable row level security;
alter table public.team_stack_reactions enable row level security;

revoke all on public.team_stack_comments, public.team_stack_reactions from anon, authenticated;
grant select, insert, update, delete
  on public.team_stack_comments, public.team_stack_reactions
  to service_role;
