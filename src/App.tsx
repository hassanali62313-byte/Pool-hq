import React, { useEffect, useState } from 'react';
import {
  AIDifficulty,
  AdminConfig,
  BallSetStyle,
  CheckoutPlaceholderRequest,
  CueStyle,
  DiceSkin,
  FeltColor,
  GameCategory,
  GameMode,
  GameState,
  LobbyRoom,
  LudoBoardTheme,
  MatchSummaryData,
  PlayerProfile,
  TableConfig,
  TrickShot,
} from './types';
import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { RoomsHub } from './components/RoomsHub';
import { CommunityFeed } from './components/CommunityFeed';
import { Pool2DEngine } from './components/Pool2DEngine';
import { LudoEngine } from './components/LudoEngine';
import { TableCustomizer } from './components/TableCustomizer';
import { GameOverModal } from './components/GameOverModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ShopModal } from './components/ShopModal';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';
import { DailyRewardModal } from './components/DailyRewardModal';
import { ChallengesModal } from './components/ChallengesModal';
import { SnookerModal } from './components/SnookerModal';
import { TournamentsModal } from './components/TournamentsModal';
import { AudioMixerPopover } from './components/AudioMixerPopover';
import { TitleScreen } from './components/TitleScreen';
import { soundSystem } from './utils/audio';
import {
  appendCheckoutPlaceholder,
  applyMatchOutcomeToProfile,
  loadAdminConfig,
  loadProfile,
  mergeGuestIntoEmailProfile,
  saveAdminConfig,
  saveProfile,
  SUPER_ADMIN_EMAIL,
} from './utils/progression';
import {
  fetchProfileFromSupabase,
  isSupabaseConfigured,
  logMatchToSupabase,
  signOutSupabase,
  submitCheckoutToSupabase,
  supabase,
  syncProfileToSupabase,
} from './utils/supabase';
import { Gift } from 'lucide-react';

const SNOOKER_PRIZE_BY_DIFFICULTY: Record<AIDifficulty, number> = {
  casual: 15,
  pro: 30,
  master: 60,
};

const DEFAULT_FALLBACK_ROOM: LobbyRoom = {
  id: 'pool_free',
  name: 'Free Practice & Friendly Table',
  tier: 'free',
  stakesLabel: 'Tier 1 · Free Room',
  country: 'Pakistan',
  flag: '🇵🇰',
  arenaId: 'pk',
  themeLabel: 'Zero Entry Fee · Skill Practice',
  felt: 'emerald',
  trim: 'brass',
  cue: 'carbon',
  fee: 0,
  prize: 10,
  aiDifficulty: 'casual',
  mode: 'AI',
  gameCategory: 'pool_8ball',
};

export default function App() {
  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('pool_logged_in_email');
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile(loggedInEmail));
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() => loadAdminConfig());

  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [activeTab, setActiveTab] = useState<'rooms' | 'feed'>('rooms');
  const [activeCategory, setActiveCategory] = useState<GameCategory>('pool_8ball');
  const [gameMode, setGameMode] = useState<GameMode>('AI');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundSystem.isEnabled());
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);
  const [customizerTab, setCustomizerTab] = useState<'tables' | 'cues' | 'ludo'>('tables');
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [isTournamentsOpen, setIsTournamentsOpen] = useState<boolean>(false);
  const [isAudioMixerOpen, setIsAudioMixerOpen] = useState<boolean>(false);
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState<boolean>(false);
  const [isDailyRewardOpen, setIsDailyRewardOpen] = useState<boolean>(false);
  const [isChallengesOpen, setIsChallengesOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSnookerModalOpen, setIsSnookerModalOpen] = useState<boolean>(false);
  const [welcomeToast, setWelcomeToast] = useState<string | null>(null);
  const [selectedTrick, setSelectedTrick] = useState<TrickShot | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('pool_ui_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('pool_ui_theme', theme);
    } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0D0B0A' : '#9E1B24');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    soundSystem.playUITap();
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Sync Supabase auth session (when VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY are configured)
  const [supabaseAuthenticated, setSupabaseAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let mounted = true;

    const hydrateFromSession = async (email: string) => {
      const { profile: localMerged } = mergeGuestIntoEmailProfile(email);
      const remote = await fetchProfileFromSupabase();
      if (!mounted) return;
      const merged = remote ? saveProfile({ ...localMerged, ...remote, email }) : localMerged;
      setLoggedInEmail(email);
      try {
        localStorage.setItem('pool_logged_in_email', email);
      } catch {}
      setProfile(merged);
      setTableConfig((prev) => ({
        ...prev,
        felt: merged.equippedFelt || prev.felt,
        cue: merged.equippedCue || prev.cue,
        ballSet: merged.equippedBallSet || prev.ballSet,
        ludoBoard: merged.equippedLudoBoard || prev.ludoBoard,
        diceSkin: merged.equippedDiceSkin || prev.diceSkin,
        ludoPiece: merged.equippedLudoPiece || prev.ludoPiece,
      }));
      setSupabaseAuthenticated(true);
      if (!remote) {
        void syncProfileToSupabase(merged);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user?.email;
      if (email) {
        void hydrateFromSession(email);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email;
      if (email) {
        void hydrateFromSession(email);
      } else if (mounted) {
        setSupabaseAuthenticated(false);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Debounced cloud save when authenticated with Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabaseAuthenticated) return;
    const timer = setTimeout(() => {
      void syncProfileToSupabase(profile);
    }, 1200);
    return () => clearTimeout(timer);
  }, [profile, supabaseAuthenticated]);

  const [activeRoom, setActiveRoom] = useState<LobbyRoom>(DEFAULT_FALLBACK_ROOM);
  const [matchKey, setMatchKey] = useState<number>(0);
  const [matchSummary, setMatchSummary] = useState<MatchSummaryData | null>(null);

  const [tableConfig, setTableConfig] = useState<TableConfig>(() => ({
    felt: profile.equippedFelt || 'emerald',
    trim: 'brass',
    cue: profile.equippedCue || 'carbon',
    atmosphere: 'AMBER_LOUNGE',
    ballSet: profile.equippedBallSet || 'classic',
    ludoBoard: profile.equippedLudoBoard || 'modern_pastel',
    diceSkin: profile.equippedDiceSkin || 'royal_obsidian_gold',
    ludoPiece: profile.equippedLudoPiece || 'knight',
  }));

  const isSuperAdmin = Boolean(loggedInEmail && loggedInEmail.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());
  const unlimitedAdmin = isSuperAdmin && adminConfig.unlimitedAdminCredits;

  const updateCoins = (newCoins: number) => {
    setProfile((prev) => saveProfile({ ...prev, coins: Math.max(0, newCoins) }));
  };

  const handleUpdateAdminConfig = (next: AdminConfig) => {
    setAdminConfig(next);
    saveAdminConfig(next);
  };

  const handleUpdateTableConfig = (partial: Partial<TableConfig>) => {
    setTableConfig((prev) => {
      const next = { ...prev, ...partial };
      setProfile((p) =>
        saveProfile({
          ...p,
          equippedFelt: next.felt,
          equippedCue: next.cue,
          equippedBallSet: next.ballSet,
          equippedLudoBoard: next.ludoBoard,
          equippedDiceSkin: next.diceSkin,
          equippedLudoPiece: next.ludoPiece,
        })
      );
      return next;
    });
  };

  const handleLogin = (email: string): { ok: boolean; error?: string } => {
    try {
      const blocked = JSON.parse(localStorage.getItem('pool_blocked_emails') || '[]');
      if (blocked.includes(email.toLowerCase())) {
        return { ok: false, error: 'This account has been disabled by the administrator.' };
      }
    } catch {}

    setLoggedInEmail(email);
    try {
      localStorage.setItem('pool_logged_in_email', email);
    } catch {}

    const { profile: nextProfile, welcomeAwarded } = mergeGuestIntoEmailProfile(email);
    setProfile(nextProfile);
    setTableConfig((prev) => ({
      ...prev,
      felt: nextProfile.equippedFelt || prev.felt,
      cue: nextProfile.equippedCue || prev.cue,
      ballSet: nextProfile.equippedBallSet || prev.ballSet,
      ludoBoard: nextProfile.equippedLudoBoard || prev.ludoBoard,
      diceSkin: nextProfile.equippedDiceSkin || prev.diceSkin,
      ludoPiece: nextProfile.equippedLudoPiece || prev.ludoPiece,
    }));
    setIsAuthModalOpen(false);
    soundSystem.playUITap();

    if (welcomeAwarded) {
      soundSystem.playCoinJingle();
      setWelcomeToast('Welcome! +20 FREE Welcome Credits have been added to your wallet.');
      setTimeout(() => setWelcomeToast(null), 5000);
    }

    if (email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      setIsSuperAdminOpen(true);
    }
    return { ok: true };
  };

  const handleContinueAsGuest = () => {
    void signOutSupabase();
    setSupabaseAuthenticated(false);
    setLoggedInEmail(null);
    try {
      localStorage.removeItem('pool_logged_in_email');
    } catch {}
    const guest = loadProfile(null);
    setProfile(guest);
    setIsAuthModalOpen(false);
    setIsSuperAdminOpen(false);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundSystem.setEnabled(next);
    if (next) soundSystem.playUITap();
  };

  const handleStartRoom = (room: LobbyRoom) => {
    if (!unlimitedAdmin && profile.coins < room.fee) return;
    if (!unlimitedAdmin && room.fee > 0) {
      updateCoins(profile.coins - room.fee);
    }
    setActiveRoom({ ...room, gameCategory: 'pool_8ball' });
    setGameMode(room.mode);
    setSelectedTrick(null);
    setMatchSummary(null);
    setMatchKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleStartSnooker = ({
    mode,
    aiDifficulty,
    room,
  }: {
    mode: GameMode;
    aiDifficulty: AIDifficulty;
    room?: LobbyRoom;
  }) => {
    const fee = room ? room.fee : 0;
    if (!unlimitedAdmin && profile.coins < fee) return;
    if (!unlimitedAdmin && fee > 0) {
      updateCoins(profile.coins - fee);
    }

    const snookerRoom: LobbyRoom = room
      ? { ...room, mode, gameCategory: 'snooker' }
      : {
          id: mode === 'PRACTICE' ? 'snooker_free' : mode === 'LOCAL_2P' ? 'snooker_2p' : `snooker_free`,
          name:
            mode === 'PRACTICE'
              ? 'Snooker Solo Practice'
              : mode === 'LOCAL_2P'
              ? 'Snooker 2P Match'
              : `Full Snooker · ${aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1)}`,
          tier: 'free',
          stakesLabel: 'WPBSA Official',
          country: 'United Kingdom',
          flag: '🇬🇧',
          arenaId: 'uk',
          themeLabel: 'Emerald Baize',
          felt: tableConfig.felt,
          trim: tableConfig.trim,
          cue: tableConfig.cue,
          fee: 0,
          prize: mode === 'PRACTICE' ? 10 : mode === 'LOCAL_2P' ? 20 : SNOOKER_PRIZE_BY_DIFFICULTY[aiDifficulty],
          aiDifficulty,
          mode,
          gameCategory: 'snooker',
        };

    setActiveRoom(snookerRoom);
    setGameMode(mode);
    setSelectedTrick(null);
    setMatchSummary(null);
    setMatchKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleStartLudo = (room: LobbyRoom) => {
    if (!unlimitedAdmin && profile.coins < room.fee) return;
    if (!unlimitedAdmin && room.fee > 0) {
      updateCoins(profile.coins - room.fee);
    }
    setActiveRoom({ ...room, gameCategory: 'ludo' });
    setGameMode(room.mode);
    setMatchSummary(null);
    setMatchKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleQuickMatch = () => {
    handleStartRoom(DEFAULT_FALLBACK_ROOM);
  };

  const handlePracticeTable = () => {
    setActiveRoom({
      ...DEFAULT_FALLBACK_ROOM,
      id: 'practice',
      name: 'Free Practice Table',
      fee: 0,
      prize: 10,
      mode: 'PRACTICE',
      gameCategory: 'pool_8ball',
    });
    setGameMode('PRACTICE');
    setSelectedTrick(null);
    setMatchSummary(null);
    setMatchKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleLocal2P = () => {
    setActiveRoom({
      ...DEFAULT_FALLBACK_ROOM,
      id: 'local_2p',
      name: 'Pass & Play (2P)',
      fee: 0,
      prize: 15,
      mode: 'LOCAL_2P',
      gameCategory: 'pool_8ball',
    });
    setGameMode('LOCAL_2P');
    setSelectedTrick(null);
    setMatchSummary(null);
    setMatchKey((k) => k + 1);
    setGameState('PLAYING');
  };

  const handleGameOver = (summary: MatchSummaryData) => {
    const nextProfile = applyMatchOutcomeToProfile(profile, {
      won: summary.won,
      isPractice: summary.isPractice,
      ballsPotted: summary.ballsPotted,
      solidsPotted: Math.ceil(summary.ballsPotted / 2),
      stripesPotted: Math.floor(summary.ballsPotted / 2),
      combos: summary.combos,
      bankShots: summary.bankShots,
      coinsAwarded: summary.coinsAwarded,
      xpEarned: summary.xpEarned,
      category: activeRoom.gameCategory || 'pool_8ball',
      roomName: activeRoom.name,
      tier: activeRoom.tier || 'free',
      entryPaid: activeRoom.fee,
      scoreSummary: summary.subtitle,
    });
    setProfile(nextProfile);
    if (isSupabaseConfigured && supabaseAuthenticated) {
      void logMatchToSupabase({
        category: activeRoom.gameCategory || 'pool_8ball',
        roomName: activeRoom.name,
        tier: activeRoom.tier || 'free',
        result: summary.isPractice ? 'practice' : summary.won ? 'won' : 'lost',
        creditsDelta: summary.coinsAwarded - activeRoom.fee,
        scoreSummary: summary.subtitle,
      });
    }
    setMatchSummary(summary);
    setGameState('ROUND_OVER');
  };

  const handleClaimChallenge = (challengeId: string) => {
    const ch = profile.challenges.find((c) => c.id === challengeId);
    if (!ch || ch.claimed || ch.progress < ch.target) return;
    const updated = saveProfile({
      ...profile,
      coins: profile.coins + ch.coinReward,
      xp: profile.xp + ch.xpReward,
      challenges: profile.challenges.map((c) => (c.id === challengeId ? { ...c, claimed: true } : c)),
    });
    setProfile(updated);
  };

  const handleUnlockAndEquip = ({
    type,
    id,
    price,
  }: {
    type: 'table' | 'cue' | 'ballSet' | 'ludoBoard' | 'diceSkin';
    id: string;
    price: number;
  }): boolean => {
    if (!unlimitedAdmin && profile.coins < price) return false;
    const nextProfile: PlayerProfile = {
      ...profile,
      coins: unlimitedAdmin ? profile.coins : profile.coins - price,
    };

    if (type === 'table') {
      const feltId = id as FeltColor;
      if (!nextProfile.unlockedTables.includes(feltId)) {
        nextProfile.unlockedTables = [...nextProfile.unlockedTables, feltId];
      }
      nextProfile.equippedFelt = feltId;
      setTableConfig((prev) => ({ ...prev, felt: feltId }));
    } else if (type === 'cue') {
      const cueId = id as CueStyle;
      if (!nextProfile.unlockedCues.includes(cueId)) {
        nextProfile.unlockedCues = [...nextProfile.unlockedCues, cueId];
      }
      nextProfile.equippedCue = cueId;
      setTableConfig((prev) => ({ ...prev, cue: cueId }));
    } else if (type === 'ballSet') {
      const bsId = id as BallSetStyle;
      if (!nextProfile.unlockedBallSets.includes(bsId)) {
        nextProfile.unlockedBallSets = [...nextProfile.unlockedBallSets, bsId];
      }
      nextProfile.equippedBallSet = bsId;
      setTableConfig((prev) => ({ ...prev, ballSet: bsId }));
    } else if (type === 'ludoBoard') {
      const lbId = id as LudoBoardTheme;
      const curr = nextProfile.unlockedLudoBoards || [];
      if (!curr.includes(lbId)) {
        nextProfile.unlockedLudoBoards = [...curr, lbId];
      }
      nextProfile.equippedLudoBoard = lbId;
      setTableConfig((prev) => ({ ...prev, ludoBoard: lbId }));
    } else if (type === 'diceSkin') {
      const dsId = id as DiceSkin;
      const curr = nextProfile.unlockedDiceSkins || [];
      if (!curr.includes(dsId)) {
        nextProfile.unlockedDiceSkins = [...curr, dsId];
      }
      nextProfile.equippedDiceSkin = dsId;
      setTableConfig((prev) => ({ ...prev, diceSkin: dsId }));
    }

    setProfile(saveProfile(nextProfile));
    return true;
  };

  const handleSubmitCheckoutPlaceholder = (
    req: Omit<CheckoutPlaceholderRequest, 'id' | 'status' | 'timestamp'>
  ) => {
    const nextCfg = appendCheckoutPlaceholder(adminConfig, req);
    setAdminConfig(nextCfg);
    if (isSupabaseConfigured && supabaseAuthenticated) {
      void submitCheckoutToSupabase(req);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF8F2] dark:bg-[#0D0B0A] text-[#1F1A17] dark:text-[#F5EFE6] font-sans antialiased selection:bg-[#9E1B24] selection:text-white transition-colors duration-200">
      <Navbar
        onOpenCustomizer={() => {
          setCustomizerTab(activeCategory === 'ludo' ? 'ludo' : 'tables');
          setIsCustomizerOpen(true);
        }}
        onOpenStats={() => setIsLeaderboardOpen(true)}
        onOpenFeed={() => {
          setActiveTab('feed');
          setGameState('LOBBY');
        }}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenTournaments={() => setIsTournamentsOpen(true)}
        onOpenAudioMixer={() => setIsAudioMixerOpen(true)}
        onOpenAdmin={() => setIsSuperAdminOpen(true)}
        onOpenAccount={() => setIsAuthModalOpen(true)}
        loggedInEmail={loggedInEmail}
        displayName={profile.displayName}
        isSuperAdmin={isSuperAdmin}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onReturnToLobby={() => {
          setActiveTab('rooms');
          setGameState('TITLE');
        }}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveTab('rooms');
          setGameState('LOBBY');
        }}
        activeCategory={activeCategory}
        activeView={gameState}
      />

      {welcomeToast && (
        <div className="fixed bottom-4 right-4 z-[130] px-4 py-3 rounded-2xl bg-emerald-700 text-white border border-amber-300/60 shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <Gift className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{welcomeToast}</span>
          <button type="button" onClick={() => setWelcomeToast(null)} className="ml-2 font-black">
            ×
          </button>
        </div>
      )}

      {gameState === 'TITLE' && activeTab === 'rooms' && (
        <TitleScreen
          profile={profile}
          adminConfig={adminConfig}
          isSuperAdmin={isSuperAdmin}
          onSelectPool={() => {
            setActiveCategory('pool_8ball');
            setActiveTab('rooms');
            setGameState('LOBBY');
          }}
          onQuickPlayPool={() => {
            setActiveCategory('pool_8ball');
            handleQuickMatch();
          }}
          onSelectSnooker={() => {
            setActiveCategory('snooker');
            setActiveTab('rooms');
            setGameState('LOBBY');
          }}
          onQuickPlaySnooker={() => {
            setActiveCategory('snooker');
            handleStartSnooker({ mode: 'AI', aiDifficulty: 'pro' });
          }}
          onSelectLudo={() => {
            setActiveCategory('ludo');
            setActiveTab('rooms');
            setGameState('LOBBY');
          }}
          onQuickPlayLudo={() => {
            setActiveCategory('ludo');
            handleStartLudo({
              ...DEFAULT_FALLBACK_ROOM,
              id: 'ludo_free',
              name: 'Pastel Lounge Free Room',
              gameCategory: 'ludo',
              ludoMode: 'classic',
              fee: 0,
              prize: 10,
            });
          }}
          onOpenSnookerRules={() => setIsSnookerModalOpen(true)}
          onOpenShop={() => setIsShopOpen(true)}
          onOpenLocker={() => {
            setCustomizerTab('tables');
            setIsCustomizerOpen(true);
          }}
          onOpenTournaments={() => setIsTournamentsOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        />
      )}

      {gameState === 'LOBBY' && activeTab === 'rooms' && (
        <RoomsHub
          profile={profile}
          adminConfig={adminConfig}
          tableConfig={tableConfig}
          isSuperAdmin={isSuperAdmin}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          onBackToTitle={() => setGameState('TITLE')}
          onQuickMatch={handleQuickMatch}
          onPracticeTable={handlePracticeTable}
          onLocal2P={handleLocal2P}
          onStartSnooker={handleStartSnooker}
          onStartLudo={handleStartLudo}
          onOpenSnookerRules={() => setIsSnookerModalOpen(true)}
          onUpdateCoins={(delta) => updateCoins(profile.coins + delta)}
          onStartRoom={handleStartRoom}
          onOpenLocker={(tab) => {
            setCustomizerTab(tab || 'tables');
            setIsCustomizerOpen(true);
          }}
          onOpenDailyReward={() => setIsDailyRewardOpen(true)}
          onOpenChallenges={() => setIsChallengesOpen(true)}
          onOpenShop={() => setIsShopOpen(true)}
          onOpenTournaments={() => setIsTournamentsOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
        />
      )}

      {gameState === 'LOBBY' && activeTab === 'feed' && <CommunityFeed />}

      {gameState === 'PLAYING' && activeRoom.gameCategory === 'ludo' && (
        <LudoEngine
          key={matchKey}
          mode={gameMode}
          ludoMode={activeRoom.ludoMode || 'classic'}
          boardTheme={tableConfig.ludoBoard || 'modern_pastel'}
          diceSkin={tableConfig.diceSkin || 'royal_obsidian_gold'}
          pieceTheme={tableConfig.ludoPiece || 'knight'}
          aiDifficulty={activeRoom.aiDifficulty}
          roomId={activeRoom.id}
          roomName={activeRoom.name}
          playerDisplayName={profile.displayName}
          prizePool={activeRoom.prize}
          winBonusCoins={adminConfig.winBonusCoins}
          xpMultiplier={adminConfig.xpMultiplier}
          winStreak={profile.winStreak}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onChangePieceTheme={(ludoPiece) => handleUpdateTableConfig({ ludoPiece })}
          onChangeBoardTheme={(ludoBoard) => handleUpdateTableConfig({ ludoBoard })}
          onChangeDiceSkin={(diceSkin) => handleUpdateTableConfig({ diceSkin })}
          onReturnToLobby={() => setGameState('LOBBY')}
          onGameOver={handleGameOver}
        />
      )}

      {gameState === 'PLAYING' && activeRoom.gameCategory !== 'ludo' && (
        <Pool2DEngine
          key={matchKey}
          gameCategory={activeRoom.gameCategory || 'pool_8ball'}
          mode={gameMode}
          config={tableConfig}
          selectedArena={activeRoom.arenaId}
          initialDifficulty={activeRoom.aiDifficulty}
          autoStart={true}
          roomId={activeRoom.id}
          roomName={activeRoom.name}
          playerDisplayName={profile.displayName}
          defaultAimAssist={adminConfig.defaultAimAssist}
          xpMultiplier={adminConfig.xpMultiplier}
          winBonusCoins={adminConfig.winBonusCoins}
          prizePool={activeRoom.prize}
          winStreak={profile.winStreak}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onReturnToLobby={() => setGameState('LOBBY')}
          onGameOver={handleGameOver}
          selectedTrick={selectedTrick}
        />
      )}

      {isAuthModalOpen && (
        <LoginScreen
          currentEmail={loggedInEmail}
          onLogin={handleLogin}
          onContinueAsGuest={handleContinueAsGuest}
          onClose={() => setIsAuthModalOpen(false)}
        />
      )}

      {isSnookerModalOpen && (
        <SnookerModal
          onClose={() => setIsSnookerModalOpen(false)}
          onPlaySnooker={() => handleStartSnooker({ mode: 'AI', aiDifficulty: 'pro' })}
        />
      )}

      {isCustomizerOpen && (
        <TableCustomizer
          config={tableConfig}
          unlockedTables={profile.unlockedTables}
          unlockedCues={profile.unlockedCues}
          unlockedBallSets={profile.unlockedBallSets}
          unlockedLudoBoards={profile.unlockedLudoBoards}
          unlockedDiceSkins={profile.unlockedDiceSkins}
          featuredTables={adminConfig.featuredTables}
          featuredCues={adminConfig.featuredCues}
          featuredLudoBoards={adminConfig.featuredLudoBoards}
          featuredDiceSkins={adminConfig.featuredDiceSkins}
          initialTab={customizerTab}
          onUpdateConfig={handleUpdateTableConfig}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}

      {isLeaderboardOpen && (
        <LeaderboardModal profile={profile} onClose={() => setIsLeaderboardOpen(false)} />
      )}

      {isTournamentsOpen && (
        <TournamentsModal
          eventBannerText={adminConfig.eventBannerText}
          onClose={() => setIsTournamentsOpen(false)}
          onJoinTournament={(cat) => {
            setActiveCategory(cat);
            setActiveTab('rooms');
            setGameState('LOBBY');
          }}
        />
      )}

      {isAudioMixerOpen && (
        <AudioMixerPopover
          onClose={() => setIsAudioMixerOpen(false)}
          onAudioChange={(s) => setSoundEnabled(!s.muted)}
        />
      )}

      {isShopOpen && (
        <ShopModal
          profile={profile}
          tableConfig={tableConfig}
          adminConfig={adminConfig}
          isSuperAdmin={isSuperAdmin}
          onUnlockAndEquip={handleUnlockAndEquip}
          onSubmitCheckoutPlaceholder={handleSubmitCheckoutPlaceholder}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {isDailyRewardOpen && (
        <DailyRewardModal
          credits={profile.coins}
          adminConfig={adminConfig}
          onUpdateCredits={updateCoins}
          onClose={() => setIsDailyRewardOpen(false)}
        />
      )}

      {isChallengesOpen && (
        <ChallengesModal
          challenges={profile.challenges}
          onClaimChallenge={handleClaimChallenge}
          onClose={() => setIsChallengesOpen(false)}
        />
      )}

      {isSuperAdminOpen && (
        <SuperAdminDashboard
          userEmail={loggedInEmail}
          profile={profile}
          adminConfig={adminConfig}
          onUpdateAdminConfig={handleUpdateAdminConfig}
          onUpdateCoins={updateCoins}
          onClose={() => setIsSuperAdminOpen(false)}
        />
      )}

      {gameState === 'ROUND_OVER' && matchSummary && (
        <GameOverModal
          summary={matchSummary}
          totalXp={profile.xp}
          hasNextTable={false}
          onRestart={() => {
            if (!unlimitedAdmin && activeRoom.fee > 0 && profile.coins < activeRoom.fee) {
              setGameState('LOBBY');
              setMatchSummary(null);
              return;
            }
            if (!unlimitedAdmin && activeRoom.fee > 0) {
              updateCoins(profile.coins - activeRoom.fee);
            }
            setMatchKey((k) => k + 1);
            setGameState('PLAYING');
            setMatchSummary(null);
          }}
          onNextTable={() => setGameState('LOBBY')}
          onLobby={() => {
            setGameState('LOBBY');
            setMatchSummary(null);
          }}
        />
      )}
    </div>
  );
}
