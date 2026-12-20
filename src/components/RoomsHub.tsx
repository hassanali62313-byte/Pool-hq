import React, { useMemo, useState } from 'react';
import {
  AIDifficulty,
  AdminConfig,
  GameCategory,
  GameMode,
  LobbyRoom,
  LudoMode,
  PlayerProfile,
  RoomTier,
  TableConfig,
} from '../types';
import {
  CUE_CATALOG,
  DICE_SKIN_CATALOG,
  LUDO_BOARD_CATALOG,
  TABLE_CATALOG,
  computeLevelFromTotalXp,
  getRankTitle,
} from '../utils/progression';
import { soundSystem } from '../utils/audio';
import {
  Play,
  Lock,
  Trophy,
  Wallet,
  Award,
  Gift,
  Flame,
  Target,
  AlertCircle,
  Zap,
  Compass,
  ShoppingBag,
  Users,
  UserCheck,
  BookOpen,
  Crown,
  Palette,
  Dices,
  History,
  Infinity as InfinityIcon,
  CalendarDays,
} from 'lucide-react';

interface RoomsHubProps {
  profile: PlayerProfile;
  adminConfig: AdminConfig;
  tableConfig: TableConfig;
  isSuperAdmin: boolean;
  activeCategory: GameCategory;
  onCategoryChange: (cat: GameCategory) => void;
  onBackToTitle?: () => void;
  onQuickMatch: () => void;
  onPracticeTable: () => void;
  onLocal2P: () => void;
  onStartSnooker: (opts: { mode: GameMode; aiDifficulty: AIDifficulty; room?: LobbyRoom }) => void;
  onStartLudo: (room: LobbyRoom) => void;
  onOpenSnookerRules: () => void;
  onUpdateCoins: (delta: number) => void;
  onStartRoom: (room: LobbyRoom) => void;
  onOpenLocker: (tab?: 'tables' | 'cues' | 'ludo') => void;
  onOpenDailyReward: () => void;
  onOpenChallenges: () => void;
  onOpenShop: () => void;
  onOpenTournaments: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuthModal: () => void;
}

export const RoomsHub: React.FC<RoomsHubProps> = ({
  profile,
  adminConfig,
  tableConfig,
  isSuperAdmin,
  activeCategory,
  onCategoryChange,
  onBackToTitle,
  onQuickMatch,
  onPracticeTable,
  onLocal2P,
  onStartSnooker,
  onStartLudo,
  onOpenSnookerRules,
  onUpdateCoins,
  onStartRoom,
  onOpenLocker,
  onOpenDailyReward,
  onOpenChallenges,
  onOpenShop,
  onOpenTournaments,
  onOpenLeaderboard,
  onOpenAuthModal,
}) => {
  const [coinWarning, setCoinWarning] = useState<string | null>(null);
  const [snookerDifficulty, setSnookerDifficulty] = useState<AIDifficulty>('pro');
  const [ludoMode, setLudoMode] = useState<LudoMode>('classic');

  const minTier2 = Math.max(1, adminConfig.tier2MinEntry || 10);
  const maxTier2 = Math.max(minTier2, adminConfig.tier2MaxEntry || 30);
  const midTier2 = Math.round((minTier2 + maxTier2) / 2);
  const tier2Presets = useMemo(
    () => Array.from(new Set([minTier2, midTier2, maxTier2])).sort((a, b) => a - b),
    [minTier2, midTier2, maxTier2]
  );
  const [standardStake, setStandardStake] = useState<number>(minTier2);
  const clampedStandardStake = Math.max(minTier2, Math.min(maxTier2, standardStake));

  const showUnlimited = isSuperAdmin && adminConfig.unlimitedAdminCredits;
  const levelInfo = computeLevelFromTotalXp(profile.xp);
  const rankTitle = getRankTitle(levelInfo.level);
  const xpPct = Math.min(100, Math.round((levelInfo.currentXp / levelInfo.nextLevelXp) * 100));
  const claimableChallenges = profile.challenges.filter((c) => c.progress >= c.target && !c.claimed).length;

  // Build 3-Tier Room List for the selected discipline
  const tierRooms: LobbyRoom[] = useMemo(() => {
    if (activeCategory === 'pool_8ball') {
      return [
        {
          id: 'pool_free',
          name: 'Free Practice & Friendly Table',
          tier: 'free',
          stakesLabel: 'Tier 1 · Free Room',
          country: 'Pakistan',
          flag: '🇵🇰',
          arenaId: 'pk',
          themeLabel: 'Zero Entry Fee · Skill Practice',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: 0,
          prize: 10,
          aiDifficulty: 'casual',
          mode: 'AI',
          gameCategory: 'pool_8ball',
        },
        {
          id: 'pool_standard',
          name: 'Standard Credit Club',
          tier: 'standard',
          stakesLabel: `Tier 2 · ${minTier2}–${maxTier2} Credits`,
          country: 'United Kingdom',
          flag: '🇬🇧',
          arenaId: 'uk',
          themeLabel: 'Matched Skill Bracket',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: clampedStandardStake,
          prize: clampedStandardStake * 2,
          aiDifficulty: 'pro',
          mode: 'AI',
          gameCategory: 'pool_8ball',
        },
        {
          id: 'pool_tournament',
          name: 'Grand Championship Arena',
          tier: 'tournament',
          stakesLabel: 'Tier 3 · Tournament Pass',
          country: 'UAE',
          flag: '🇦🇪',
          arenaId: 'uae',
          themeLabel: 'Trophy Series & High XP',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: 50,
          prize: 110,
          aiDifficulty: 'master',
          mode: 'AI',
          gameCategory: 'pool_8ball',
        },
      ];
    }

    if (activeCategory === 'snooker') {
      return [
        {
          id: 'snooker_free',
          name: 'Crucible Free Frame',
          tier: 'free',
          stakesLabel: 'Tier 1 · Free Room',
          country: 'United Kingdom',
          flag: '🇬🇧',
          arenaId: 'uk',
          themeLabel: '15 Reds + 6 Colors · Casual',
          felt: 'emerald',
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: 0,
          prize: 15,
          aiDifficulty: snookerDifficulty,
          mode: 'AI',
          gameCategory: 'snooker',
        },
        {
          id: 'snooker_standard',
          name: 'Tour Standard Frame',
          tier: 'standard',
          stakesLabel: `Tier 2 · ${minTier2}–${maxTier2} Credits`,
          country: 'Pakistan',
          flag: '🇵🇰',
          arenaId: 'pk',
          themeLabel: 'WPBSA Official Frame',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: clampedStandardStake,
          prize: clampedStandardStake * 2,
          aiDifficulty: snookerDifficulty,
          mode: 'AI',
          gameCategory: 'snooker',
        },
        {
          id: 'snooker_tournament',
          name: 'Masters Trophy Frame',
          tier: 'tournament',
          stakesLabel: 'Tier 3 · Tournament Pass',
          country: 'Japan',
          flag: '🇯🇵',
          arenaId: 'jp',
          themeLabel: 'Century Break Qualifier',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: 50,
          prize: 120,
          aiDifficulty: 'master',
          mode: 'AI',
          gameCategory: 'snooker',
        },
      ];
    }

    return [
      {
        id: 'ludo_free',
        name: 'Pastel Lounge Free Room',
        tier: 'free',
        stakesLabel: 'Tier 1 · Free Room',
        country: 'Pakistan',
        flag: '🇵🇰',
        arenaId: 'pk',
        themeLabel: `${ludoMode === 'turbo' ? 'Turbo' : 'Classic'} · Casual 4P Board`,
        felt: tableConfig.felt,
        trim: tableConfig.trim,
        cue: tableConfig.cue,
        fee: 0,
        prize: 10,
        aiDifficulty: 'casual',
        mode: 'AI',
        gameCategory: 'ludo',
        ludoMode,
      },
      {
        id: 'ludo_standard',
        name: 'Royal Board Credit Room',
        tier: 'standard',
        stakesLabel: `Tier 2 · ${minTier2}–${maxTier2} Credits`,
        country: 'UAE',
        flag: '🇦🇪',
        arenaId: 'uae',
        themeLabel: `${ludoMode === 'turbo' ? 'Turbo' : 'Classic'} · Ranked 4P Match`,
        felt: tableConfig.felt,
        trim: tableConfig.trim,
        cue: tableConfig.cue,
        fee: clampedStandardStake,
        prize: clampedStandardStake * 2,
        aiDifficulty: 'pro',
        mode: 'AI',
        gameCategory: 'ludo',
        ludoMode,
      },
      {
        id: 'ludo_tournament',
        name: 'Obsidian Crown Tournament',
        tier: 'tournament',
        stakesLabel: 'Tier 3 · Tournament Pass',
        country: 'United Kingdom',
        flag: '🇬🇧',
        arenaId: 'uk',
        themeLabel: 'Grand Trophy Ludo Cup',
        felt: tableConfig.felt,
        trim: tableConfig.trim,
        cue: tableConfig.cue,
        fee: 50,
        prize: 125,
        aiDifficulty: 'master',
        mode: 'AI',
        gameCategory: 'ludo',
        ludoMode,
      },
    ];
  }, [activeCategory, clampedStandardStake, ludoMode, maxTier2, minTier2, snookerDifficulty, tableConfig]);

  const handleRoomClick = (room: LobbyRoom) => {
    if (!adminConfig.enabledRoomIds.includes(room.id)) return;
    if (!showUnlimited && profile.coins < room.fee) {
      setCoinWarning(
        `Not enough credits for ${room.name} (${room.fee} Credits needed). Claim Daily Spin or visit the Credit Shop.`
      );
      return;
    }
    soundSystem.playUITap();
    setCoinWarning(null);
    if (room.gameCategory === 'snooker') {
      onStartSnooker({ mode: 'AI', aiDifficulty: room.aiDifficulty, room });
    } else if (room.gameCategory === 'ludo') {
      onStartLudo(room);
    } else {
      onStartRoom(room);
    }
  };

  const equippedFeltName = TABLE_CATALOG.find((t) => t.id === tableConfig.felt)?.name || 'Emerald';
  const equippedCueName = CUE_CATALOG.find((c) => c.id === tableConfig.cue)?.name || 'Carbon Pro';
  const equippedLudoName = LUDO_BOARD_CATALOG.find((b) => b.id === (tableConfig.ludoBoard || 'modern_pastel'))?.name || 'Modern Pastel';
  const equippedDiceName = DICE_SKIN_CATALOG.find((d) => d.id === (tableConfig.diceSkin || 'royal_obsidian_gold'))?.name || 'Obsidian Gold';

  return (
    <div className="relative min-h-[calc(100vh-73px)] p-3 sm:p-6 md:p-8 bg-[#FDF8F2] dark:bg-[#0D0B0A] text-[#1F1A17] dark:text-[#F5EFE6] select-none space-y-5 max-w-6xl mx-auto transition-colors duration-200">
      {/* Player Header & Instant Action Strip */}
      <div className="p-4 sm:p-6 rounded-3xl border border-red-200/90 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-lg flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-500 dark:text-[#B8A89A]">
            {onBackToTitle && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundSystem.playUITap();
                    onBackToTitle();
                  }}
                  className="font-bold text-[#1F1A17] dark:text-[#F5EFE6] hover:text-[#9E1B24] dark:hover:text-[#F0525B] underline-offset-2 hover:underline"
                >
                  &larr; Hub Home
                </button>
                <span>·</span>
              </>
            )}
            <span className="font-bold text-[#9E1B24] dark:text-[#F0525B]">Level {levelInfo.level} · {rankTitle}</span>
            <span>·</span>
            <span className="tabular-nums">{profile.wins} Wins</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {profile.winStreak} Streak
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6] tracking-tight">
            {profile.displayName} — Tournament Lobby
          </h1>

          <div className="max-w-md space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-neutral-500 dark:text-[#B8A89A] tabular-nums">
              <span>XP Progress</span>
              <span>{levelInfo.currentXp} / {levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#FDF8F2] dark:bg-[#0D0B0A] border border-red-100 dark:border-[#3A2D28] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#9E1B24] to-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Instant Launch Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 pb-1">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              if (activeCategory === 'snooker') {
                onStartSnooker({ mode: 'AI', aiDifficulty: snookerDifficulty });
              } else if (activeCategory === 'ludo') {
                onStartLudo(tierRooms[0]);
              } else {
                onQuickMatch();
              }
            }}
            className="flex-1 sm:flex-none btn-emboss-crimson px-5 py-3 text-xs font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Zap className="w-4 h-4 text-amber-300" />
            <span>
              {activeCategory === 'snooker' ? 'Play Snooker' : activeCategory === 'ludo' ? 'Quick Ludo' : 'Quick Pool'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              if (activeCategory === 'snooker') {
                onStartSnooker({ mode: 'PRACTICE', aiDifficulty: snookerDifficulty });
              } else if (activeCategory === 'ludo') {
                onStartLudo({ ...tierRooms[0], mode: 'PRACTICE', name: 'Solo Ludo Warmup' });
              } else {
                onPracticeTable();
              }
            }}
            className="flex-1 sm:flex-none btn-emboss-surface px-4 py-3 text-xs font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Practice</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              if (activeCategory === 'snooker') {
                onStartSnooker({ mode: 'LOCAL_2P', aiDifficulty: snookerDifficulty });
              } else if (activeCategory === 'ludo') {
                onStartLudo({ ...tierRooms[0], mode: 'LOCAL_2P', name: '2P Pass & Play Ludo' });
              } else {
                onLocal2P();
              }
            }}
            className="btn-emboss-surface px-3.5 py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>2P Local</span>
          </button>
        </div>
      </div>

      {/* Credits Wallet & Hub Action Strip */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 p-4 rounded-3xl border border-red-200/80 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-md">
        <div className="flex items-center justify-between w-full lg:w-auto gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#9E1B24]/10 dark:bg-[#9E1B24]/25 border border-red-200 dark:border-[#5E2327] flex items-center justify-center text-[#9E1B24] dark:text-[#F0525B] shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase text-neutral-500 dark:text-[#B8A89A] tracking-wide">
                Credits Wallet
              </div>
              <div className="text-xl font-serif font-bold text-[#9E1B24] dark:text-[#F3D078] tabular-nums flex items-center gap-1.5">
                {showUnlimited ? (
                  <>
                    <InfinityIcon className="w-5 h-5 text-amber-500" />
                    <span>Unlimited</span>
                  </>
                ) : (
                  <>
                    <span>{profile.coins.toLocaleString()}</span>
                    <span className="text-xs font-sans text-neutral-600 dark:text-[#C4B5A7] font-semibold">Credits</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenShop();
            }}
            className="btn-emboss-gold btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Credit Shop</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2 w-full lg:w-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenDailyReward();
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Gift className="w-3.5 h-3.5 text-amber-500" />
            <span>Daily Spin</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenChallenges();
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Target className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Challenges{claimableChallenges > 0 ? ` (${claimableChallenges})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenLocker(activeCategory === 'ludo' ? 'ludo' : 'tables');
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Locker</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenTournaments();
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <CalendarDays className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Events</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenLeaderboard();
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Award className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
            <span>Rankings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenAuthModal();
            }}
            className="btn-emboss-surface btn-emboss-sm px-3 py-2 text-[#9E1B24] dark:text-[#F3D078] text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{profile.email ? 'Account' : 'Sign In'}</span>
          </button>
        </div>
      </div>

      {/* 3-Game Discipline Switcher */}
      <div className="p-2 rounded-2xl border border-red-200/80 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-sm grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            soundSystem.playUITap();
            setCoinWarning(null);
            onCategoryChange('pool_8ball');
          }}
          className={`py-3 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 ${
            activeCategory === 'pool_8ball' ? 'btn-emboss-crimson' : 'btn-emboss-surface'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-neutral-900 text-white text-[10px] font-black flex items-center justify-center border border-white/30 shrink-0">
            8
          </span>
          <span className="truncate">8-Ball Pool</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundSystem.playUITap();
            setCoinWarning(null);
            onCategoryChange('snooker');
          }}
          className={`py-3 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 ${
            activeCategory === 'snooker' ? 'btn-emboss-crimson' : 'btn-emboss-surface'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white text-[10px] font-black flex items-center justify-center border border-amber-300/60 shrink-0">
            15
          </span>
          <span className="truncate">Full Snooker</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundSystem.playUITap();
            setCoinWarning(null);
            onCategoryChange('ludo');
          }}
          className={`py-3 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 ${
            activeCategory === 'ludo' ? 'btn-emboss-crimson' : 'btn-emboss-surface'
          }`}
        >
          <Dices className="w-4 h-4 shrink-0 text-amber-400" />
          <span className="truncate">Luxury Ludo</span>
        </button>
      </div>

      {/* Insufficient Credits Warning */}
      {coinWarning && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-200 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B] shrink-0" />
            <span>{coinWarning}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenShop()}
              className="btn-emboss-gold btn-emboss-sm px-3 py-1 rounded-lg text-xs font-bold"
            >
              Open Credit Shop
            </button>
            <button
              type="button"
              onClick={() => setCoinWarning(null)}
              className="btn-emboss-surface btn-emboss-sm px-2 py-1 rounded-lg text-xs font-bold"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Discipline Specific Sub-Options + Equipped Locker Preview */}
      <div className="p-3.5 sm:p-4 rounded-2xl border border-red-200/80 dark:border-[#3A2D28] bg-white dark:bg-[#191412] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-mono uppercase text-[10px] font-bold text-neutral-500 dark:text-[#B8A89A]">
            Equipped Locker:
          </span>
          {activeCategory === 'ludo' ? (
            <>
              <span className="font-semibold text-[#9E1B24] dark:text-[#F0525B]">{equippedLudoName}</span>
              <span>·</span>
              <span className="font-semibold text-amber-700 dark:text-amber-300">{equippedDiceName}</span>
            </>
          ) : (
            <>
              <span className="font-semibold text-[#9E1B24] dark:text-[#F0525B]">{equippedFeltName}</span>
              <span>·</span>
              <span className="font-semibold text-amber-700 dark:text-amber-300">{equippedCueName}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeCategory === 'snooker' && (
            <>
              <div className="flex items-center gap-1">
                {(['casual', 'pro', 'master'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      soundSystem.playUITap();
                      setSnookerDifficulty(diff);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase ${
                      snookerDifficulty === diff ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                    }`}
                  >
                    {diff} AI
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  onOpenSnookerRules();
                }}
                className="btn-emboss-surface btn-emboss-sm px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
                <span>WPBSA Rules</span>
              </button>
            </>
          )}

          {activeCategory === 'ludo' && (
            <div className="flex items-center gap-1">
              {(['classic', 'turbo'] as const).map((lm) => (
                <button
                  key={lm}
                  type="button"
                  onClick={() => {
                    soundSystem.playUITap();
                    setLudoMode(lm);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase ${
                    ludoMode === lm ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                  }`}
                >
                  {lm} Mode
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onOpenLocker(activeCategory === 'ludo' ? 'ludo' : 'tables');
            }}
            className="btn-emboss-crimson btn-emboss-sm px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>
        </div>
      </div>

      {/* 3-Tier Room Lobbies Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 className="text-lg sm:text-xl font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6]">
            {activeCategory === 'pool_8ball'
              ? '8-Ball Pool Room Tiers'
              : activeCategory === 'snooker'
              ? 'Full Snooker Room Tiers'
              : 'Luxury Ludo Room Tiers'}
          </h3>
          <span className="text-xs font-mono text-neutral-500 dark:text-[#B8A89A]">
            Tier 1 Free · Tier 2 ({minTier2}–{maxTier2} Credits) · Tier 3 Tournament Pass
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tierRooms.map((room) => {
            const isEnabledByAdmin = adminConfig.enabledRoomIds.includes(room.id);
            const hasEnoughCoins = showUnlimited || profile.coins >= room.fee;
            const tier: RoomTier = room.tier || 'free';
            const effectivePrize = room.fee === 0 ? room.prize : room.prize + (adminConfig.winBonusCoins || 0);

            return (
              <div
                key={room.id}
                className={`relative p-5 rounded-3xl border bg-white dark:bg-[#191412] shadow-md flex flex-col justify-between gap-4 overflow-hidden transition-all ${
                  tier === 'tournament'
                    ? 'border-amber-400/70 dark:border-amber-600/60'
                    : tier === 'standard'
                    ? 'border-red-300 dark:border-[#5E2327]'
                    : 'border-emerald-300 dark:border-emerald-800/60'
                } ${!isEnabledByAdmin ? 'opacity-60' : 'hover:shadow-xl'}`}
              >
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 ${
                    tier === 'tournament'
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500'
                      : tier === 'standard'
                      ? 'bg-[#9E1B24]'
                      : 'bg-emerald-600'
                  }`}
                />

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold uppercase tracking-wide">
                    <span
                      className={
                        tier === 'tournament'
                          ? 'text-amber-700 dark:text-amber-400'
                          : tier === 'standard'
                          ? 'text-[#9E1B24] dark:text-[#F0525B]'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }
                    >
                      {room.stakesLabel}
                    </span>
                    <span className="text-neutral-500 dark:text-[#B8A89A]">{room.aiDifficulty} AI</span>
                  </div>

                  <h4 className="text-lg font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6] flex items-center gap-1.5">
                    {tier === 'tournament' && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
                    <span>{room.name}</span>
                  </h4>

                  <p className="text-xs text-neutral-600 dark:text-[#C4B5A7]">
                    {room.flag} {room.themeLabel}
                  </p>

                  {/* Tier 2 Entry Preset Selector */}
                  {tier === 'standard' && (
                    <div className="pt-1 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-[#B8A89A]">
                        Select Entry Credits ({minTier2}–{maxTier2}):
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {tier2Presets.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              soundSystem.playUITap();
                              setStandardStake(amt);
                            }}
                            className={`py-1 rounded-lg text-[11px] font-mono font-bold ${
                              clampedStandardStake === amt
                                ? 'btn-emboss-crimson btn-emboss-sm'
                                : 'btn-emboss-surface btn-emboss-sm'
                            }`}
                          >
                            {amt} Cr
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 py-2.5 px-3 rounded-2xl bg-[#FDF8F2] dark:bg-[#0F0C0B] border border-red-100 dark:border-[#3A2D28] text-xs font-mono tabular-nums">
                  <div>
                    <div className="text-neutral-500 dark:text-[#B8A89A] uppercase text-[9px]">Entry</div>
                    <div className="font-bold text-[#9E1B24] dark:text-[#F0525B]">
                      {room.fee === 0 ? 'FREE' : `${room.fee} Credits`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-neutral-500 dark:text-[#B8A89A] uppercase text-[9px]">Trophy Reward</div>
                    <div className="font-bold text-amber-700 dark:text-amber-400">
                      +{effectivePrize} Credits
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isEnabledByAdmin || !hasEnoughCoins}
                  onClick={() => handleRoomClick(room)}
                  className={`w-full py-2.5 px-4 text-xs font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 ${
                    !isEnabledByAdmin || !hasEnoughCoins
                      ? 'btn-emboss-disabled'
                      : tier === 'tournament'
                      ? 'btn-emboss-gold'
                      : 'btn-emboss-crimson'
                  }`}
                >
                  {!isEnabledByAdmin ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Disabled by Admin</span>
                    </>
                  ) : hasEnoughCoins ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Enter Match</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Need {room.fee} Credits</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Match History Panel */}
      {(profile.matchHistory || []).length > 0 && (
        <div className="p-4 sm:p-5 rounded-3xl border border-red-200/80 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-serif font-bold text-[#9E1B24] dark:text-[#F0525B] flex items-center gap-1.5">
              <History className="w-4 h-4" />
              Recent Match History
            </h4>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-[#B8A89A]">
              Last {Math.min(5, (profile.matchHistory || []).length)} matches
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(profile.matchHistory || []).slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-2xl border border-red-100 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#0F0C0B] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold truncate">{item.roomName}</p>
                  <p className="text-[10px] text-neutral-500 dark:text-[#B8A89A] truncate">{item.scoreSummary}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase shrink-0 ${
                    item.result === 'won'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : item.result === 'practice'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-red-500/15 text-[#9E1B24] dark:text-[#F0525B]'
                  }`}
                >
                  {item.result} {item.creditsDelta !== 0 ? `(${item.creditsDelta > 0 ? `+${item.creditsDelta}` : item.creditsDelta})` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
