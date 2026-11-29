-- Stripe billing: subscription state on user_plans.
--
-- Written only by the Stripe webhook / checkout success page through the
-- service role (lib/supabase/admin.ts). Users keep read-only access to their
-- own row, so they can never grant themselves a plan.

create table if not exists public.user_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'explorer' check (plan in ('explorer', 'pro', 'team')),
  updated_at timestamptz not null default now()
);

alter table public.user_plans enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_plans' and cmd = 'SELECT'
  ) then
    create policy "Users read their own plan"
      on public.user_plans for select
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end $$;

alter table public.user_plans
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text,
  add column if not exists billing_cycle text,
  add column if not exists current_period_end timestamptz,
  add column if not exists cancel_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'user_plans_billing_cycle_check'
  ) then
    alter table public.user_plans
      add constraint user_plans_billing_cycle_check
      check (billing_cycle is null or billing_cycle in ('monthly', 'yearly'));
  end if;
end $$;

-- Webhooks look users up by customer id; one customer per user.
create unique index if not exists user_plans_stripe_customer_id_key
  on public.user_plans (stripe_customer_id);

-- Users: read only. Writes come from the service role.
revoke insert, update, delete on public.user_plans from anon, authenticated;
grant select on public.user_plans to authenticated;
grant select, insert, update, delete on public.user_plans to service_role;
