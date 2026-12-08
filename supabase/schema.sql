create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (char_length(btrim(category)) between 1 and 60),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  location text not null check (char_length(btrim(location)) between 1 and 120),
  price integer check (price is null or price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists jobs_user_id_created_at_idx
  on public.jobs (user_id, created_at desc);

create or replace function public.set_job_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_job_updated_at on public.jobs;
create trigger set_job_updated_at
  before update on public.jobs
  for each row execute function public.set_job_updated_at();

alter table public.jobs enable row level security;
revoke all on table public.jobs from anon;
grant select, insert, update, delete on table public.jobs to authenticated;

drop policy if exists "Users can read their own jobs" on public.jobs;
create policy "Users can read their own jobs"
  on public.jobs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own jobs" on public.jobs;
create policy "Users can create their own jobs"
  on public.jobs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own jobs" on public.jobs;
create policy "Users can update their own jobs"
  on public.jobs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own jobs" on public.jobs;
create policy "Users can delete their own jobs"
  on public.jobs for delete to authenticated
  using ((select auth.uid()) = user_id);
