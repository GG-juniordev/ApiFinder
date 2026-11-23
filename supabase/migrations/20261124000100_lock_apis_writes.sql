-- Defense in depth: the directory is read-only for API clients.
-- RLS already blocks writes (no INSERT/UPDATE/DELETE policies), but Supabase's
-- default privileges still grant them at the table level. Revoke them so a
-- future permissive policy can't accidentally open writes.
revoke insert, update, delete, truncate on public.apis from anon, authenticated;

-- Bookmarks: users only ever insert and delete their own rows.
revoke update, truncate on public.saved_apis from anon, authenticated;
revoke all on public.saved_apis from anon;
