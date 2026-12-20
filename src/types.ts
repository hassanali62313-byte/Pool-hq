export type GameCategory = 'pool_8ball' | 'snooker' | 'ludo';

export type RoomTier = 'free' | 'standard' | 'tournament';

export type GameMode = 'AI' | 'LOCAL_2P' | 'TRICKS' | 'PRACTICE';

export type GameState = 'TITLE' | 'LOBBY' | 'PLAYING' | 'ROUND_OVER';

export type AtmospherePreset = 'HEAVY_RAIN' | 'AMBER_LOUNGE' | 'OBSIDIAN_NIGHT' | 'SMOKY_CLUB';

export type FeltColor =
  | 'emerald'
  | 'midnight'
  | 'crimson'
  | 'sapphire'
  | 'gold'
  | 'pk'
  | 'uk'
  | 'uae'
  | 'jp'
  | 'obsidian'
  | 'slate';

export type MetalTrim = 'brass' | 'chrome' | 'rosegold' | 'bronze';

export type CueStyle =
  | 'carbon'
  | 'rosewood'
  | 'cyber'
  | 'ivory_gold'
  | 'dragon'
  | 'mahogany'
  | 'ebony'
  | 'crimson_royal';

export type BallSetStyle = 'classic' | 'vibrant' | 'ivory';

export type LudoBoardTheme =
  | 'modern_pastel'
  | 'royal_walnut'
  | 'midnight_velvet'
  | 'black_marble_gold'
  | 'royal_castle';
export type DiceSkin = 'royal_obsidian_gold' | 'tri_color_lacquer' | 'pastel_classic';
export type LudoPieceTheme = 'knight' | 'suv' | 'bike';
export type LudoMode = 'classic' | 'turbo';
export type LudoColor = 'red' | 'green' | 'yellow' | 'blue';

export type SnookerPhase = 'RED' | 'COLOR' | 'FINAL_COLORS' | 'RESPOTTED_BLACK';
export type SnookerBallKind = 'cue' | 'red' | 'yellow' | 'green' | 'brown' | 'blue' | 'pink' | 'black';

export interface TableConfig {
  felt: FeltColor;
  trim: MetalTrim;
  cue: CueStyle;
  atmosphere: AtmospherePreset;
  ballSet?: BallSetStyle;
  ludoBoard?: LudoBoardTheme;
  diceSkin?: DiceSkin;
  ludoPiece?: LudoPieceTheme;
}

export interface AudioSettings {
  muted: boolean;
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  uiVolume: number; // 0..1
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  number: number;
  type: 'solid' | 'stripe' | 'cue' | 'eight' | 'snooker_red' | 'snooker_color';
  snookerKind?: SnookerBallKind;
  snookerValue?: number;
  pocketed: boolean;
  spinX: number; // Side spin (-1..1)
  spinY: number; // Top/back spin (-1..1)
  rotX?: number; // 3D sphere rolling rotation
  rotY?: number;
  dropping?: boolean; // Smooth pocket falling animation
  dropProgress?: number;
  dropTargetX?: number;
  dropTargetY?: number;
  trail?: { x: number; y: number }[];
}

export interface Pocket {
  x: number;
  y: number;
  radius: number;
}

export interface Player {
  name: string;
  type: 'solid' | 'stripe' | 'unassigned';
  score: number;
}

export interface TrickShot {
  id: string;
  title: string;
  description: string;
  balls: { number: number; x: number; y: number }[];
  cueBall: { x: number; y: number };
}

export type AIDifficulty = 'casual' | 'pro' | 'master';

export interface LobbyRoom {
  id: string;
  name: string;
  tier?: RoomTier;
  stakesLabel: string;
  country: string;
  flag: string;
  arenaId: string;
  themeLabel: string;
  felt: FeltColor;
  trim: MetalTrim;
  cue: CueStyle;
  fee: number;
  prize: number;
  aiDifficulty: AIDifficulty;
  mode: GameMode;
  gameCategory?: GameCategory;
  ludoMode?: LudoMode;
}

export interface MatchSummaryData {
  title: string;
  subtitle: string;
  won: boolean;
  reason: string;
  score: number;
  ballsPotted: number;
  combos: number;
  bankShots: number;
  fouls: number;
  coinsAwarded: number;
  xpEarned: number;
  winStreak: number;
  roomId: string;
  isPractice: boolean;
  category?: GameCategory;
  tier?: RoomTier;
  mvpStats?: { label: string; value: string }[];
}

export interface MatchHistoryEntry {
  id: string;
  category: GameCategory;
  roomName: string;
  tier: RoomTier;
  result: 'won' | 'lost' | 'practice';
  creditsDelta: number;
  scoreSummary: string;
  timestamp: string;
}

export interface CreditTransferLog {
  id: string;
  toEmail: string;
  amount: number;
  byEmail: string;
  note: string;
  timestamp: string;
}

export interface CheckoutPlaceholderRequest {
  id: string;
  email: string;
  method: 'easypaisa' | 'jazzcash' | 'bank';
  packTitle: string;
  credits: number;
  pkrAmount: number;
  referenceId: string;
  status: 'pending_verification' | 'approved';
  timestamp: string;
}

export interface DailyChallenge {
  id: string;
  title: string;
  metric: 'wins' | 'stripes' | 'solids' | 'combos' | 'banks' | 'balls';
  target: number;
  progress: number;
  coinReward: number;
  xpReward: number;
  claimed: boolean;
}

export interface PlayerProfile {
  email: string | null;
  displayName: string;
  coins: number;
  xp: number;
  level: number;
  wins: number;
  losses: number;
  matchesPlayed: number;
  winStreak: number;
  bestStreak: number;
  ballsPotted: number;
  solidsPotted: number;
  stripesPotted: number;
  combosCompleted: number;
  bankShotsCompleted: number;
  poolWins?: number;
  snookerWins?: number;
  ludoWins?: number;
  welcomeBonusGranted?: boolean;
  equippedFelt?: FeltColor;
  equippedCue?: CueStyle;
  equippedBallSet?: BallSetStyle;
  equippedLudoBoard?: LudoBoardTheme;
  equippedDiceSkin?: DiceSkin;
  equippedLudoPiece?: LudoPieceTheme;
  unlockedTables: FeltColor[];
  unlockedCues: CueStyle[];
  unlockedBallSets: BallSetStyle[];
  unlockedLudoBoards?: LudoBoardTheme[];
  unlockedDiceSkins?: DiceSkin[];
  challenges: DailyChallenge[];
  matchHistory?: MatchHistoryEntry[];
}

export interface AdminConfig {
  winBonusCoins: number;
  xpMultiplier: number;
  dailySpinMax: number;
  referralBonus: number;
  streakBonusPerDay: number;
  enabledRoomIds: string[];
  defaultAimAssist: boolean;
  tier2MinEntry: number;
  tier2MaxEntry: number;
  exchangeRateLabel: string;
  creditsPerPkrRate: number;
  paymentMethods: {
    easypaisa: boolean;
    jazzcash: boolean;
    bank: boolean;
  };
  eventBannerText: string;
  unlimitedAdminCredits: boolean;
  featuredTables: FeltColor[];
  featuredCues: CueStyle[];
  featuredLudoBoards: LudoBoardTheme[];
  featuredDiceSkins: DiceSkin[];
  transferLogs: CreditTransferLog[];
  pendingCheckouts: CheckoutPlaceholderRequest[];
}
