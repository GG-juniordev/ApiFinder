-- In-app notifications for submission reviews (the navbar bell).
--
-- Notifications are derived from api_submissions (status + reviewed_at, set
-- by the admin console), so nothing new is written when an admin reviews.
-- Before this migration runs the app keeps working, just without the unread
-- badge and the message to the submitter.

-- When the user last opened their notifications: reviews after it are
-- unread. Users already upsert their own profile row, so no new RLS policy
-- is needed.
alter table public.profiles
  add column if not exists notifications_seen_at timestamptz;

-- A message the admin writes FOR the submitter when rejecting (shown in
-- their notifications and submissions list). Kept apart from review_note,
-- which the console labels internal and never shows to submitters.
alter table public.api_submissions
  add column if not exists review_message text;
