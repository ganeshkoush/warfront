-- Applied to the Supabase project "warfront" (ivwhibjjpqtwsnpnfvhe) on 2 Dec 2026. Kept here as the record of the schema.
-- Each signed-in user's synced saves and Field Log progress (one row per user).
create table public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  bookmarks jsonb not null default '[]'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint bookmarks_is_array check (jsonb_typeof(bookmarks) = 'array'),
  constraint progress_is_object check (jsonb_typeof(progress) = 'object'),
  constraint user_data_size check (pg_column_size(bookmarks) + pg_column_size(progress) < 200000)
);

alter table public.user_data enable row level security;

-- Only the owner can read or write their row; anonymous visitors get nothing.
create policy "read own data" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own data" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own data" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.user_data from anon;

-- "Delete my account": removes the caller's own auth user; user_data goes with it (on delete cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
