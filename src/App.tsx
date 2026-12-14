/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GameMode, GameState, TableConfig, TrickShot } from './types';
import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { RoomsHub } from './components/RoomsHub';
import { CommunityFeed } from './components/CommunityFeed';
import { Pool2DEngine } from './components/Pool2DEngine';
import { TableCustomizer } from './components/TableCustomizer';
import { TrickShotSelector } from './components/TrickShotSelector';
import { GameOverModal } from './components/GameOverModal';
import { CashExchangeModal } from './components/CashExchangeModal';
import { TournamentsModal } from './components/TournamentsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ShopModal } from './components/ShopModal';
import { SnookerModal } from './components/SnookerModal';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';
import { DailyRewardModal } from './components/DailyRewardModal';
import { ReferralModal } from './components/ReferralModal';
import { VipPassModal } from './components/VipPassModal';
import { PreMatchSetupModal } from './components/PreMatchSetupModal';
import { ChallengesModal } from './components/ChallengesModal';
import { soundSystem } from './utils/audio';

export default function App() {
  const SUPER_ADMIN_EMAIL = 'hassan.ali62313@gmail.com';

  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('pool_logged_in_email');
    } catch {
      return null;
    }
  });

  const [gameState, setGameState] = useState<GameState>('LOBBY');
  const [activeTab, setActiveTab] = useState<'rooms' | 'feed'>('rooms');
  const [gameMode, setGameMode] = useState<GameMode>('AI');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);
  const [isTrickSelectorOpen, setIsTrickSelectorOpen] = useState<boolean>(false);
  const [isCashOpen, setIsCashOpen] = useState<boolean>(false);
  const [isTournamentOpen, setIsTournamentOpen] = useState<boolean>(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [isSnookerOpen, setIsSnookerOpen] = useState<boolean>(false);
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState<boolean>(false);
  const [isDailyRewardOpen, setIsDailyRewardOpen] = useState<boolean>(false);
  const [isReferralOpen, setIsReferralOpen] = useState<boolean>(false);
  const [isVipPassOpen, setIsVipPassOpen] = useState<boolean>(false);
  const [isPreMatchOpen, setIsPreMatchOpen] = useState<boolean>(false);
  const [isChallengesOpen, setIsChallengesOpen] = useState<boolean>(false);
  const [pendingGameData, setPendingGameData] = useState<{ mode: GameMode; fee: number; prize: number } | null>(null);
  const [selectedTrick, setSelectedTrick] = useState<TrickShot | null>(null);

  const [credits, setCredits] = useState<number>(500000); // Starting wallet
  const [currentRoomFee, setCurrentRoomFee] = useState<number>(0);
  const [currentPrizePool, setCurrentPrizePool] = useState<number>(0);
  const [selectedArena, setSelectedArena] = useState<string>('pk');
  
  const [gameOverData, setGameOverData] = useState<{ title: string; message: string } | null>(null);

  const [tableConfig, setTableConfig] = useState<TableConfig>({
    felt: 'crimson',
    trim: 'brass',
    cue: 'mahogany',
    atmosphere: 'AMBER_LOUNGE',
  });

  useEffect(() => {
    if (!loggedInEmail) return;
    try {
      const emailKey = loggedInEmail.toLowerCase();
      const saved = localStorage.getItem(`pool_wallet_credits_${emailKey}`);
      if (saved) {
        setCredits(parseInt(saved) || 500000);
      } else {
        setCredits(500000);
        localStorage.setItem(`pool_wallet_credits_${emailKey}`, '500000');
      }
    } catch {}
  }, [loggedInEmail]);

  const handleUpdateCredits = (newCredits: number) => {
    setCredits(newCredits);
    if (!loggedInEmail) return;
    try {
      const emailKey = loggedInEmail.toLowerCase();
      localStorage.setItem(`pool_wallet_credits_${emailKey}`, newCredits.toString());
    } catch {}
  };

  const handleLogin = (email: string) => {
    try {
      const blocked = JSON.parse(localStorage.getItem('pool_blocked_emails') || '[]');
      if (blocked.includes(email.toLowerCase())) {
        alert('Access Denied: This account has been blocked by the Super Admin.');
        return;
      }
    } catch {}

    setLoggedInEmail(email);
    try {
      localStorage.setItem('pool_logged_in_email', email);
    } catch {}

    // If super admin email, open admin dashboard automatically
    if (email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
      setIsSuperAdminOpen(true);
    }
  };

  const handleLogout = () => {
    setLoggedInEmail(null);
    setIsSuperAdminOpen(false);
    try {
      localStorage.removeItem('pool_logged_in_email');
    } catch {}
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundSystem.setEnabled(next);
  };

  const handleStartGame = (mode: GameMode, fee = 0, prize = 0) => {
    setPendingGameData({ mode, fee, prize });
    setIsPreMatchOpen(true);
  };

  const handleConfirmMatch = (setup: { cue: string; arena: string; table: TableConfig }) => {
    setIsPreMatchOpen(false);
    if (!pendingGameData) return;
    const { mode, fee, prize } = pendingGameData;
    setCurrentRoomFee(fee);
    setCurrentPrizePool(prize);
    setSelectedArena(setup.arena);
    if (fee > 0) {
      handleUpdateCredits(credits - fee);
    }
    setTableConfig(setup.table);
    setGameMode(mode);
    if (mode === 'TRICKS') {
      setIsTrickSelectorOpen(true);
    } else {
      setSelectedTrick(null);
      setGameState('PLAYING');
    }
  };

  const handleSelectTrick = (trick: TrickShot) => {
    setSelectedTrick(trick);
    setGameState('PLAYING');
  };

  const handleGameOver = (title: string, message: string) => {
    if (currentPrizePool > 0 && title.includes('Victory')) {
      // Winner takes all minus 5% admin fee
      const netPrize = Math.round(currentPrizePool * 0.95);
      handleUpdateCredits(credits + netPrize);
    }
    setGameOverData({ title, message });
    setGameState('ROUND_OVER');
  };

  // If not logged in, show Login Screen
  if (!loggedInEmail) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const isSuperAdmin = loggedInEmail.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  return (
    <div className="min-h-screen bg-[#F0FDF4] text-[#1F1A17] font-sans antialiased selection:bg-emerald-600 selection:text-white">
      <Navbar
        onOpenCustomizer={() => setIsCustomizerOpen(true)}
        onOpenStats={() => setIsLeaderboardOpen(true)}
        onOpenFeed={() => { setActiveTab('feed'); setGameState('LOBBY'); }}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenSnooker={() => setIsSnookerOpen(true)}
        onOpenAdmin={() => setIsSuperAdminOpen(true)}
        onLogout={handleLogout}
        loggedInEmail={loggedInEmail}
        isSuperAdmin={isSuperAdmin}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onReturnToLobby={() => { setActiveTab('rooms'); setGameState('LOBBY'); }}
        activeView={gameState}
      />

      {gameState === 'LOBBY' && activeTab === 'rooms' && (
        <RoomsHub
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onStartGame={handleStartGame}
          onOpenCashExchange={() => setIsCashOpen(true)}
          onOpenTournaments={() => setIsTournamentOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onOpenDailyReward={() => setIsDailyRewardOpen(true)}
          onOpenReferral={() => setIsReferralOpen(true)}
          onOpenVipPass={() => setIsVipPassOpen(true)}
          onOpenChallenges={() => setIsChallengesOpen(true)}
        />
      )}

      {gameState === 'LOBBY' && activeTab === 'feed' && (
        <CommunityFeed />
      )}

      {gameState === 'PLAYING' && (
        <Pool2DEngine
          mode={gameMode}
          config={tableConfig}
          selectedArena={selectedArena}
          onUpdateConfig={(cfg) => setTableConfig(prev => ({ ...prev, ...cfg }))}
          onReturnToLobby={() => setGameState('LOBBY')}
          onGameOver={handleGameOver}
          selectedTrick={selectedTrick}
        />
      )}

      {isCustomizerOpen && (
        <TableCustomizer
          config={tableConfig}
          onUpdateConfig={(cfg) => setTableConfig(prev => ({ ...prev, ...cfg }))}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}

      {isTrickSelectorOpen && (
        <TrickShotSelector
          onSelectTrick={handleSelectTrick}
          onClose={() => setIsTrickSelectorOpen(false)}
        />
      )}

      {isCashOpen && (
        <CashExchangeModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsCashOpen(false)}
        />
      )}

      {isTournamentOpen && (
        <TournamentsModal
          onClose={() => setIsTournamentOpen(false)}
          onJoinTournament={() => {
            if (credits < 5000) {
              alert('Insufficient credits to register for the tournament. Claim free credits from your wallet first!');
              return;
            }
            handleUpdateCredits(credits - 5000);
            alert('Successfully registered for the Weekly Grand Championship! Match starts shortly.');
          }}
        />
      )}

      {isLeaderboardOpen && (
        <LeaderboardModal onClose={() => setIsLeaderboardOpen(false)} />
      )}

      {isShopOpen && (
        <ShopModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsShopOpen(false)}
        />
      )}

      {isDailyRewardOpen && (
        <DailyRewardModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsDailyRewardOpen(false)}
        />
      )}

      {isReferralOpen && (
        <ReferralModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsReferralOpen(false)}
        />
      )}

      {isVipPassOpen && (
        <VipPassModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsVipPassOpen(false)}
        />
      )}

      {isChallengesOpen && (
        <ChallengesModal
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onClose={() => setIsChallengesOpen(false)}
        />
      )}

      {isPreMatchOpen && pendingGameData && (
        <PreMatchSetupModal
          roomFee={pendingGameData.fee}
          prizePool={pendingGameData.prize}
          gameMode={pendingGameData.mode}
          credits={credits}
          onConfirmMatch={handleConfirmMatch}
          onClose={() => setIsPreMatchOpen(false)}
        />
      )}

      {isSnookerOpen && (
        <SnookerModal onClose={() => setIsSnookerOpen(false)} />
      )}

      {isSuperAdminOpen && (
        <SuperAdminDashboard
          userEmail={loggedInEmail}
          credits={credits}
          onUpdateCredits={handleUpdateCredits}
          onLogout={handleLogout}
          onClose={() => setIsSuperAdminOpen(false)}
        />
      )}

      {gameState === 'ROUND_OVER' && gameOverData && (
        <GameOverModal
          title={gameOverData.title}
          message={gameOverData.message}
          onRestart={() => {
            setGameState('PLAYING');
            setGameOverData(null);
          }}
          onLobby={() => {
            setGameState('LOBBY');
            setGameOverData(null);
          }}
        />
      )}
    </div>
  );
}
