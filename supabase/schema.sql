-- Pool-hq / Skill Arcade Hub — Supabase Schema & Row Level Security
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / CREATE OR REPLACE).

create extension if not exists pgcrypto;

-- 1. Player profiles (owned by auth.users)
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Player',
  region text not null default 'pk',
  coins integer not null default 20 check (coins >= 0),
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  matches_played integer not null default 0 check (matches_played >= 0),
  pool_wins integer not null default 0 check (pool_wins >= 0),
  snooker_wins integer not null default 0 check (snooker_wins >= 0),
  ludo_wins integer not null default 0 check (ludo_wins >= 0),
  win_streak integer not null default 0 check (win_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  balls_potted integer not null default 0 check (balls_potted >= 0),
  equipped_felt text not null default 'emerald',
  equipped_cue text not null default 'carbon',
  equipped_ball_set text not null default 'classic',
  equipped_ludo_board text not null default 'modern_pastel',
  equipped_dice_skin text not null default 'royal_obsidian_gold',
  equipped_ludo_piece text not null default 'knight',
  welcome_bonus_granted boolean not null default true,
  profile_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current automatically
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_player_profiles_updated_at on public.player_profiles;
create trigger set_player_profiles_updated_at
  before update on public.player_profiles
  for each row execute function public.handle_updated_at();

-- 2. Match history (per user)
create table if not exists public.match_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('pool_8ball', 'snooker', 'ludo')),
  room_name text not null,
  tier text not null check (tier in ('free', 'standard', 'tournament')),
  result text not null check (result in ('won', 'lost', 'practice')),
  credits_delta integer not null default 0,
  score_summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_match_history_user_created
  on public.match_history (user_id, created_at desc);

-- 3. Manual checkout verification requests (EasyPaisa / JazzCash / Bank)
create table if not exists public.credit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  method text not null check (method in ('easypaisa', 'jazzcash', 'bank')),
  pack_title text not null,
  credits integer not null check (credits > 0),
  pkr_amount integer not null check (pkr_amount > 0),
  reference_id text not null,
  status text not null default 'pending_verification' check (status in ('pending_verification', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- 4. Public non-PII Leaderboard view (never exposes player emails)
create or replace view public.leaderboard_entries
with (security_invoker = false) as
select
  user_id as id,
  display_name,
  region,
  level,
  pool_wins,
  snooker_wins,
  ludo_wins,
  (pool_wins + snooker_wins + ludo_wins) as total_wins,
  win_streak
from public.player_profiles;

grant select on public.leaderboard_entries to anon, authenticated;

-- 5. Enable Row Level Security (RLS) on every table
alter table public.player_profiles enable row level security;
alter table public.match_history enable row level security;
alter table public.credit_requests enable row level security;

-- Helper check for Super Admin (replace email if changed)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'hassan.ali62313@gmail.com';
$$;

-- player_profiles policies
drop policy if exists "Users read own profile or admin" on public.player_profiles;
create policy "Users read own profile or admin"
  on public.player_profiles for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users insert own profile" on public.player_profiles;
create policy "Users insert own profile"
  on public.player_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own profile or admin" on public.player_profiles;
create policy "Users update own profile or admin"
  on public.player_profiles for update
  using (auth.uid() = user_id or public.is_super_admin())
  with check (auth.uid() = user_id or public.is_super_admin());

-- match_history policies
drop policy if exists "Users read own match history or admin" on public.match_history;
create policy "Users read own match history or admin"
  on public.match_history for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users insert own match history" on public.match_history;
create policy "Users insert own match history"
  on public.match_history for insert
  with check (auth.uid() = user_id);

-- credit_requests policies
drop policy if exists "Users read own credit requests or admin" on public.credit_requests;
create policy "Users read own credit requests or admin"
  on public.credit_requests for select
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Users insert own credit requests" on public.credit_requests;
create policy "Users insert own credit requests"
  on public.credit_requests for insert
  with check (auth.uid() = user_id and status = 'pending_verification');

drop policy if exists "Only admin updates credit requests" on public.credit_requests;
create policy "Only admin updates credit requests"
  on public.credit_requests for update
  using (public.is_super_admin())
  with check (public.is_super_admin());
