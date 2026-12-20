import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  CheckoutPlaceholderRequest,
  GameCategory,
  PlayerProfile,
  RoomTier,
} from '../types';

const rawUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

function isValidSupabaseUrl(url: string): boolean {
  if (!url || url.includes('YOUR_PROJECT_REF')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidSupabaseUrl(rawUrl) && Boolean(rawAnonKey) && !rawAnonKey.includes('YOUR_SUPABASE_');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseLeaderboardRow {
  id: string;
  display_name: string;
  region: string;
  level: number;
  pool_wins: number;
  snooker_wins: number;
  ludo_wins: number;
  total_wins: number;
  win_streak: number;
}

export async function signInWithSupabaseMagicLink(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured yet.' };
  const cleaned = email.trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  try {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOtp({
      email: cleaned,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not send sign-in link. Please try again.' };
  }
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {}
}

export async function fetchProfileFromSupabase(): Promise<Partial<PlayerProfile> | null> {
  if (!supabase) return null;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return null;

    const { data, error } = await supabase
      .from('player_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error || !data) return null;

    const extra = (data.profile_data && typeof data.profile_data === 'object' ? data.profile_data : {}) as Partial<PlayerProfile>;

    return {
      ...extra,
      email: user.email || data.email || null,
      displayName: data.display_name || extra.displayName || user.email?.split('@')[0] || 'Player',
      coins: typeof data.coins === 'number' ? data.coins : extra.coins,
      xp: typeof data.xp === 'number' ? data.xp : extra.xp,
      level: typeof data.level === 'number' ? data.level : extra.level,
      wins: typeof data.wins === 'number' ? data.wins : extra.wins,
      losses: typeof data.losses === 'number' ? data.losses : extra.losses,
      matchesPlayed: typeof data.matches_played === 'number' ? data.matches_played : extra.matchesPlayed,
      poolWins: typeof data.pool_wins === 'number' ? data.pool_wins : extra.poolWins,
      snookerWins: typeof data.snooker_wins === 'number' ? data.snooker_wins : extra.snookerWins,
      ludoWins: typeof data.ludo_wins === 'number' ? data.ludo_wins : extra.ludoWins,
      winStreak: typeof data.win_streak === 'number' ? data.win_streak : extra.winStreak,
      bestStreak: typeof data.best_streak === 'number' ? data.best_streak : extra.bestStreak,
      ballsPotted: typeof data.balls_potted === 'number' ? data.balls_potted : extra.ballsPotted,
      equippedFelt: data.equipped_felt || extra.equippedFelt,
      equippedCue: data.equipped_cue || extra.equippedCue,
      equippedBallSet: data.equipped_ball_set || extra.equippedBallSet,
      equippedLudoBoard: data.equipped_ludo_board || extra.equippedLudoBoard,
      equippedDiceSkin: data.equipped_dice_skin || extra.equippedDiceSkin,
      equippedLudoPiece: data.equipped_ludo_piece || extra.equippedLudoPiece,
      welcomeBonusGranted: Boolean(data.welcome_bonus_granted ?? true),
    };
  } catch {
    return null;
  }
}

export async function syncProfileToSupabase(profile: PlayerProfile): Promise<void> {
  if (!supabase) return;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return;

    const payload = {
      user_id: user.id,
      email: user.email || profile.email,
      display_name: (profile.displayName || 'Player').slice(0, 80),
      coins: Math.max(0, Math.floor(profile.coins || 0)),
      xp: Math.max(0, Math.floor(profile.xp || 0)),
      level: Math.max(1, Math.floor(profile.level || 1)),
      wins: Math.max(0, Math.floor(profile.wins || 0)),
      losses: Math.max(0, Math.floor(profile.losses || 0)),
      matches_played: Math.max(0, Math.floor(profile.matchesPlayed || 0)),
      pool_wins: Math.max(0, Math.floor(profile.poolWins || 0)),
      snooker_wins: Math.max(0, Math.floor(profile.snookerWins || 0)),
      ludo_wins: Math.max(0, Math.floor(profile.ludoWins || 0)),
      win_streak: Math.max(0, Math.floor(profile.winStreak || 0)),
      best_streak: Math.max(0, Math.floor(profile.bestStreak || 0)),
      balls_potted: Math.max(0, Math.floor(profile.ballsPotted || 0)),
      equipped_felt: profile.equippedFelt || 'emerald',
      equipped_cue: profile.equippedCue || 'carbon',
      equipped_ball_set: profile.equippedBallSet || 'classic',
      equipped_ludo_board: profile.equippedLudoBoard || 'modern_pastel',
      equipped_dice_skin: profile.equippedDiceSkin || 'royal_obsidian_gold',
      equipped_ludo_piece: profile.equippedLudoPiece || 'knight',
      welcome_bonus_granted: Boolean(profile.welcomeBonusGranted ?? true),
      profile_data: {
        solidsPotted: profile.solidsPotted,
        stripesPotted: profile.stripesPotted,
        combosCompleted: profile.combosCompleted,
        bankShotsCompleted: profile.bankShotsCompleted,
        unlockedTables: profile.unlockedTables,
        unlockedCues: profile.unlockedCues,
        unlockedBallSets: profile.unlockedBallSets,
        unlockedLudoBoards: profile.unlockedLudoBoards,
        unlockedDiceSkins: profile.unlockedDiceSkins,
        challenges: profile.challenges,
      },
    };

    await supabase.from('player_profiles').upsert(payload, { onConflict: 'user_id' });
  } catch {
    // Keep app playable offline / when schema isn't applied yet
  }
}

export async function logMatchToSupabase(entry: {
  category: GameCategory;
  roomName: string;
  tier: RoomTier;
  result: 'won' | 'lost' | 'practice';
  creditsDelta: number;
  scoreSummary: string;
}): Promise<void> {
  if (!supabase) return;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return;

    await supabase.from('match_history').insert({
      user_id: user.id,
      category: entry.category,
      room_name: entry.roomName.slice(0, 120),
      tier: entry.tier,
      result: entry.result,
      credits_delta: Math.floor(entry.creditsDelta),
      score_summary: entry.scoreSummary.slice(0, 200),
    });
  } catch {}
}

export async function submitCheckoutToSupabase(
  req: Omit<CheckoutPlaceholderRequest, 'id' | 'status' | 'timestamp'>
): Promise<void> {
  if (!supabase) return;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return;

    await supabase.from('credit_requests').insert({
      user_id: user.id,
      email: (user.email || req.email).slice(0, 160),
      method: req.method,
      pack_title: req.packTitle.slice(0, 120),
      credits: Math.max(1, Math.floor(req.credits)),
      pkr_amount: Math.max(1, Math.floor(req.pkrAmount)),
      reference_id: req.referenceId.slice(0, 120),
      status: 'pending_verification',
    });
  } catch {}
}

export async function fetchSupabaseLeaderboard(limit = 50): Promise<SupabaseLeaderboardRow[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .select('id, display_name, region, level, pool_wins, snooker_wins, ludo_wins, total_wins, win_streak')
      .order('total_wins', { ascending: false })
      .limit(Math.min(100, Math.max(1, limit)));

    if (error || !Array.isArray(data)) return [];
    return data as SupabaseLeaderboardRow[];
  } catch {
    return [];
  }
}
