-- CampusCare — Supabase Cloud Setup SQL
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query -> Run
--
-- Privacy invariant:
--   Authenticated profiles, mood check-ins, and habit logs are strictly scoped
--   to each user via Row Level Security (RLS).
--   Keep any future anonymous rooms/stories decoupled from auth.users.

-- 1. User Profiles (paired with Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Student' check (char_length(display_name) between 1 and 80),
  default_visibility text not null default 'anonymous' check (default_visibility in ('anonymous', 'visible')),
  role text not null default 'student_opt_in' check (role in ('student_opt_in', 'moderator', 'counsellor')),
  hard_stop_time text not null default '21:30',
  prompts_paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Automatically create a profile row whenever someone signs up via /signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_vis text;
begin
  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_name is null then
    v_name := split_part(coalesce(new.email, 'Student'), '@', 1);
  end if;

  v_vis := coalesce(new.raw_user_meta_data ->> 'default_visibility', 'anonymous');
  if v_vis not in ('anonymous', 'visible') then
    v_vis := 'anonymous';
  end if;

  insert into public.profiles (id, display_name, default_visibility)
  values (new.id, left(v_name, 80), v_vis)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Daily Mood Check-Ins (Dashboard)
create table if not exists public.mood_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mood text not null check (mood in ('heavy', 'tired', 'steady', 'light', 'calm')),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_mood_checkins_user_created
  on public.mood_checkins (user_id, created_at desc);

alter table public.mood_checkins enable row level security;

create policy "Users can view own mood check-ins"
  on public.mood_checkins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own mood check-ins"
  on public.mood_checkins
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own mood check-ins"
  on public.mood_checkins
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Daily Habits Checklist (Dashboard)
create table if not exists public.daily_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_date date not null default current_date,
  habit_id text not null check (char_length(habit_id) between 1 and 64),
  completed boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (user_id, habit_date, habit_id)
);

create index if not exists idx_daily_habits_user_date
  on public.daily_habits (user_id, habit_date desc);

alter table public.daily_habits enable row level security;

create policy "Users can view own habits"
  on public.daily_habits
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert own habits"
  on public.daily_habits
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own habits"
  on public.daily_habits
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own habits"
  on public.daily_habits
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Always-Reachable Crisis Resources (Public read, no login required)
create table if not exists public.crisis_resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  hours text not null,
  scope text not null check (scope in ('national', 'campus', 'emergency')),
  description text not null,
  priority integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.crisis_resources enable row level security;

create policy "Anyone can read active crisis resources"
  on public.crisis_resources
  for select
  to anon, authenticated
  using (is_active = true);

insert into public.crisis_resources (name, phone, hours, scope, description, priority)
select 'Tele-MANAS (India National Helpline)', '14416', '24/7', 'national',
       'Free, confidential, multilingual mental health support across India (also 1800-891-4416).', 1
where not exists (select 1 from public.crisis_resources where phone = '14416');

insert into public.crisis_resources (name, phone, hours, scope, description, priority)
select 'Campus Counselling Desk', 'EXT-2200', 'Mon–Sat, 9 AM – 6 PM', 'campus',
       'On-campus confidential student counselling desk.', 10
where not exists (select 1 from public.crisis_resources where phone = 'EXT-2200');
