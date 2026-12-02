-- Pre-launch hardening (Supabase advisors, 2026-12-02).

-- 1) Cover every foreign key flagged as unindexed. Account and chat deletion
--    cascade through these columns; without an index each cascade scans the
--    whole table.
create index if not exists chat_messages_user_id_idx
  on public.chat_messages (user_id);
create index if not exists project_stack_items_user_id_idx
  on public.project_stack_items (user_id);
create index if not exists project_stack_items_api_id_idx
  on public.project_stack_items (api_id);
create index if not exists team_favorites_api_id_idx
  on public.team_favorites (api_id);
create index if not exists team_favorites_added_by_idx
  on public.team_favorites (added_by);
create index if not exists team_shared_projects_shared_by_idx
  on public.team_shared_projects (shared_by);
create index if not exists api_submissions_published_api_id_idx
  on public.api_submissions (published_api_id);
-- Admin review queue: pending submissions, oldest/newest first.
create index if not exists api_submissions_status_created_idx
  on public.api_submissions (status, created_at desc);

-- 2) public.rls_auto_enable() is a SECURITY DEFINER event-trigger function
--    that PUBLIC/anon/authenticated could reach at /rest/v1/rpc. It is only
--    meant to run as an event trigger, so nobody needs EXECUTE on it.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- 3) TRUNCATE bypasses RLS. PostgREST never issues it, but no client role
--    should hold it (defense in depth). Same for anon on user-owned tables.
revoke truncate on
  public.ai_usage_events, public.api_submissions, public.chat_messages,
  public.chat_sessions, public.profiles, public.project_stack_items,
  public.user_plans
from anon, authenticated;

revoke all on
  public.ai_usage_events, public.api_submissions, public.chat_messages,
  public.chat_sessions, public.profiles, public.project_stack_items,
  public.user_plans
from anon;

-- 4) Usage events: users only read them (writes go through
--    consume_ai_message / refund_ai_message, both SECURITY DEFINER).
revoke insert, update, delete on public.ai_usage_events from authenticated;

-- 5) Refund one AI message when the request failed before the model produced
--    anything (lib/ai/plan.ts refundAiMessage). SERVICE ROLE ONLY: if users
--    could call it they could refund every message and bypass the limit.
--    Removes that user's most recent event of that kind (last 10 minutes).
create or replace function public.refund_ai_message(p_user uuid, p_kind text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.ai_usage_events
   where id = (
     select e.id from public.ai_usage_events e
      where e.user_id = p_user
        and e.kind = p_kind
        and e.created_at > now() - interval '10 minutes'
      order by e.created_at desc
      limit 1
   );
$$;
revoke all on function public.refund_ai_message(uuid, text) from public, anon, authenticated;
grant execute on function public.refund_ai_message(uuid, text) to service_role;
