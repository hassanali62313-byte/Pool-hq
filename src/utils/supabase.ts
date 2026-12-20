import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AdminConfig,
  CheckoutPlaceholderRequest,
  CreditTransferLog,
  GameCategory,
  MatchHistoryEntry,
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

export interface SupabaseAdminPlayerRow {
  user_id: string;
  email: string | null;
  display_name: string;
  level: number;
  coins: number;
  wins: number;
  pool_wins: number;
  snooker_wins: number;
  ludo_wins: number;
  win_streak: number;
}

export async function signInWithSupabaseMagicLink(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.',
    };
  }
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

    const extra = (
      data.profile_data && typeof data.profile_data === 'object' ? data.profile_data : {}
    ) as Partial<PlayerProfile>;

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

export async function fetchMatchHistoryFromSupabase(limit = 20): Promise<MatchHistoryEntry[]> {
  if (!supabase) return [];
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return [];

    const { data, error } = await supabase
      .from('match_history')
      .select('id, category, room_name, tier, result, credits_delta, score_summary, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(Math.min(50, Math.max(1, limit)));

    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: row.id,
      category: row.category as GameCategory,
      roomName: row.room_name,
      tier: row.tier as RoomTier,
      result: row.result as 'won' | 'lost' | 'practice',
      creditsDelta: row.credits_delta ?? 0,
      scoreSummary: row.score_summary || '',
      timestamp: row.created_at,
    }));
  } catch {
    return [];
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
  } catch {}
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
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return { ok: false, error: 'Please sign in first to submit a credit request.' };

    const { data, error } = await supabase
      .from('credit_requests')
      .insert({
        user_id: user.id,
        email: (user.email || req.email).slice(0, 160),
        method: req.method,
        pack_title: req.packTitle.slice(0, 120),
        credits: Math.max(1, Math.floor(req.credits)),
        pkr_amount: Math.max(1, Math.floor(req.pkrAmount)),
        reference_id: req.referenceId.slice(0, 120),
        status: 'pending_verification',
      })
      .select('id')
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data?.id };
  } catch {
    return { ok: false, error: 'Unable to submit checkout request.' };
  }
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

export async function fetchAdminConfigFromSupabase(
  fallback: AdminConfig
): Promise<AdminConfig> {
  if (!supabase) return fallback;
  try {
    const { data, error } = await supabase
      .from('app_config')
      .select('config')
      .eq('id', 'global')
      .maybeSingle();

    if (error || !data || !data.config || typeof data.config !== 'object') return fallback;
    const parsed = data.config as Partial<AdminConfig>;
    return {
      ...fallback,
      ...parsed,
      enabledRoomIds: Array.isArray(parsed.enabledRoomIds)
        ? parsed.enabledRoomIds
        : fallback.enabledRoomIds,
      paymentMethods: {
        ...fallback.paymentMethods,
        ...(parsed.paymentMethods || {}),
      },
    };
  } catch {
    return fallback;
  }
}

export async function saveAdminConfigToSupabase(cfg: AdminConfig): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const { transferLogs: _tl, pendingCheckouts: _pc, ...storable } = cfg;
    const { error } = await supabase
      .from('app_config')
      .upsert({ id: 'global', config: storable }, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to save admin configuration.' };
  }
}

export async function fetchAdminPlayersFromSupabase(): Promise<SupabaseAdminPlayerRow[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('player_profiles')
      .select('user_id, email, display_name, level, coins, wins, pool_wins, snooker_wins, ludo_wins, win_streak')
      .order('coins', { ascending: false })
      .limit(200);
    if (error || !Array.isArray(data)) return [];
    return data as SupabaseAdminPlayerRow[];
  } catch {
    return [];
  }
}

export async function fetchAdminTransfersFromSupabase(): Promise<CreditTransferLog[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('credit_transfers')
      .select('id, to_email, amount, by_email, note, created_at')
      .order('created_at', { ascending: false })
      .limit(40);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: row.id,
      toEmail: row.to_email,
      amount: row.amount,
      byEmail: row.by_email,
      note: row.note,
      timestamp: row.created_at,
    }));
  } catch {
    return [];
  }
}

export async function fetchPendingCheckoutsFromSupabase(): Promise<CheckoutPlaceholderRequest[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('credit_requests')
      .select('id, email, method, pack_title, credits, pkr_amount, reference_id, status, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: row.id,
      email: row.email,
      method: row.method as 'easypaisa' | 'jazzcash' | 'bank',
      packTitle: row.pack_title,
      credits: row.credits,
      pkrAmount: row.pkr_amount,
      referenceId: row.reference_id,
      status: row.status === 'approved' ? 'approved' : 'pending_verification',
      timestamp: row.created_at,
    }));
  } catch {
    return [];
  }
}

export async function approveCheckoutInSupabase(
  req: CheckoutPlaceholderRequest
): Promise<{ ok: boolean; log?: CreditTransferLog; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const grantRes = await adminGrantCreditsInSupabase({
      toEmail: req.email,
      amount: req.credits,
      note: `Checkout Approved (${req.method.toUpperCase()} Ref: ${req.referenceId})`,
    });
    if (!grantRes.ok) return grantRes;

    const { error } = await supabase
      .from('credit_requests')
      .update({ status: 'approved' })
      .eq('id', req.id);
    if (error) return { ok: false, error: error.message };
    return grantRes;
  } catch {
    return { ok: false, error: 'Failed to approve checkout request.' };
  }
}

export async function adminGrantCreditsInSupabase(params: {
  toEmail: string;
  amount: number;
  note?: string;
}): Promise<{ ok: boolean; log?: CreditTransferLog; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const { data, error } = await supabase.rpc('admin_grant_credits', {
      target_email: params.toEmail.trim().toLowerCase(),
      grant_amount: Math.floor(params.amount),
      grant_note: params.note?.trim() || 'Super-Admin Direct Credit Grant',
    });
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      log: data as CreditTransferLog,
    };
  } catch {
    return { ok: false, error: 'Transfer failed. Ensure the player has signed in at least once.' };
  }
}
