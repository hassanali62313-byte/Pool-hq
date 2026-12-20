-- Pool-hq / Skill Arcade Hub — Complete Supabase Schema & Row Level Security
-- Supabase is the primary and ONLY storage database.
-- Run this script in Supabase Dashboard -> SQL Editor (safe to re-run).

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

-- 4. Global Hub / Admin configuration (single row id = 'global')
create table if not exists public.app_config (
  id text primary key,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_app_config_updated_at on public.app_config;
create trigger set_app_config_updated_at
  before update on public.app_config
  for each row execute function public.handle_updated_at();

insert into public.app_config (id, config)
values ('global', '{}'::jsonb)
on conflict (id) do nothing;

-- 5. Direct Credit Transfer audit logs
create table if not exists public.credit_transfers (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  amount integer not null check (amount > 0),
  by_email text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_transfers_created
  on public.credit_transfers (created_at desc);

-- 6. Public non-PII Leaderboard view (never exposes player emails)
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

-- 7. Enable Row Level Security (RLS) on every table
alter table public.player_profiles enable row level security;
alter table public.match_history enable row level security;
alter table public.credit_requests enable row level security;
alter table public.app_config enable row level security;
alter table public.credit_transfers enable row level security;

-- Helper check for Super Admin (must match authenticated JWT email)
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

-- app_config policies (public read for room settings/event banner, admin write only)
drop policy if exists "Anyone reads global config" on public.app_config;
create policy "Anyone reads global config"
  on public.app_config for select
  using (true);

drop policy if exists "Only admin updates global config" on public.app_config;
create policy "Only admin updates global config"
  on public.app_config for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- credit_transfers policies (admin only)
drop policy if exists "Only admin manages credit transfers" on public.credit_transfers;
create policy "Only admin manages credit transfers"
  on public.credit_transfers for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8. Secure server-side RPC for Super-Admin direct credit grants
create or replace function public.admin_grant_credits(
  target_email text,
  grant_amount integer,
  grant_note text default 'Super-Admin Direct Credit Grant'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned_email text := lower(trim(target_email));
  admin_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  updated_count integer := 0;
  new_log_id uuid;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: Super-Admin access required';
  end if;

  if cleaned_email = '' or cleaned_email not like '%@%' then
    raise exception 'Invalid recipient email address';
  end if;

  if grant_amount is null or grant_amount <= 0 then
    raise exception 'Grant amount must be greater than zero';
  end if;

  update public.player_profiles
  set coins = greatest(0, coins + grant_amount)
  where lower(email) = cleaned_email;

  get diagnostics updated_count = row_count;

  if updated_count = 0 then
    raise exception 'No registered player profile found for %', cleaned_email;
  end if;

  insert into public.credit_transfers (to_email, amount, by_email, note)
  values (cleaned_email, grant_amount, admin_email, coalesce(nullif(trim(grant_note), ''), 'Super-Admin Direct Credit Grant'))
  returning id into new_log_id;

  return jsonb_build_object(
    'id', new_log_id,
    'toEmail', cleaned_email,
    'amount', grant_amount,
    'byEmail', admin_email,
    'note', coalesce(nullif(trim(grant_note), ''), 'Super-Admin Direct Credit Grant'),
    'timestamp', now()
  );
end;
$$;

grant execute on function public.admin_grant_credits(text, integer, text) to authenticated;
