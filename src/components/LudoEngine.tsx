import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AIDifficulty,
  DiceSkin,
  GameMode,
  LudoBoardTheme,
  LudoColor,
  LudoMode,
  LudoPieceTheme,
  MatchSummaryData,
} from '../types';
import {
  LUDO_THEME_PALETTES,
  LudoPlayerState,
  LudoToken,
  OUTER_TRACK_COORDS,
  SAFE_TRACK_INDICES,
  STAR_SAFE_INDICES,
  canTokenMove,
  chooseBestLudoAIMove,
  createInitialTokens,
  getDiceSkinClasses,
  getGlobalTrackIndex,
  getMovableTokenIds,
  getTokenCoords,
} from '../utils/ludo';
import { soundSystem } from '../utils/audio';
import { AudioMixerPopover } from './AudioMixerPopover';
import { LudoPieceSprite } from './LudoPieceSprite';
import {
  ArrowLeft,
  Crown,
  Dices,
  Flame,
  Moon,
  RotateCcw,
  Sliders,
  SmilePlus,
  Sparkles,
  Star,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

interface LudoEngineProps {
  mode: GameMode;
  ludoMode?: LudoMode;
  boardTheme: LudoBoardTheme;
  diceSkin: DiceSkin;
  pieceTheme?: LudoPieceTheme;
  aiDifficulty?: AIDifficulty;
  roomId: string;
  roomName: string;
  playerDisplayName: string;
  prizePool: number;
  winBonusCoins: number;
  xpMultiplier: number;
  winStreak: number;
  theme: 'light' | 'dark';
  onToggleTheme?: () => void;
  onChangePieceTheme?: (piece: LudoPieceTheme) => void;
  onChangeBoardTheme?: (board: LudoBoardTheme) => void;
  onChangeDiceSkin?: (skin: DiceSkin) => void;
  onReturnToLobby: () => void;
  onGameOver: (summary: MatchSummaryData) => void;
}

const REACTIONS = ['🔥 Nice!', '🎯 Lucky 6!', '👑 King Move', '😅 Oops!', '⚡ Hurry Up', '🤝 Well Played'];

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const COLOR_LABEL: Record<LudoColor, string> = {
  red: 'Coral',
  green: 'Mint',
  yellow: 'Gold',
  blue: 'Sapphire',
};

const PIECE_THEME_OPTIONS: { id: LudoPieceTheme; label: string }[] = [
  { id: 'knight', label: 'Knight' },
  { id: 'suv', label: 'SUV' },
  { id: 'bike', label: 'Bike' },
];

export const LudoEngine: React.FC<LudoEngineProps> = ({
  mode,
  ludoMode: initialLudoMode = 'classic',
  boardTheme,
  diceSkin,
  pieceTheme = 'knight',
  aiDifficulty = 'pro',
  roomId,
  roomName,
  playerDisplayName,
  prizePool,
  winBonusCoins,
  xpMultiplier,
  winStreak,
  theme,
  onToggleTheme,
  onChangePieceTheme,
  onChangeBoardTheme,
  onChangeDiceSkin,
  onReturnToLobby,
  onGameOver,
}) => {
  const [activeLudoMode, setActiveLudoMode] = useState<LudoMode>(initialLudoMode);
  const [activeBoardTheme, setActiveBoardTheme] = useState<LudoBoardTheme>(boardTheme);
  const [activeDiceSkin, setActiveDiceSkin] = useState<DiceSkin>(diceSkin);
  const [activePieceTheme, setActivePieceTheme] = useState<LudoPieceTheme>(pieceTheme);
  const [soundMuted, setSoundMuted] = useState<boolean>(!soundSystem.isEnabled());
  const [showAudioMixer, setShowAudioMixer] = useState<boolean>(false);
  const [showReactions, setShowReactions] = useState<boolean>(false);
  const [floatingReaction, setFloatingReaction] = useState<{ text: string; sender: string; id: number } | null>(null);

  const activeColors: LudoColor[] = useMemo(
    () => (mode === 'LOCAL_2P' ? ['red', 'yellow'] : ['red', 'green', 'yellow', 'blue']),
    [mode]
  );

  const [players, setPlayers] = useState<Record<LudoColor, LudoPlayerState>>(() => ({
    red: { color: 'red', name: playerDisplayName, isAI: false, flag: '🇵🇰', captures: 0, sixesRolled: 0, tokensFinished: 0 },
    green: { color: 'green', name: 'Amina (Bot)', isAI: true, flag: '🇦🇪', captures: 0, sixesRolled: 0, tokensFinished: 0 },
    yellow: {
      color: 'yellow',
      name: mode === 'LOCAL_2P' ? 'Player 2' : 'Tariq (Bot)',
      isAI: mode !== 'LOCAL_2P',
      flag: '🇬🇧',
      captures: 0,
      sixesRolled: 0,
      tokensFinished: 0,
    },
    blue: { color: 'blue', name: 'Kenji (Bot)', isAI: true, flag: '🇯🇵', captures: 0, sixesRolled: 0, tokensFinished: 0 },
  }));

  const [tokens, setTokens] = useState<LudoToken[]>(() => createInitialTokens(activeLudoMode, activeColors));
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [diceValue, setDiceValue] = useState<number>(6);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [diceGlint, setDiceGlint] = useState<boolean>(false);
  const [hasRolled, setHasRolled] = useState<boolean>(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState<boolean>(false);
  const [hoppingTokenId, setHoppingTokenId] = useState<string | null>(null);
  const [consecutiveSixes, setConsecutiveSixes] = useState<number>(0);
  const [turnTimer, setTurnTimer] = useState<number>(15);
  const [statusBanner, setStatusBanner] = useState<string>(`${playerDisplayName}'s turn — Roll the luxury dice!`);

  const tokensRef = useRef(tokens);
  const playersRef = useRef(players);
  const matchEndedRef = useRef(false);
  const diceSpinSeedRef = useRef(0);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    soundSystem.startAmbience();
    return () => {
      soundSystem.stopAmbience();
    };
  }, []);

  const currentColor = activeColors[turnIndex % activeColors.length];
  const currentPlayer = players[currentColor];
  const palette = LUDO_THEME_PALETTES[activeBoardTheme] || LUDO_THEME_PALETTES.modern_pastel;
  const diceStyle = getDiceSkinClasses(activeDiceSkin);

  const movableIds = useMemo(
    () => (hasRolled && !isRolling && !isAnimatingMove ? getMovableTokenIds(tokens, currentColor, diceValue) : []),
    [hasRolled, isRolling, isAnimatingMove, tokens, currentColor, diceValue]
  );

  const triggerReaction = useCallback((text: string, sender: string) => {
    soundSystem.playReactionPop();
    setFloatingReaction({ text, sender, id: Date.now() });
    setShowReactions(false);
    setTimeout(() => {
      setFloatingReaction((curr) => (curr && curr.text === text ? null : curr));
    }, 2200);
  }, []);

  const advanceTurn = useCallback(
    (bonusTurn = false) => {
      setHasRolled(false);
      setTurnTimer(15);
      if (bonusTurn) {
        soundSystem.playTurnChime();
        setStatusBanner(`${playersRef.current[currentColor].name} earned a bonus roll!`);
        return;
      }
      setConsecutiveSixes(0);
      setTurnIndex((prev) => {
        const nextIdx = (prev + 1) % activeColors.length;
        const nextCol = activeColors[nextIdx];
        soundSystem.playTurnChime();
        setStatusBanner(`${playersRef.current[nextCol].name}'s turn to roll`);
        return nextIdx;
      });
    },
    [activeColors, currentColor]
  );

  const concludeMatch = useCallback(
    (winnerColor: LudoColor) => {
      if (matchEndedRef.current) return;
      matchEndedRef.current = true;
      const winner = playersRef.current[winnerColor];
      const human = playersRef.current.red;
      const won = mode === 'PRACTICE' ? true : winnerColor === 'red';
      if (won) soundSystem.playWinSting();
      else soundSystem.playLossSting();

      const isPractice = mode === 'PRACTICE';
      const xpEarned = Math.round((won ? 140 : 45) * xpMultiplier + human.captures * 25 + human.tokensFinished * 20);
      const coinsAwarded = isPractice ? (won ? 15 : 5) : won ? prizePool + winBonusCoins : 0;

      // Pick MVP
      const allStats = activeColors.map((c) => playersRef.current[c]);
      const topCapturer = [...allStats].sort((a, b) => b.captures - a.captures)[0];

      setTimeout(() => {
        onGameOver({
          title: won ? 'Crown Victory!' : `${winner.name} Wins!`,
          subtitle: `${roomName} · ${activeLudoMode === 'turbo' ? 'Turbo Ludo' : 'Classic Ludo'}`,
          won,
          reason: won
            ? `${human.name} guided all 4 luxury tokens home first!`
            : `${winner.name} completed the board circuit first.`,
          score: human.tokensFinished * 250 + human.captures * 120 + (won ? 400 : 0),
          ballsPotted: human.tokensFinished,
          combos: human.captures,
          bankShots: human.sixesRolled,
          fouls: 0,
          coinsAwarded,
          xpEarned,
          winStreak: isPractice ? winStreak : won ? winStreak + 1 : 0,
          roomId,
          isPractice,
          category: 'ludo',
          mvpStats: [
            { label: 'Match Winner', value: winner.name },
            { label: 'Most Captures', value: `${topCapturer.name} (${topCapturer.captures})` },
            { label: 'Your Sixes', value: `${human.sixesRolled}` },
            { label: 'Tokens Home', value: `${human.tokensFinished}/4` },
          ],
        });
      }, 500);
    },
    [activeColors, activeLudoMode, mode, onGameOver, prizePool, roomId, roomName, winBonusCoins, winStreak, xpMultiplier]
  );

  const executeTokenMove = useCallback(
    async (tokenId: string) => {
      if (isAnimatingMove || matchEndedRef.current) return;
      const target = tokensRef.current.find((t) => t.id === tokenId);
      if (!target || !canTokenMove(target, diceValue)) return;

      setIsAnimatingMove(true);
      setHasRolled(false);
      setHoppingTokenId(tokenId);

      const startProg = target.progress;
      const endProg = startProg === -1 ? 0 : startProg + diceValue;
      const steps = startProg === -1 ? 1 : diceValue;

      for (let s = 1; s <= steps; s++) {
        if (matchEndedRef.current) return;
        const stepProg = startProg === -1 ? 0 : startProg + s;
        soundSystem.playTokenHop(s - 1);
        setTokens((prev) => prev.map((t) => (t.id === tokenId ? { ...t, progress: stepProg } : t)));
        await new Promise((r) => setTimeout(r, activeLudoMode === 'turbo' ? 120 : 165));
      }

      setHoppingTokenId(null);

      // Check capture or home arrival
      let capturedOpponent = false;
      const movedGlobal = getGlobalTrackIndex(target.color, endProg);

      if (movedGlobal !== null && !SAFE_TRACK_INDICES.has(movedGlobal)) {
        const oppTokens = tokensRef.current.filter(
          (other) => other.color !== target.color && getGlobalTrackIndex(other.color, other.progress) === movedGlobal
        );
        if (oppTokens.length > 0) {
          capturedOpponent = true;
          soundSystem.playTokenCapture();
          setTokens((prev) =>
            prev.map((t) =>
              t.color !== target.color && getGlobalTrackIndex(t.color, t.progress) === movedGlobal
                ? { ...t, progress: -1 }
                : t
            )
          );
          setPlayers((prev) => ({
            ...prev,
            [target.color]: {
              ...prev[target.color],
              captures: prev[target.color].captures + oppTokens.length,
            },
          }));
          triggerReaction('💥 Knocked Home!', playersRef.current[target.color].name);
        }
      }

      let finishedHomeNow = false;
      if (endProg === 56) {
        finishedHomeNow = true;
        soundSystem.playTokenHome();
        const finishedCount = tokensRef.current.filter((t) => t.color === target.color && t.progress === 56).length;
        setPlayers((prev) => ({
          ...prev,
          [target.color]: {
            ...prev[target.color],
            tokensFinished: finishedCount,
          },
        }));

        if (finishedCount >= 4) {
          setIsAnimatingMove(false);
          concludeMatch(target.color);
          return;
        }
      }

      setIsAnimatingMove(false);
      const earnedBonus = diceValue === 6 || capturedOpponent || finishedHomeNow;
      advanceTurn(earnedBonus);
    },
    [activeLudoMode, advanceTurn, concludeMatch, diceValue, isAnimatingMove, triggerReaction]
  );

  const handleRollDice = useCallback(() => {
    if (isRolling || hasRolled || isAnimatingMove || matchEndedRef.current) return;

    setIsRolling(true);
    setDiceGlint(false);
    diceSpinSeedRef.current += 1;
    soundSystem.playDiceTumble(1);

    // Slight weighted excitement for smooth pace when all tokens are in yard
    const ownTokens = tokensRef.current.filter((t) => t.color === currentColor);
    const allInYard = ownTokens.every((t) => t.progress === -1);
    const rolled = allInYard && Math.random() < 0.28 ? 6 : Math.floor(Math.random() * 6) + 1;

    setTimeout(() => {
      if (matchEndedRef.current) return;
      setDiceValue(rolled);
      setIsRolling(false);

      if (rolled === 6) {
        soundSystem.playDiceSixShimmer();
        setDiceGlint(true);
        setPlayers((prev) => ({
          ...prev,
          [currentColor]: { ...prev[currentColor], sixesRolled: prev[currentColor].sixesRolled + 1 },
        }));

        const nextSixCount = consecutiveSixes + 1;
        setConsecutiveSixes(nextSixCount);
        if (nextSixCount >= 3) {
          soundSystem.playFoul();
          setStatusBanner(`${currentPlayer.name} rolled three 6s — turn forfeited!`);
          setTimeout(() => advanceTurn(false), 950);
          return;
        }
      }

      const validMoves = getMovableTokenIds(tokensRef.current, currentColor, rolled);
      if (validMoves.length === 0) {
        setStatusBanner(`${currentPlayer.name} rolled ${rolled} · No legal move`);
        setTimeout(() => advanceTurn(false), 750);
        return;
      }

      setHasRolled(true);
      setTurnTimer(15);

      if (validMoves.length === 1 && !currentPlayer.isAI) {
        setStatusBanner(`Rolled ${rolled}! Moving token automatically...`);
        setTimeout(() => executeTokenMove(validMoves[0]), 280);
      } else if (!currentPlayer.isAI) {
        setStatusBanner(`Rolled ${rolled}! Tap a glowing token to move.`);
      } else {
        setStatusBanner(`${currentPlayer.name} rolled ${rolled}...`);
      }
    }, 480);
  }, [
    advanceTurn,
    consecutiveSixes,
    currentColor,
    currentPlayer.isAI,
    currentPlayer.name,
    executeTokenMove,
    hasRolled,
    isAnimatingMove,
    isRolling,
  ]);

  // AI Turn Driver
  useEffect(() => {
    if (!currentPlayer.isAI || matchEndedRef.current || isRolling || isAnimatingMove) return;

    if (!hasRolled) {
      const t = setTimeout(() => {
        handleRollDice();
      }, activeLudoMode === 'turbo' ? 650 : 900);
      return () => clearTimeout(t);
    }

    const aiMoveId = chooseBestLudoAIMove(tokensRef.current, currentColor, diceValue, aiDifficulty);
    if (aiMoveId) {
      const t = setTimeout(() => {
        if (Math.random() < 0.14) {
          triggerReaction(REACTIONS[Math.floor(Math.random() * REACTIONS.length)], currentPlayer.name);
        }
        executeTokenMove(aiMoveId);
      }, activeLudoMode === 'turbo' ? 480 : 720);
      return () => clearTimeout(t);
    }
  }, [
    activeLudoMode,
    aiDifficulty,
    currentColor,
    currentPlayer.isAI,
    currentPlayer.name,
    diceValue,
    executeTokenMove,
    handleRollDice,
    hasRolled,
    isAnimatingMove,
    isRolling,
    triggerReaction,
  ]);

  // 15-Second Turn Countdown + Auto-Play Fallback
  useEffect(() => {
    if (matchEndedRef.current || isRolling || isAnimatingMove) return;
    const interval = setInterval(() => {
      setTurnTimer((prev) => {
        if (prev <= 1) {
          if (!currentPlayer.isAI) {
            if (!hasRolled) {
              handleRollDice();
            } else if (movableIds.length > 0) {
              executeTokenMove(movableIds[0]);
            }
          }
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [currentPlayer.isAI, executeTokenMove, handleRollDice, hasRolled, isAnimatingMove, isRolling, movableIds]);

  const resetBoardMode = (nextMode: LudoMode) => {
    soundSystem.playUITap();
    matchEndedRef.current = false;
    setActiveLudoMode(nextMode);
    setTokens(createInitialTokens(nextMode, activeColors));
    setTurnIndex(0);
    setHasRolled(false);
    setConsecutiveSixes(0);
    setTurnTimer(15);
    setPlayers((prev) => {
      const reset = { ...prev };
      for (const c of activeColors) {
        reset[c] = { ...reset[c], captures: 0, sixesRolled: 0, tokensFinished: 0 };
      }
      return reset;
    });
    setStatusBanner(`${nextMode === 'turbo' ? 'Turbo' : 'Classic'} Ludo started — ${playerDisplayName}'s turn!`);
  };

  // Group tokens occupying similar coordinates so stacked tokens remain individually clickable
  const tokensWithOffsets = useMemo(() => {
    const groups = new Map<string, LudoToken[]>();
    tokens.forEach((tok) => {
      const [r, c] = getTokenCoords(tok);
      const key = `${r.toFixed(1)}_${c.toFixed(1)}`;
      const list = groups.get(key) || [];
      list.push(tok);
      groups.set(key, list);
    });

    return tokens.map((tok) => {
      const [r, c] = getTokenCoords(tok);
      const key = `${r.toFixed(1)}_${c.toFixed(1)}`;
      const group = groups.get(key) || [tok];
      const idx = group.findIndex((g) => g.id === tok.id);
      const count = group.length;
      let dx = 0;
      let dy = 0;
      if (count > 1 && tok.progress >= 0) {
        const angle = (idx / count) * Math.PI * 2 + 0.4;
        dx = Math.cos(angle) * 0.22;
        dy = Math.sin(angle) * 0.22;
      }
      return { token: tok, row: r + dy, col: c + dx, stacked: count > 1 && tok.progress >= 0 };
    });
  }, [tokens]);

  // Build 15x15 static grid cell info with top-left bevel & safe-tile glow
  const renderGridCells = () => {
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        // Skip quadrant 6x6 blocks & center 3x3 block (rendered as bespoke luxury components)
        if ((r < 6 && c < 6) || (r < 6 && c >= 9) || (r >= 9 && c < 6) || (r >= 9 && c >= 9)) continue;
        if (r >= 6 && r <= 8 && c >= 6 && c <= 8) continue;

        let bg = palette.cellBg;
        let isStar = false;
        let startArrowColor: LudoColor | null = null;
        let isHomeLane = false;

        // Home stretches
        if (c === 7 && r >= 9 && r <= 13) {
          bg = palette.laneBg.red;
          isHomeLane = true;
        } else if (r === 7 && c >= 1 && c <= 5) {
          bg = palette.laneBg.green;
          isHomeLane = true;
        } else if (c === 7 && r >= 1 && r <= 5) {
          bg = palette.laneBg.yellow;
          isHomeLane = true;
        } else if (r === 7 && c >= 9 && c <= 13) {
          bg = palette.laneBg.blue;
          isHomeLane = true;
        }

        // Start squares
        if (r === 13 && c === 6) {
          bg = palette.laneBg.red;
          startArrowColor = 'red';
        } else if (r === 6 && c === 1) {
          bg = palette.laneBg.green;
          startArrowColor = 'green';
        } else if (r === 1 && c === 8) {
          bg = palette.laneBg.yellow;
          startArrowColor = 'yellow';
        } else if (r === 8 && c === 13) {
          bg = palette.laneBg.blue;
          startArrowColor = 'blue';
        }

        // Check star safe spot
        const trackIdx = OUTER_TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);
        if (trackIdx >= 0 && STAR_SAFE_INDICES.has(trackIdx)) {
          isStar = true;
        }

        const tileShadow = isStar
          ? 'inset 1.5px 1.5px 0 rgba(255,255,255,0.6), inset 0 0 10px rgba(245, 158, 11, 0.36), inset -1px -1px 2px rgba(0,0,0,0.18)'
          : startArrowColor || isHomeLane
          ? 'inset 1.5px 1.5px 0 rgba(255,255,255,0.45), inset -1px -1px 2px rgba(0,0,0,0.18)'
          : 'inset 1px 1px 0 rgba(255,255,255,0.42), inset -1px -1px 1.5px rgba(0,0,0,0.1)';

        cells.push(
          <div
            key={`${r}_${c}`}
            style={{
              gridRowStart: r + 1,
              gridColumnStart: c + 1,
              backgroundColor: bg,
              borderColor: palette.cellBorder,
              boxShadow: tileShadow,
            }}
            className="border-[0.5px] flex items-center justify-center relative"
          >
            {isStar && (
              <Star
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                style={{ color: palette.starColor, fill: 'rgba(251, 191, 36, 0.32)' }}
              />
            )}
            {startArrowColor && <Sparkles className="w-3 h-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]" />}
          </div>
        );
      }
    }
    return cells;
  };

  return (
    <div
      style={{ background: palette.tabletopGradient }}
      className="min-h-[calc(100vh-73px)] w-full p-2 sm:p-4 flex flex-col items-center justify-between gap-2.5 text-[#F5EFE6] select-none relative overflow-hidden"
    >
      {/* Top Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              onReturnToLobby();
            }}
            className="btn-emboss-surface btn-emboss-sm flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
            <span className="hidden sm:inline">Lobby</span>
          </button>
          <div className="px-3 py-1.5 rounded-xl bg-black/45 backdrop-blur-md border border-white/15 min-w-0">
            <p className="text-[11px] font-bold truncate">{roomName}</p>
            <p className="text-[10px] text-amber-300 font-mono truncate">{statusBanner}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Classic / Turbo Mode Quick Switch */}
          <div className="hidden sm:flex items-center bg-black/40 p-1 rounded-xl border border-white/15 gap-1">
            <button
              type="button"
              onClick={() => resetBoardMode('classic')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase ${
                activeLudoMode === 'classic' ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
              }`}
            >
              Classic
            </button>
            <button
              type="button"
              onClick={() => resetBoardMode('turbo')}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase flex items-center gap-0.5 ${
                activeLudoMode === 'turbo' ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
              }`}
            >
              <Zap className="w-3 h-3" />
              Turbo
            </button>
          </div>

          {/* Board Theme Quick Selector */}
          <select
            aria-label="Ludo Board Skin"
            value={activeBoardTheme}
            onChange={(e) => {
              soundSystem.playUITap();
              const nextBoard = e.target.value as LudoBoardTheme;
              setActiveBoardTheme(nextBoard);
              onChangeBoardTheme?.(nextBoard);
            }}
            className="hidden md:block px-2 py-1.5 rounded-xl bg-black/55 border border-white/20 text-[11px] font-semibold text-white cursor-pointer"
          >
            <option value="modern_pastel">Modern Pastel</option>
            <option value="royal_walnut">Royal Walnut</option>
            <option value="midnight_velvet">Midnight Velvet</option>
          </select>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-[#9E1B24]" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const next = !soundSystem.isEnabled();
              soundSystem.setEnabled(next);
              setSoundMuted(!next);
              if (next) soundSystem.playUITap();
            }}
            aria-label="Toggle Mute"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
          >
            {soundMuted ? <VolumeX className="w-4 h-4 text-[#9E1B24]" /> : <Volume2 className="w-4 h-4 text-[#9E1B24]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              setShowAudioMixer(true);
            }}
            aria-label="Audio Mixer"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
          >
            <Sliders className="w-3.5 h-3.5 text-[#9E1B24]" />
          </button>
        </div>
      </div>

      {/* Player Seat HUD Row */}
      <div className="w-full max-w-4xl grid grid-cols-2 sm:grid-cols-4 gap-2 z-20">
        {activeColors.map((col) => {
          const pl = players[col];
          const isTurn = col === currentColor;
          return (
            <div
              key={col}
              className={`px-3 py-2 rounded-2xl border backdrop-blur-md flex items-center justify-between gap-2 transition-all ${
                isTurn
                  ? 'bg-black/75 border-amber-400 ring-2 ring-amber-400/40 scale-[1.02]'
                  : 'bg-black/45 border-white/15 opacity-85'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/70 shadow-sm"
                  style={{ backgroundColor: palette.tokenFill[col] }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{pl.flag} {pl.name}</p>
                  <p className="text-[10px] font-mono text-neutral-300">
                    {pl.tokensFinished}/4 Home · {pl.captures} KO
                  </p>
                </div>
              </div>
              {isTurn && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-neutral-950 text-[10px] font-mono font-bold flex items-center gap-0.5 shrink-0">
                  <Timer className="w-2.5 h-2.5" />
                  {turnTimer}s
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Floating Social Reaction Pill */}
      {floatingReaction && (
        <div
          key={floatingReaction.id}
          className="fixed top-28 z-50 px-4 py-2 rounded-2xl bg-[#9E1B24] border border-amber-300 text-white text-xs font-bold shadow-2xl animate-bounce"
        >
          {floatingReaction.sender}: {floatingReaction.text}
        </div>
      )}

      {/* 2.5D Isometric Arena Board Stage (~38-45° Clash-style projection) */}
      <div
        className="relative w-full flex items-center justify-center py-5 sm:py-8 px-2 z-10 overflow-visible"
        style={{ perspective: '1250px' }}
      >
        {/* Top-left subtle radial ambient spotlight across the tabletop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[520px] h-[520px] rounded-full opacity-35 blur-3xl -translate-x-24 -translate-y-24"
          style={{ background: 'radial-gradient(circle, rgba(255,238,204,0.45) 0%, transparent 70%)' }}
        />

        {/* Isometric Tilted & Extruded Solid Slab */}
        <div
          style={{
            backgroundColor: palette.frameBg,
            borderColor: palette.frameBorder,
            transform: 'rotateX(46deg) rotateZ(-30deg)',
            transformStyle: 'preserve-3d',
            boxShadow: `inset 2px 2px 0 ${palette.bevelHighlight}, inset -2px -2px 4px rgba(0,0,0,0.45)`,
          }}
          className="relative w-[min(67vw,350px)] sm:w-[min(62vw,425px)] aspect-square p-2.5 sm:p-3.5 rounded-[22px] border-2 overflow-visible"
        >
          {/* Cast Ground Drop Shadow (shifted bottom-right from top-left light source) */}
          <div
            aria-hidden="true"
            style={{
              transform: 'translate3d(18px, 24px, -28px)',
            }}
            className="pointer-events-none absolute inset-0 rounded-[24px] bg-black/75 blur-xl"
          />

          {/* Recessed Dark Plinth Backing */}
          <div
            aria-hidden="true"
            style={{
              backgroundColor: palette.bevelRightBg,
              transform: 'translateZ(-20px)',
            }}
            className="pointer-events-none absolute inset-0 rounded-[22px]"
          />

          {/* Extruded Front-Left Bevel Wall (bottom board edge facing viewer-left) */}
          <div
            aria-hidden="true"
            style={{
              top: '100%',
              left: '10px',
              right: '10px',
              height: '20px',
              transformOrigin: '50% 0%',
              transform: 'rotateX(-90deg)',
              background: `linear-gradient(180deg, ${palette.bevelLeftBg} 0%, ${palette.bevelRightBg} 100%)`,
              boxShadow: `inset 0 2px 0 ${palette.bevelHighlight}`,
            }}
            className="pointer-events-none absolute rounded-b-md"
          />

          {/* Extruded Front-Right Bevel Wall (right board edge in deeper shadow) */}
          <div
            aria-hidden="true"
            style={{
              left: '100%',
              top: '10px',
              bottom: '10px',
              width: '20px',
              transformOrigin: '0% 50%',
              transform: 'rotateY(90deg)',
              background: `linear-gradient(90deg, ${palette.bevelRightBg} 0%, #050506 100%)`,
              boxShadow: 'inset 2px 0 3px rgba(0,0,0,0.45)',
            }}
            className="pointer-events-none absolute rounded-r-md"
          />

          {/* 15x15 Playable Surface Plane */}
          <div
            style={{
              backgroundColor: palette.boardBg,
              transformStyle: 'preserve-3d',
            }}
            className="relative w-full h-full rounded-xl grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] shadow-inner overflow-visible"
          >
            {/* 4 Corner Player Yards with Top-Left Lighting & Soft Inner Glow */}
            {(
              [
                { col: 'green' as LudoColor, pos: 'row-[1/7] col-[1/7]' },
                { col: 'yellow' as LudoColor, pos: 'row-[1/7] col-[10/16]' },
                { col: 'red' as LudoColor, pos: 'row-[10/16] col-[1/7]' },
                { col: 'blue' as LudoColor, pos: 'row-[10/16] col-[10/16]' },
              ]
            ).map(({ col, pos }) => (
              <div
                key={col}
                style={{
                  backgroundColor: palette.quadrantBg[col],
                  borderColor: palette.frameBg,
                  boxShadow: `inset 2px 2px 0 rgba(255,255,255,0.45), inset 0 0 18px ${palette.tokenFill[col]}38, inset -2px -2px 4px rgba(0,0,0,0.22)`,
                }}
                className={`${pos} p-2.5 sm:p-3.5 border border-black/20 flex items-center justify-center relative`}
              >
                <div
                  style={{
                    boxShadow: 'inset 1.5px 1.5px 4px rgba(0,0,0,0.16), 0 2px 4px rgba(0,0,0,0.18)',
                  }}
                  className="w-full h-full rounded-xl bg-white/90 border border-white/80 grid grid-cols-2 grid-rows-2 place-items-center p-1.5 sm:p-2 gap-1.5"
                >
                  {[0, 1, 2, 3].map((slot) => (
                    <div
                      key={slot}
                      style={{
                        borderColor: palette.tokenFill[col],
                        background: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${palette.quadrantBg[col]}88 68%, ${palette.tokenFill[col]}44 100%)`,
                        boxShadow: 'inset 1px 1px 3px rgba(0,0,0,0.22), 0 1px 1px rgba(255,255,255,0.65)',
                      }}
                      className="w-5 h-5 sm:w-7 sm:h-7 rounded-full border-2"
                    />
                  ))}
                </div>
                <span className="absolute bottom-1 right-1.5 text-[8px] sm:text-[9px] font-mono font-bold uppercase tracking-wider text-black/55">
                  {activeColors.includes(col) ? COLOR_LABEL[col] : 'Closed'}
                </span>
              </div>
            ))}

            {/* Center Floral Rosette & Home Finish Pedestal */}
            <div
              style={{
                boxShadow: 'inset 0 0 14px rgba(251, 191, 36, 0.55), inset 1.5px 1.5px 0 rgba(255,255,255,0.55)',
              }}
              className="row-[7/10] col-[7/10] relative border border-black/25 overflow-hidden bg-white"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <polygon points="0,0 50,50 0,100" fill={palette.laneBg.green} />
                <polygon points="0,0 100,0 50,50" fill={palette.laneBg.yellow} />
                <polygon points="100,0 100,100 50,50" fill={palette.laneBg.blue} />
                <polygon points="0,100 100,100 50,50" fill={palette.laneBg.red} />
                {/* Inner Rim Glow & Sculpted Finish Crown */}
                <circle cx="50" cy="50" r="22" fill="rgba(251,191,36,0.25)" />
                <circle cx="50" cy="50" r="17" fill="#171717" stroke="#FBBF24" strokeWidth="2.5" />
                <circle cx="49" cy="49" r="9.5" fill="#FDE68A" />
                <circle cx="49" cy="49" r="4" fill="#9E1B24" />
              </svg>
            </div>

            {/* 52-Tile Track & Home Lanes */}
            {renderGridCells()}

            {/* Animated 2.5D Stylized Upright Pieces + Dynamic Ground Contact Shadows */}
            <div
              style={{ transformStyle: 'preserve-3d' }}
              className="absolute inset-0 pointer-events-none"
            >
              {tokensWithOffsets.map(({ token, row, col, stacked }) => {
                const isMovable = movableIds.includes(token.id) && !currentPlayer.isAI;
                const isHopping = hoppingTokenId === token.id;
                const fill = palette.tokenFill[token.color];
                const highlight = palette.tokenHighlight[token.color];
                const edge = palette.tokenEdge[token.color];
                const painterZ = Math.round(row * 8 + col * 5) + (isHopping ? 350 : isMovable ? 240 : 30);

                return (
                  <button
                    key={token.id}
                    type="button"
                    disabled={!isMovable}
                    onClick={() => executeTokenMove(token.id)}
                    aria-label={`${token.color} ${activePieceTheme} token`}
                    style={{
                      top: `${((row + 0.5) / 15) * 100}%`,
                      left: `${((col + 0.5) / 15) * 100}%`,
                      zIndex: painterZ,
                      transform: 'translate(-50%, -50%)',
                      transformStyle: 'preserve-3d',
                      pointerEvents: isMovable ? 'auto' : 'none',
                    }}
                    className={`absolute w-[7.8%] h-[7.8%] transition-[top,left] duration-150 ease-out flex items-center justify-center ${
                      isMovable ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Playable tile selection halo lying flat on the tile */}
                    {isMovable && (
                      <span
                        style={{ transform: 'translateZ(0.5px)' }}
                        className="absolute -inset-1.5 rounded-full border-2 border-amber-400 bg-amber-300/20 animate-ping"
                      />
                    )}

                    {/* Separate Dynamic Ground Contact Shadow (top-left light -> shadow down-right) */}
                    <span
                      key={`sh_${token.id}_${isHopping ? token.progress : 'idle'}`}
                      style={{
                        transform: 'translate3d(2px, 3px, 1px)',
                      }}
                      className={`absolute w-[84%] h-[58%] rounded-full bg-black/55 blur-[1.6px] ${
                        isHopping ? 'animate-ludo-shadow-hop' : ''
                      }`}
                    />

                    {/* Upright Billboarded 2.5D Piece (cancels board rotateX(46deg) rotateZ(-30deg)) */}
                    <span
                      style={{
                        transformOrigin: '50% 82%',
                        transform: `translateZ(3px) rotateZ(30deg) rotateX(-46deg) scale(${
                          stacked ? 0.84 : isMovable ? 1.18 : 1.02
                        })`,
                      }}
                      className="relative w-[135%] h-[135%] flex items-end justify-center pointer-events-none"
                    >
                      <span
                        key={`sp_${token.id}_${isHopping ? token.progress : 'idle'}`}
                        className={`w-full h-full flex items-end justify-center ${
                          isHopping ? 'animate-ludo-hop' : ''
                        }`}
                      >
                        <LudoPieceSprite
                          pieceTheme={activePieceTheme}
                          fill={fill}
                          highlight={highlight}
                          edge={edge}
                          isMovable={isMovable}
                          className="w-full h-full drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
                        />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Luxury Dice Dock, 2.5D Piece Theme Picker, Dice Skin Picker & Live Reactions */}
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 z-20">
        {/* Left: 2.5D Piece Silhouette Selector + Dice Skin & Mode Quick Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-black/50 p-1 rounded-xl border border-white/15 gap-1" role="group" aria-label="Piece Theme">
            {PIECE_THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  soundSystem.playUITap();
                  setActivePieceTheme(opt.id);
                  onChangePieceTheme?.(opt.id);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold uppercase ${
                  activePieceTheme === opt.id ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Dice Skin"
            value={activeDiceSkin}
            onChange={(e) => {
              soundSystem.playUITap();
              const nextSkin = e.target.value as DiceSkin;
              setActiveDiceSkin(nextSkin);
              onChangeDiceSkin?.(nextSkin);
            }}
            className="px-2.5 py-2 rounded-xl bg-black/60 border border-white/20 text-[11px] font-semibold text-white cursor-pointer"
          >
            <option value="royal_obsidian_gold">Obsidian &amp; Gold Dice</option>
            <option value="tri_color_lacquer">Tri-Color Lacquer Dice</option>
            <option value="pastel_classic">Pastel Classic Dice</option>
          </select>

          <button
            type="button"
            onClick={() => resetBoardMode(activeLudoMode)}
            title="Restart Match"
            className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
          >
            <RotateCcw className="w-4 h-4 text-[#9E1B24]" />
          </button>
        </div>

        {/* Center: 3D Tumbling Luxury Dice Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={currentPlayer.isAI || isRolling || hasRolled || isAnimatingMove}
            onClick={handleRollDice}
            className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center transition-all duration-300 ${
              currentPlayer.isAI || hasRolled || isAnimatingMove ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:scale-105 active:scale-95'
            }`}
            style={{
              background: diceStyle.faceBg,
              border: diceStyle.faceBorder,
              boxShadow: diceGlint
                ? `${diceStyle.glow}, 0 0 28px rgba(251, 191, 36, 0.9)`
                : diceStyle.glow,
              transform: isRolling ? 'rotate(340deg) scale(1.12)' : 'rotate(0deg) scale(1)',
            }}
          >
            {/* 3x3 Dice Pips Grid */}
            <div className="grid grid-cols-3 grid-rows-3 gap-1 w-9 h-9 sm:w-10 sm:h-10 p-0.5">
              {Array.from({ length: 9 }, (_, idx) => {
                const show = PIP_LAYOUTS[diceValue]?.includes(idx);
                return (
                  <span
                    key={idx}
                    style={{
                      backgroundColor: show ? diceStyle.pipColor : 'transparent',
                      boxShadow: show ? diceStyle.pipRing : 'none',
                    }}
                    className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full m-auto transition-transform ${
                      show ? 'scale-100' : 'scale-0'
                    }`}
                  />
                );
              })}
            </div>
            {diceGlint && (
              <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-neutral-950 text-[9px] font-black shadow-md animate-bounce">
                6!
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={currentPlayer.isAI || isRolling || hasRolled || isAnimatingMove}
            onClick={handleRollDice}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
              currentPlayer.isAI || isRolling || hasRolled || isAnimatingMove
                ? 'btn-emboss-disabled'
                : 'btn-emboss-gold'
            }`}
          >
            <Dices className="w-4 h-4" />
            <span>
              {isRolling ? 'Rolling...' : currentPlayer.isAI ? 'Bot Turn' : hasRolled ? 'Pick Token' : 'Roll Dice'}
            </span>
          </button>
        </div>

        {/* Right: Live Reaction Wheel Toggle */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              soundSystem.playUITap();
              setShowReactions((s) => !s);
            }}
            className="btn-emboss-crimson btn-emboss-sm px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <SmilePlus className="w-4 h-4" />
            <span className="hidden sm:inline">Emote</span>
          </button>

          {showReactions && (
            <div className="absolute bottom-12 right-0 w-56 p-2 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#191412] text-[#1F1A17] dark:text-[#F5EFE6] shadow-2xl grid grid-cols-2 gap-1.5 z-50">
              {REACTIONS.map((rx) => (
                <button
                  key={rx}
                  type="button"
                  onClick={() => triggerReaction(rx, playerDisplayName)}
                  className="btn-emboss-surface btn-emboss-sm px-2 py-1.5 rounded-xl text-[11px] font-bold text-left truncate"
                >
                  {rx}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAudioMixer && (
        <AudioMixerPopover
          onClose={() => setShowAudioMixer(false)}
          onAudioChange={(s) => setSoundMuted(s.muted)}
        />
      )}
    </div>
  );
};
