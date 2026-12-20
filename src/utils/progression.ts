import {
  AdminConfig,
  BallSetStyle,
  CheckoutPlaceholderRequest,
  CreditTransferLog,
  CueStyle,
  DailyChallenge,
  DiceSkin,
  FeltColor,
  GameCategory,
  LudoBoardTheme,
  LudoPieceTheme,
  MatchHistoryEntry,
  PlayerProfile,
  RoomTier,
} from '../types';

export const SUPER_ADMIN_EMAIL = 'hassan.ali62313@gmail.com';
const WELCOME_BONUS_CREDITS = 20;
const WELCOME_BONUS_SET_KEY = 'pool_welcome_bonus_emails_v1';

const DEFAULT_CHALLENGES: DailyChallenge[] = [
  {
    id: 'ch_stripes',
    title: 'Pot 5 Striped Balls',
    metric: 'stripes',
    target: 5,
    progress: 0,
    coinReward: 15,
    xpReward: 120,
    claimed: false,
  },
  {
    id: 'ch_wins',
    title: 'Win 2 Tournament Matches',
    metric: 'wins',
    target: 2,
    progress: 0,
    coinReward: 25,
    xpReward: 200,
    claimed: false,
  },
  {
    id: 'ch_combo',
    title: 'Pull Off a Combo Shot',
    metric: 'combos',
    target: 1,
    progress: 0,
    coinReward: 10,
    xpReward: 100,
    claimed: false,
  },
  {
    id: 'ch_bank',
    title: 'Sink a Bank Shot',
    metric: 'banks',
    target: 1,
    progress: 0,
    coinReward: 15,
    xpReward: 150,
    claimed: false,
  },
];

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  winBonusCoins: 0,
  xpMultiplier: 1,
  dailySpinMax: 50,
  referralBonus: 20,
  streakBonusPerDay: 10,
  enabledRoomIds: [
    'pool_free',
    'pool_standard',
    'pool_tournament',
    'snooker_free',
    'snooker_standard',
    'snooker_tournament',
    'ludo_free',
    'ludo_standard',
    'ludo_tournament',
  ],
  defaultAimAssist: true,
  tier2MinEntry: 10,
  tier2MaxEntry: 30,
  exchangeRateLabel: '1 Credit = 10 PKR (Tournament Reference)',
  creditsPerPkrRate: 10,
  paymentMethods: {
    easypaisa: true,
    jazzcash: true,
    bank: true,
  },
  eventBannerText: 'Grand Skill Season · Non-Cash Tournament Pass & Trophy Series',
  unlimitedAdminCredits: true,
  featuredTables: ['emerald', 'crimson', 'sapphire', 'gold'],
  featuredCues: ['carbon', 'rosewood', 'ivory_gold', 'dragon'],
  featuredLudoBoards: ['modern_pastel', 'royal_walnut', 'midnight_velvet'],
  featuredDiceSkins: ['royal_obsidian_gold', 'tri_color_lacquer', 'pastel_classic'],
  transferLogs: [],
  pendingCheckouts: [],
};

export function xpNeededForLevel(level: number): number {
  return level * 250;
}

export function computeLevelFromTotalXp(totalXp: number): { level: number; currentXp: number; nextLevelXp: number } {
  let lvl = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpNeededForLevel(lvl)) {
    remaining -= xpNeededForLevel(lvl);
    lvl++;
  }
  return {
    level: lvl,
    currentXp: remaining,
    nextLevelXp: xpNeededForLevel(lvl),
  };
}

export function getRankTitle(level: number): string {
  if (level >= 15) return 'Grandmaster';
  if (level >= 10) return 'Hall Legend';
  if (level >= 6) return 'Pro Tactician';
  if (level >= 3) return 'Club Challenger';
  return 'Amateur';
}

function getProfileKey(email: string | null): string {
  return `pool_profile_v2_${email ? email.trim().toLowerCase() : 'guest'}`;
}

function getGrantedWelcomeEmails(): Set<string> {
  try {
    const raw = localStorage.getItem(WELCOME_BONUS_SET_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
}

function markWelcomeEmailGranted(email: string) {
  try {
    const set = getGrantedWelcomeEmails();
    set.add(email.trim().toLowerCase());
    localStorage.setItem(WELCOME_BONUS_SET_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

export const ALL_LOCKER_TABLES: FeltColor[] = [
  'emerald',
  'midnight',
  'crimson',
  'sapphire',
  'gold',
  'pk',
  'uk',
  'uae',
  'jp',
  'obsidian',
  'slate',
];

export const ALL_LOCKER_CUES: CueStyle[] = [
  'carbon',
  'rosewood',
  'cyber',
  'ivory_gold',
  'dragon',
  'mahogany',
  'ebony',
  'crimson_royal',
];

export function createDefaultProfile(email: string | null): PlayerProfile {
  const emailLower = email ? email.trim().toLowerCase() : null;
  const alreadyGranted = emailLower ? getGrantedWelcomeEmails().has(emailLower) : false;
  const initialCredits = emailLower ? (alreadyGranted ? 0 : WELCOME_BONUS_CREDITS) : WELCOME_BONUS_CREDITS;
  if (emailLower && !alreadyGranted) {
    markWelcomeEmailGranted(emailLower);
  }

  return {
    email,
    displayName: email ? email.split('@')[0] : 'Guest Player',
    coins: initialCredits,
    xp: 0,
    level: 1,
    wins: 0,
    losses: 0,
    matchesPlayed: 0,
    winStreak: 0,
    bestStreak: 0,
    ballsPotted: 0,
    solidsPotted: 0,
    stripesPotted: 0,
    combosCompleted: 0,
    bankShotsCompleted: 0,
    poolWins: 0,
    snookerWins: 0,
    ludoWins: 0,
    welcomeBonusGranted: Boolean(emailLower),
    equippedFelt: 'emerald',
    equippedCue: 'carbon',
    equippedBallSet: 'classic',
    equippedLudoBoard: 'modern_pastel',
    equippedDiceSkin: 'royal_obsidian_gold',
    equippedLudoPiece: 'knight',
    unlockedTables: [...ALL_LOCKER_TABLES],
    unlockedCues: [...ALL_LOCKER_CUES],
    unlockedBallSets: ['classic', 'vibrant', 'ivory'],
    unlockedLudoBoards: ['modern_pastel', 'royal_walnut', 'midnight_velvet'],
    unlockedDiceSkins: ['royal_obsidian_gold', 'tri_color_lacquer', 'pastel_classic'],
    challenges: DEFAULT_CHALLENGES.map(c => ({ ...c })),
    matchHistory: [],
  };
}

export function loadProfile(email: string | null): PlayerProfile {
  const key = getProfileKey(email);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      const base = createDefaultProfile(email);
      const mergedTables = Array.from(new Set([...ALL_LOCKER_TABLES, ...(parsed.unlockedTables || [])]));
      const mergedCues = Array.from(new Set([...ALL_LOCKER_CUES, ...(parsed.unlockedCues || [])]));
      const mergedBoards: LudoBoardTheme[] = Array.from(
        new Set(['modern_pastel', 'royal_walnut', 'midnight_velvet', ...(parsed.unlockedLudoBoards || [])] as LudoBoardTheme[])
      );
      const mergedDice: DiceSkin[] = Array.from(
        new Set(['royal_obsidian_gold', 'tri_color_lacquer', 'pastel_classic', ...(parsed.unlockedDiceSkins || [])] as DiceSkin[])
      );

      let merged: PlayerProfile = {
        ...base,
        ...parsed,
        email,
        displayName: parsed.displayName || base.displayName,
        unlockedTables: mergedTables,
        unlockedCues: mergedCues,
        unlockedBallSets: Array.isArray(parsed.unlockedBallSets) ? parsed.unlockedBallSets : base.unlockedBallSets,
        unlockedLudoBoards: mergedBoards,
        unlockedDiceSkins: mergedDice,
        equippedFelt: parsed.equippedFelt || base.equippedFelt,
        equippedCue: parsed.equippedCue || base.equippedCue,
        equippedBallSet: parsed.equippedBallSet || base.equippedBallSet,
        equippedLudoBoard: parsed.equippedLudoBoard || 'modern_pastel',
        equippedDiceSkin: parsed.equippedDiceSkin || 'royal_obsidian_gold',
        equippedLudoPiece: parsed.equippedLudoPiece || 'knight',
        challenges: Array.isArray(parsed.challenges) && parsed.challenges.length > 0 ? parsed.challenges : base.challenges,
        matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory : [],
      };

      // Idempotent +20 welcome credits for existing saved email account if not yet granted
      if (email) {
        const emailLower = email.trim().toLowerCase();
        const grantedSet = getGrantedWelcomeEmails();
        if (!merged.welcomeBonusGranted && !grantedSet.has(emailLower)) {
          merged = {
            ...merged,
            coins: merged.coins + WELCOME_BONUS_CREDITS,
            welcomeBonusGranted: true,
          };
          markWelcomeEmailGranted(emailLower);
          localStorage.setItem(key, JSON.stringify(merged));
        }
      }

      merged.level = computeLevelFromTotalXp(merged.xp).level;
      return merged;
    }
  } catch {}
  const created = createDefaultProfile(email);
  try {
    localStorage.setItem(key, JSON.stringify(created));
    syncProfileToUsersCatalog(created);
  } catch {}
  return created;
}

export function saveProfile(profile: PlayerProfile): PlayerProfile {
  const key = getProfileKey(profile.email);
  const updated: PlayerProfile = {
    ...profile,
    level: computeLevelFromTotalXp(profile.xp).level,
  };
  try {
    localStorage.setItem(key, JSON.stringify(updated));
    syncProfileToUsersCatalog(updated);
  } catch {}
  return updated;
}

export function mergeGuestIntoEmailProfile(email: string): { profile: PlayerProfile; welcomeAwarded: boolean } {
  const emailLower = email.trim().toLowerCase();
  const existingEmailKey = getProfileKey(email);
  const existingRaw = (() => {
    try {
      return localStorage.getItem(existingEmailKey);
    } catch {
      return null;
    }
  })();

  const grantedSet = getGrantedWelcomeEmails();
  const hadBonusBefore = grantedSet.has(emailLower);

  if (existingRaw) {
    const loaded = loadProfile(email);
    if (!loaded.welcomeBonusGranted && !hadBonusBefore) {
      markWelcomeEmailGranted(emailLower);
      const updated = saveProfile({
        ...loaded,
        coins: loaded.coins + WELCOME_BONUS_CREDITS,
        welcomeBonusGranted: true,
      });
      return { profile: updated, welcomeAwarded: true };
    }
    return { profile: loaded, welcomeAwarded: false };
  }

  // First-time sign-in with this email: carry forward guest wallet & progression + idempotent 20 FREE Welcome Credits
  const guest = loadProfile(null);
  const bonus = hadBonusBefore ? 0 : WELCOME_BONUS_CREDITS;
  markWelcomeEmailGranted(emailLower);

  const migrated: PlayerProfile = {
    ...guest,
    email,
    displayName: email.split('@')[0] || guest.displayName,
    coins: guest.coins + bonus,
    welcomeBonusGranted: true,
  };
  return { profile: saveProfile(migrated), welcomeAwarded: bonus > 0 };
}

export function syncProfileToUsersCatalog(profile: PlayerProfile) {
  if (!profile.email) return;
  try {
    const raw = localStorage.getItem('pool_users_catalog');
    const list: any[] = raw ? JSON.parse(raw) : [];
    const emailLower = profile.email.toLowerCase();
    const idx = list.findIndex((u: any) => (u.email || '').toLowerCase() === emailLower);
    const entry = {
      id: idx >= 0 ? list[idx].id : `user_${Date.now()}`,
      name: profile.displayName,
      email: profile.email,
      role: emailLower === SUPER_ADMIN_EMAIL.toLowerCase() ? 'Super Admin' : 'Player',
      vip: idx >= 0 ? Boolean(list[idx].vip) : false,
      tier: `Lv.${profile.level} ${getRankTitle(profile.level)}`,
      balance: profile.coins,
      wins: profile.wins,
      poolWins: profile.poolWins || 0,
      snookerWins: profile.snookerWins || 0,
      ludoWins: profile.ludoWins || 0,
      matchesPlayed: profile.matchesPlayed,
      winStreak: profile.winStreak,
      blocked: idx >= 0 ? Boolean(list[idx].blocked) : false,
    };
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...entry };
    } else {
      list.unshift(entry);
    }
    localStorage.setItem('pool_users_catalog', JSON.stringify(list));
  } catch {}
}

export function transferCreditsToUser(params: {
  toEmail: string;
  amount: number;
  byEmail: string;
  note?: string;
}): { ok: boolean; log?: CreditTransferLog; error?: string } {
  const cleanedEmail = params.toEmail.trim().toLowerCase();
  const amount = Math.floor(params.amount);
  if (!cleanedEmail || !cleanedEmail.includes('@')) {
    return { ok: false, error: 'Enter a valid recipient email address.' };
  }
  if (!amount || amount <= 0) {
    return { ok: false, error: 'Transfer amount must be greater than 0 credits.' };
  }

  // Update recipient profile in localStorage if present, or initialize cleanly
  const targetKey = getProfileKey(cleanedEmail);
  try {
    const raw = localStorage.getItem(targetKey);
    const targetProfile: PlayerProfile = raw ? JSON.parse(raw) : createDefaultProfile(cleanedEmail);
    targetProfile.coins = Math.max(0, (targetProfile.coins || 0) + amount);
    localStorage.setItem(targetKey, JSON.stringify(targetProfile));
    syncProfileToUsersCatalog(targetProfile);
  } catch {}

  const log: CreditTransferLog = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    toEmail: cleanedEmail,
    amount,
    byEmail: params.byEmail,
    note: params.note?.trim() || 'Super-Admin Direct Credit Grant',
    timestamp: new Date().toISOString(),
  };

  return { ok: true, log };
}

export function loadAdminConfig(): AdminConfig {
  try {
    const raw = localStorage.getItem('pool_admin_config_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_ADMIN_CONFIG,
        ...parsed,
        enabledRoomIds: Array.isArray(parsed.enabledRoomIds)
          ? Array.from(new Set([...DEFAULT_ADMIN_CONFIG.enabledRoomIds, ...parsed.enabledRoomIds]))
          : DEFAULT_ADMIN_CONFIG.enabledRoomIds,
        paymentMethods: {
          ...DEFAULT_ADMIN_CONFIG.paymentMethods,
          ...(parsed.paymentMethods || {}),
        },
        transferLogs: Array.isArray(parsed.transferLogs) ? parsed.transferLogs : [],
        pendingCheckouts: Array.isArray(parsed.pendingCheckouts) ? parsed.pendingCheckouts : [],
      };
    }
  } catch {}
  return { ...DEFAULT_ADMIN_CONFIG };
}

export function saveAdminConfig(cfg: AdminConfig) {
  try {
    localStorage.setItem('pool_admin_config_v2', JSON.stringify(cfg));
  } catch {}
}

export function appendCheckoutPlaceholder(
  cfg: AdminConfig,
  req: Omit<CheckoutPlaceholderRequest, 'id' | 'status' | 'timestamp'>
): AdminConfig {
  const entry: CheckoutPlaceholderRequest = {
    ...req,
    id: `chk_${Date.now()}`,
    status: 'pending_verification',
    timestamp: new Date().toISOString(),
  };
  const next: AdminConfig = {
    ...cfg,
    pendingCheckouts: [entry, ...(cfg.pendingCheckouts || [])].slice(0, 50),
  };
  saveAdminConfig(next);
  return next;
}

export function applyMatchOutcomeToProfile(
  profile: PlayerProfile,
  outcome: {
    won: boolean;
    isPractice: boolean;
    ballsPotted: number;
    solidsPotted: number;
    stripesPotted: number;
    combos: number;
    bankShots: number;
    coinsAwarded: number;
    xpEarned: number;
    category?: GameCategory;
    roomName?: string;
    tier?: RoomTier;
    entryPaid?: number;
    scoreSummary?: string;
  }
): PlayerProfile {
  const nextXp = profile.xp + outcome.xpEarned;
  const nextStreak = outcome.isPractice ? profile.winStreak : outcome.won ? profile.winStreak + 1 : 0;
  const nextBestStreak = Math.max(profile.bestStreak, nextStreak);
  const category = outcome.category || 'pool_8ball';

  const updatedChallenges = profile.challenges.map((ch) => {
    let delta = 0;
    if (ch.metric === 'wins' && outcome.won && !outcome.isPractice) delta = 1;
    if (ch.metric === 'stripes') delta = outcome.stripesPotted;
    if (ch.metric === 'solids') delta = outcome.solidsPotted;
    if (ch.metric === 'combos') delta = outcome.combos;
    if (ch.metric === 'banks') delta = outcome.bankShots;
    if (ch.metric === 'balls') delta = outcome.ballsPotted;
    if (delta <= 0) return ch;
    return {
      ...ch,
      progress: Math.min(ch.target, ch.progress + delta),
    };
  });

  const historyEntry: MatchHistoryEntry = {
    id: `m_${Date.now()}`,
    category,
    roomName: outcome.roomName || (category === 'ludo' ? 'Luxury Ludo' : category === 'snooker' ? 'Full Snooker' : '8-Ball Pool'),
    tier: outcome.tier || (outcome.isPractice ? 'free' : 'standard'),
    result: outcome.isPractice ? 'practice' : outcome.won ? 'won' : 'lost',
    creditsDelta: outcome.coinsAwarded - (outcome.entryPaid || 0),
    scoreSummary: outcome.scoreSummary || (outcome.won ? 'Match Victory' : 'Match Completed'),
    timestamp: new Date().toISOString(),
  };

  const nextProfile: PlayerProfile = {
    ...profile,
    coins: Math.max(0, profile.coins + outcome.coinsAwarded),
    xp: nextXp,
    level: computeLevelFromTotalXp(nextXp).level,
    wins: profile.wins + (outcome.won && !outcome.isPractice ? 1 : 0),
    losses: profile.losses + (!outcome.won && !outcome.isPractice ? 1 : 0),
    poolWins: (profile.poolWins || 0) + (category === 'pool_8ball' && outcome.won && !outcome.isPractice ? 1 : 0),
    snookerWins: (profile.snookerWins || 0) + (category === 'snooker' && outcome.won && !outcome.isPractice ? 1 : 0),
    ludoWins: (profile.ludoWins || 0) + (category === 'ludo' && outcome.won && !outcome.isPractice ? 1 : 0),
    matchesPlayed: profile.matchesPlayed + (outcome.isPractice ? 0 : 1),
    winStreak: nextStreak,
    bestStreak: nextBestStreak,
    ballsPotted: profile.ballsPotted + outcome.ballsPotted,
    solidsPotted: profile.solidsPotted + outcome.solidsPotted,
    stripesPotted: profile.stripesPotted + outcome.stripesPotted,
    combosCompleted: profile.combosCompleted + outcome.combos,
    bankShotsCompleted: profile.bankShotsCompleted + outcome.bankShots,
    challenges: updatedChallenges,
    matchHistory: [historyEntry, ...(profile.matchHistory || [])].slice(0, 20),
  };

  return saveProfile(nextProfile);
}

export const TABLE_CATALOG: { id: FeltColor; name: string; price: number; desc: string; swatch: string; flag?: string }[] = [
  { id: 'emerald', name: 'Classic Tournament Green', price: 0, desc: 'Official Crucible-grade emerald baize.', swatch: '#065F46' },
  { id: 'midnight', name: 'Midnight Slate', price: 0, desc: 'Deep cool slate velvet with high ball visibility.', swatch: '#1E293B' },
  { id: 'crimson', name: 'Royal Crimson', price: 0, desc: 'Signature burgundy tournament championship cloth.', swatch: '#9E1B24' },
  { id: 'sapphire', name: 'Sapphire Pro', price: 0, desc: 'Precision cobalt tournament cloth.', swatch: '#1D4ED8' },
  { id: 'gold', name: 'Desert Gold', price: 0, desc: 'Warm sand-amber desert championship felt.', swatch: '#B45309' },
  { id: 'pk', name: 'Pakistan Heritage Edition', price: 0, desc: 'Country-themed emerald cloth with crest inlay.', swatch: '#065F46', flag: '🇵🇰' },
  { id: 'uk', name: 'United Kingdom Masters', price: 0, desc: 'Country-themed royal burgundy club cloth.', swatch: '#7F1D1D', flag: '🇬🇧' },
  { id: 'uae', name: 'UAE Gold Championship', price: 0, desc: 'Country-themed obsidian & brass arena felt.', swatch: '#18181B', flag: '🇦🇪' },
  { id: 'jp', name: 'Japan Tokyo Midnight', price: 0, desc: 'Country-themed indigo tournament surface.', swatch: '#0F294D', flag: '🇯🇵' },
  { id: 'obsidian', name: 'Royal Obsidian Cloth', price: 0, desc: 'Charcoal arena slate for crisp contrast.', swatch: '#18181B' },
  { id: 'slate', name: 'Westminster Slate Grey', price: 0, desc: 'Balanced cool steel tournament cloth.', swatch: '#334155' },
];

export const CUE_CATALOG: { id: CueStyle; name: string; price: number; desc: string; swatch: string }[] = [
  { id: 'carbon', name: 'Carbon Pro', price: 0, desc: 'Low-deflection graphite shaft with precision balance.', swatch: '#334155' },
  { id: 'rosewood', name: 'Rosewood Classic', price: 0, desc: 'Hand-rubbed traditional rosewood splice & maple taper.', swatch: '#7C2D12' },
  { id: 'cyber', name: 'Neon Cyber', price: 0, desc: 'Sleek matte composite with cyan collar ring.', swatch: '#0284C7' },
  { id: 'ivory_gold', name: 'Ivory Gold', price: 0, desc: 'Cream pearl butt with brushed brass championship bands.', swatch: '#D97706' },
  { id: 'dragon', name: 'Dragon Inlay', price: 0, desc: 'Ceremonial crimson-ebony cue with gilded inlay rings.', swatch: '#9E1B24' },
  { id: 'mahogany', name: 'Club Mahogany', price: 0, desc: 'Classic balanced house mahogany & birch cue.', swatch: '#92400E' },
  { id: 'ebony', name: 'Obsidian Gold-Inlaid', price: 0, desc: 'Executive dark ebony cue with brass ferrule.', swatch: '#18181B' },
  { id: 'crimson_royal', name: 'Crimson Royal Wrap', price: 0, desc: 'Velvet burgundy wrap with polished collar.', swatch: '#7F1D1D' },
];

export const BALL_SET_CATALOG: { id: BallSetStyle; name: string; price: number; desc: string }[] = [
  { id: 'classic', name: 'Tournament Phenolic', price: 0, desc: 'Official saturated solids and crisp stripes.' },
  { id: 'vibrant', name: 'Arcade High-Contrast', price: 0, desc: 'Ultra-bright high-visibility balls for fast play.' },
  { id: 'ivory', name: 'Heritage Cream Ivory', price: 0, desc: 'Warm antique ivory cue ball and classic numerals.' },
];

export const LUDO_BOARD_CATALOG: {
  id: LudoBoardTheme;
  name: string;
  price: number;
  desc: string;
  swatches: [string, string, string, string];
}[] = [
  {
    id: 'modern_pastel',
    name: 'Modern Pastel & Matte Black',
    price: 0,
    desc: 'Elevated matte-black frame with mint, cream, coral & powder-blue quadrants.',
    swatches: ['#A7F3D0', '#FDE68A', '#FECDD3', '#BFDBFE'],
  },
  {
    id: 'royal_walnut',
    name: 'Royal Walnut & Ivory',
    price: 25,
    desc: 'Heirloom burl wood board with jewel-toned porcelain lanes.',
    swatches: ['#15803D', '#CA8A04', '#B91C1C', '#1D4ED8'],
  },
  {
    id: 'midnight_velvet',
    name: 'Midnight Velvet & Gold',
    price: 40,
    desc: 'Noir gold-leaf tournament board with luminous jewel quadrants.',
    swatches: ['#059669', '#D97706', '#E11D48', '#2563EB'],
  },
];

export const DICE_SKIN_CATALOG: {
  id: DiceSkin;
  name: string;
  price: number;
  desc: string;
  accent: string;
}[] = [
  {
    id: 'royal_obsidian_gold',
    name: 'Royal Obsidian & Gold',
    price: 0,
    desc: 'Matte obsidian cube with filigree border and recessed gold pips.',
    accent: '#D97706',
  },
  {
    id: 'tri_color_lacquer',
    name: 'Tri-Color Royal Lacquer',
    price: 20,
    desc: 'Emerald, sapphire & crimson lacquer faces with brushed metallic pips.',
    accent: '#2563EB',
  },
  {
    id: 'pastel_classic',
    name: 'Pastel Classic',
    price: 0,
    desc: 'Porcelain cream cube with crisp charcoal pips and satin bevels.',
    accent: '#F43F5E',
  },
];

export const LUDO_PIECE_CATALOG: {
  id: LudoPieceTheme;
  name: string;
  desc: string;
}[] = [
  {
    id: 'knight',
    name: 'Chess Knight Bust',
    desc: 'Armored 2.5D stallion silhouette with crest rim & sculpted base.',
  },
  {
    id: 'suv',
    name: 'Compact Tactical SUV',
    desc: 'Angled 2.5D armored SUV with lit windshield glare & bold tires.',
  },
  {
    id: 'bike',
    name: 'Sport Superbike',
    desc: 'Sleek 2.5D racing fairing silhouette with alloy wheel rims.',
  },
];

export const CREDIT_PACKS: {
  id: string;
  title: string;
  credits: number;
  pkrPrice: number;
  tag: string;
  desc: string;
}[] = [
  {
    id: 'pack_starter',
    title: 'Starter Tournament Pack',
    credits: 50,
    pkrPrice: 500,
    tag: 'Popular',
    desc: 'Ideal for Standard 10–30 Credit rooms & Ludo skins.',
  },
  {
    id: 'pack_challenger',
    title: 'Challenger Pass Bundle',
    credits: 150,
    pkrPrice: 1350,
    tag: '10% Bonus',
    desc: 'Great for multiple Tournament Pass entries across Pool, Snooker & Ludo.',
  },
  {
    id: 'pack_master',
    title: 'Grandmaster Season Pack',
    credits: 400,
    pkrPrice: 3200,
    tag: 'Best Value',
    desc: 'Full seasonal entry bank + unlocks every board & dice theme.',
  },
];
