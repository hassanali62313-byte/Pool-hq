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

  useEffect(() => {
    setActiveBoardTheme(boardTheme);
  }, [boardTheme]);

  const currentColor = activeColors[turnIndex % activeColors.length];
  const currentPlayer = players[currentColor];
  const palette = LUDO_THEME_PALETTES[activeBoardTheme] || LUDO_THEME_PALETTES.modern_pastel;
  const isMarbleGold = Boolean(palette.isMarbleGold);
  const isRoyalCastle = Boolean(palette.isRoyalCastle);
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

        const laneOwnerColor: LudoColor =
          startArrowColor || (c === 7 && r >= 9 ? 'red' : r === 7 && c <= 5 ? 'green' : c === 7 && r <= 5 ? 'yellow' : 'blue');

        const cellBgStyle: React.CSSProperties = isMarbleGold
          ? isStar
            ? {
                background: 'linear-gradient(135deg, #F6DC8C 0%, #C89B34 52%, #9B711B 100%)',
                borderColor: '#7A5612',
              }
            : startArrowColor || isHomeLane
            ? {
                background: `linear-gradient(145deg, ${bg} 0%, ${palette.quadrantBg[laneOwnerColor]} 100%)`,
                borderColor: '#6E665A',
              }
            : {
                background: 'linear-gradient(135deg, #F9F7F4 0%, #ECE8E1 56%, #E2DDD5 100%)',
                borderColor: '#9A948C',
              }
          : isRoyalCastle
          ? startArrowColor || isHomeLane
            ? {
                background: `linear-gradient(145deg, ${bg} 0%, ${palette.quadrantBg[laneOwnerColor]} 100%)`,
                borderColor: '#B59247',
              }
            : {
                background: 'linear-gradient(135deg, #F8F1E1 0%, #ECE0C6 58%, #E1D2B1 100%)',
                borderColor: '#BFA97E',
              }
          : {
              backgroundColor: bg,
              borderColor: palette.cellBorder,
            };

        const tileShadow = isMarbleGold
          ? isStar
            ? 'inset 1.5px 1.5px 0 rgba(255,250,220,0.8), inset -1.5px -1.5px 2px rgba(92,62,8,0.45)'
            : startArrowColor || isHomeLane
            ? 'inset 1.5px 1.5px 0 rgba(255,255,255,0.4), inset -1.5px -1.5px 2.5px rgba(0,0,0,0.28)'
            : 'inset 1px 1px 0 rgba(255,255,255,0.75), inset -1px -1px 1.5px rgba(0,0,0,0.12)'
          : isRoyalCastle
          ? startArrowColor || isHomeLane
            ? 'inset 1.5px 1.5px 0 rgba(255,245,214,0.5), inset -1.5px -1.5px 2px rgba(0,0,0,0.26)'
            : 'inset 1px 1px 0 rgba(255,252,240,0.8), inset -1px -1px 1.5px rgba(132,108,68,0.22)'
          : isStar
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
              ...cellBgStyle,
              boxShadow: tileShadow,
            }}
            className="border-[0.5px] flex items-center justify-center relative overflow-hidden"
          >
            {isMarbleGold && !isStar && !startArrowColor && !isHomeLane && (
              <svg
                aria-hidden="true"
                viewBox="0 0 40 40"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
              >
                <path
                  d={(r + c) % 2 === 0 ? 'M-2 14 Q14 18 22 4 T42 26' : 'M6 -2 Q16 20 34 16 T38 42'}
                  fill="none"
                  stroke="#6B655D"
                  strokeWidth="0.9"
                />
                <path
                  d={(r + c) % 3 === 0 ? 'M-2 32 Q18 24 42 30' : 'M28 -2 Q22 14 10 42'}
                  fill="none"
                  stroke="#A69F95"
                  strokeWidth="0.55"
                />
              </svg>
            )}
            {isRoyalCastle && isStar ? (
              <span
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #F4D88A 0%, #B88A32 62%, #7D5916 100%)',
                  boxShadow:
                    'inset 1px 1px 2px rgba(255,248,220,0.75), inset -1px -1px 2px rgba(64,42,8,0.5), 0 0 0 1px rgba(139,98,26,0.65)',
                }}
                className="w-[74%] h-[74%] rounded-full flex items-center justify-center relative z-[1]"
              >
                <Star className="w-2.5 h-2.5 text-amber-50 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" />
              </span>
            ) : (
              isStar && (
                <Star
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] relative z-[1]"
                  style={{
                    color: palette.starColor,
                    fill: isMarbleGold ? 'rgba(255, 241, 184, 0.55)' : 'rgba(251, 191, 36, 0.32)',
                  }}
                />
              )
            )}
            {startArrowColor && (
              <Sparkles className="w-3 h-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] relative z-[1]" />
            )}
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
            <option value="black_marble_gold">Black Marble &amp; Gold</option>
            <option value="royal_castle">Royal Castle</option>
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
          className={`pointer-events-none absolute rounded-full blur-3xl ${
            isMarbleGold
              ? 'w-[620px] h-[620px] opacity-55 -translate-x-36 -translate-y-32'
              : isRoyalCastle
              ? 'w-[680px] h-[680px] opacity-50 -translate-x-32 -translate-y-28'
              : 'w-[520px] h-[520px] opacity-35 -translate-x-24 -translate-y-24'
          }`}
          style={{
            background: isMarbleGold
              ? 'radial-gradient(circle, rgba(255,214,142,0.5) 0%, rgba(196,144,62,0.18) 38%, transparent 72%)'
              : isRoyalCastle
              ? 'radial-gradient(circle, rgba(255,244,205,0.6) 0%, rgba(164,186,120,0.22) 45%, transparent 74%)'
              : 'radial-gradient(circle, rgba(255,238,204,0.45) 0%, transparent 70%)',
          }}
        />
        {isRoyalCastle && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
          >
            {/* Distant sunlit foliage & misty valley bokeh matching castle setting */}
            <div
              className="absolute -top-12 -left-16 w-72 h-72 rounded-full blur-3xl"
              style={{ background: 'radial-gradient(circle, #798B5A 0%, transparent 72%)' }}
            />
            <div
              className="absolute top-10 -right-12 w-64 h-80 rounded-full blur-3xl"
              style={{ background: 'radial-gradient(circle, #90A074 0%, transparent 70%)' }}
            />
            <div
              className="absolute bottom-0 right-16 w-20 h-44 blur-xl opacity-55"
              style={{ background: 'linear-gradient(180deg, rgba(220,242,248,0.65) 0%, transparent 100%)' }}
            />
          </div>
        )}
        {isMarbleGold && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-10 w-[340px] h-[520px] opacity-30 blur-2xl"
            style={{
              background:
                'linear-gradient(142deg, rgba(255,222,158,0.65) 0%, rgba(214,166,86,0.2) 45%, transparent 80%)',
              transform: 'rotate(-26deg)',
            }}
          />
        )}

        {/* Isometric Tilted & Extruded Solid Slab */}
        <div
          style={{
            backgroundColor: palette.frameBg,
            borderColor: palette.frameBorder,
            transform: 'rotateX(46deg) rotateZ(-30deg)',
            transformStyle: 'preserve-3d',
            boxShadow: isMarbleGold
              ? 'inset 0 0 0 2px #09090B, inset 0 0 0 3.5px #D4AF37, inset 2px 2px 0 rgba(255,236,179,0.75), inset -2px -2px 5px rgba(0,0,0,0.75)'
              : isRoyalCastle
              ? 'inset 0 0 0 2px #EFE5D1, inset 0 0 0 4px #A9823A, inset 2px 2px 0 rgba(255,248,224,0.85), inset -2px -2px 6px rgba(68,54,32,0.5)'
              : `inset 2px 2px 0 ${palette.bevelHighlight}, inset -2px -2px 4px rgba(0,0,0,0.45)`,
          }}
          className={`relative w-[min(67vw,350px)] sm:w-[min(62vw,425px)] aspect-square rounded-[22px] border-2 overflow-visible ${
            isMarbleGold || isRoyalCastle ? 'p-4 sm:p-5' : 'p-2.5 sm:p-3.5'
          }`}
        >
          {/* Nero Marquina Black Marble Veining Overlay on Optional Board Frame */}
          {isMarbleGold && (
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full rounded-[20px] overflow-hidden opacity-85"
            >
              <defs>
                <linearGradient id="ludoGoldVein" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F8E3A3" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#B88E38" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.55" />
                </linearGradient>
              </defs>
              {/* Glossy obsidian diagonal sheen */}
              <rect x="0" y="0" width="400" height="400" fill="#09090B" />
              {/* Organic calcite & gold veins along all 4 outer border edges */}
              <path d="M0 34 Q42 18 76 4 T140 16" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="1.2" />
              <path d="M10 12 Q60 22 108 6 T220 14" fill="none" stroke="url(#ludoGoldVein)" strokeWidth="0.9" />
              <path d="M260 4 Q312 18 358 10 T400 42" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.1" />
              <path d="M18 110 Q8 164 22 214 T6 310" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" />
              <path d="M6 250 Q24 295 10 345 T48 396" fill="none" stroke="url(#ludoGoldVein)" strokeWidth="0.9" />
              <path d="M388 92 Q374 150 392 204 T382 318" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="1.1" />
              <path d="M88 388 Q144 374 198 394 T310 384" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" />
              <path d="M170 396 Q240 378 302 392 T392 362" fill="none" stroke="url(#ludoGoldVein)" strokeWidth="0.95" />
              <path d="M0 368 Q18 386 64 398" fill="none" stroke="rgba(255,255,255,0.48)" strokeWidth="1.1" />
              <path d="M352 0 Q382 22 398 70" fill="none" stroke="url(#ludoGoldVein)" strokeWidth="1.0" />
            </svg>
          )}

          {/* Carved Sandstone Balustrade Frame & Mossy Accents for Optional Castle Board */}
          {isRoyalCastle && (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 400 400"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full rounded-[20px] overflow-hidden"
              >
                <defs>
                  <linearGradient id="castleStone" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#EFE5CF" />
                    <stop offset="50%" stopColor="#D2C09C" />
                    <stop offset="100%" stopColor="#A69370" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="400" height="400" fill="url(#castleStone)" />
                {/* Carved parapet joints & gilded border railing */}
                <rect
                  x="6"
                  y="6"
                  width="388"
                  height="388"
                  rx="14"
                  fill="none"
                  stroke="#9C7834"
                  strokeWidth="2.5"
                  strokeDasharray="16 6"
                />
                <rect x="13" y="13" width="374" height="374" rx="10" fill="none" stroke="#F8F0DC" strokeWidth="1.4" />
                {/* Corner mossy garden foliage tufts */}
                <circle cx="24" cy="24" r="9" fill="#3D5A35" opacity="0.7" />
                <circle cx="376" cy="24" r="8" fill="#46673B" opacity="0.7" />
                <circle cx="24" cy="376" r="8" fill="#385431" opacity="0.7" />
                <circle cx="376" cy="376" r="9" fill="#3B5733" opacity="0.7" />
                <circle cx="200" cy="12" r="7" fill="#4E7041" opacity="0.65" />
              </svg>

              {/* 8 Upright 2.5D Domed Sandstone Castle Turrets along outer bastions */}
              {[
                { pos: '-top-2 -left-2', dome: '#157042', size: 'w-7 h-9 sm:w-9 sm:h-11' },
                { pos: '-top-2 -right-2', dome: '#C9901A', size: 'w-7 h-9 sm:w-9 sm:h-11' },
                { pos: '-bottom-2 -left-2', dome: '#9B1A1F', size: 'w-7 h-9 sm:w-9 sm:h-11' },
                { pos: '-bottom-2 -right-2', dome: '#164A8A', size: 'w-7 h-9 sm:w-9 sm:h-11' },
                { pos: '-top-2.5 left-1/2 -translate-x-1/2', dome: '#D6B878', size: 'w-5 h-7 sm:w-6 sm:h-8' },
                { pos: '-bottom-2.5 left-1/2 -translate-x-1/2', dome: '#D6B878', size: 'w-5 h-7 sm:w-6 sm:h-8' },
                { pos: 'top-1/2 -left-2.5 -translate-y-1/2', dome: '#D6B878', size: 'w-5 h-7 sm:w-6 sm:h-8' },
                { pos: 'top-1/2 -right-2.5 -translate-y-1/2', dome: '#D6B878', size: 'w-5 h-7 sm:w-6 sm:h-8' },
              ].map((turret, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  style={{
                    transformOrigin: '50% 88%',
                    transform: 'translateZ(6px) rotateZ(30deg) rotateX(-46deg)',
                  }}
                  className={`pointer-events-none absolute ${turret.pos} ${turret.size} z-[4] flex items-end justify-center drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]`}
                >
                  <svg viewBox="0 0 40 54" className="w-full h-full">
                    {/* Finial spire */}
                    <line x1="20" y1="2" x2="20" y2="10" stroke="#D4AF37" strokeWidth="2.2" strokeLinecap="round" />
                    <circle cx="20" cy="4" r="2.2" fill="#F8E29A" />
                    {/* Faceted Palace Dome */}
                    <path
                      d="M8 22 C8 11, 32 11, 32 22 Z"
                      fill={turret.dome}
                      stroke="#E9CF84"
                      strokeWidth="1.5"
                    />
                    <path d="M12 21 C12 13, 18 11, 20 11 C17 15, 16 18, 16 21 Z" fill="rgba(255,255,255,0.28)" />
                    {/* Carved Sandstone Cornice */}
                    <rect x="6" y="22" width="28" height="4" rx="1" fill="#F3E9D4" stroke="#9C7834" strokeWidth="1" />
                    {/* Arched Pavilion Body */}
                    <rect x="9" y="26" width="22" height="20" fill="#E3D4B6" stroke="#8C744E" strokeWidth="1.2" />
                    <path d="M15 46 L15 34 A5 5 0 0 1 25 34 L25 46 Z" fill="#4B3E2E" />
                    {/* Base Plinth */}
                    <rect x="6" y="46" width="28" height="6" rx="1.5" fill="#C9B794" stroke="#786342" strokeWidth="1" />
                  </svg>
                </div>
              ))}
            </>
          )}

          {/* Cast Ground Drop Shadow (shifted bottom-right from top-left light source) */}
          <div
            aria-hidden="true"
            style={{
              transform: isRoyalCastle ? 'translate3d(20px, 28px, -36px)' : 'translate3d(18px, 24px, -28px)',
            }}
            className="pointer-events-none absolute inset-0 rounded-[24px] bg-black/75 blur-xl"
          />

          {/* Recessed Dark Plinth Backing */}
          <div
            aria-hidden="true"
            style={{
              backgroundColor: palette.bevelRightBg,
              transform: isRoyalCastle ? 'translateZ(-28px)' : 'translateZ(-20px)',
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
              height: isRoyalCastle ? '30px' : '20px',
              transformOrigin: '50% 0%',
              transform: 'rotateX(-90deg)',
              background: isMarbleGold
                ? 'linear-gradient(180deg, #1E1D21 0%, #09090B 28%, #D4AF37 32%, #9B7420 40%, #09090B 44%, #0B0B0D 100%)'
                : isRoyalCastle
                ? 'linear-gradient(180deg, #E7DAC0 0%, #C7B38C 22%, #9B7834 26%, #6C6659 38%, #474D43 68%, #2C332B 100%)'
                : `linear-gradient(180deg, ${palette.bevelLeftBg} 0%, ${palette.bevelRightBg} 100%)`,
              boxShadow: `inset 0 2px 0 ${palette.bevelHighlight}`,
            }}
            className="pointer-events-none absolute rounded-b-md overflow-hidden"
          >
            {isRoyalCastle && (
              <>
                {/* Cascading cliffside waterfall ribbons */}
                <span
                  className="absolute top-[28%] left-[18%] w-3.5 bottom-0 opacity-85"
                  style={{
                    background: 'linear-gradient(180deg, #F0FCFF 0%, #98D6E8 45%, rgba(255,255,255,0.4) 100%)',
                  }}
                />
                <span
                  className="absolute top-[28%] right-[16%] w-2.5 bottom-0 opacity-75"
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #A9DFEE 50%, rgba(255,255,255,0.25) 100%)',
                  }}
                />
                {/* Stone bridge archway in center of fortress cliff wall */}
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-5 rounded-t-full bg-[#1C211C] border-t-2 border-x-2 border-[#BFA87E]" />
                {/* Moss tufts */}
                <span className="absolute top-[22%] left-[8%] w-6 h-2 rounded-full bg-[#4A6B3E]/85" />
                <span className="absolute top-[22%] right-[30%] w-8 h-2 rounded-full bg-[#3F5C35]/85" />
              </>
            )}
          </div>

          {/* Extruded Front-Right Bevel Wall (right board edge in deeper shadow) */}
          <div
            aria-hidden="true"
            style={{
              left: '100%',
              top: '10px',
              bottom: '10px',
              width: isRoyalCastle ? '30px' : '20px',
              transformOrigin: '0% 50%',
              transform: 'rotateY(90deg)',
              background: isMarbleGold
                ? 'linear-gradient(90deg, #1A191C 0%, #08080A 28%, #B89032 32%, #7D5C16 40%, #070709 44%, #040405 100%)'
                : isRoyalCastle
                ? 'linear-gradient(90deg, #C7B38C 0%, #A18F6C 22%, #7D5D24 26%, #4A4D43 44%, #2F342D 76%, #1D221D 100%)'
                : `linear-gradient(90deg, ${palette.bevelRightBg} 0%, #050506 100%)`,
              boxShadow: 'inset 2px 0 3px rgba(0,0,0,0.45)',
            }}
            className="pointer-events-none absolute rounded-r-md overflow-hidden"
          >
            {isRoyalCastle && (
              <span
                className="absolute left-[28%] top-[24%] h-3.5 right-0 opacity-80"
                style={{
                  background: 'linear-gradient(90deg, #E8FAFF 0%, #86C5DA 55%, rgba(255,255,255,0.25) 100%)',
                }}
              />
            )}
          </div>

          {/* Inner Double-Gold Inlay Trim Frame around the 15x15 Playfield */}
          {isMarbleGold && (
            <div
              aria-hidden="true"
              style={{
                boxShadow: '0 0 0 2px #09090B, 0 0 0 4px #D4AF37, 0 0 12px rgba(212,175,55,0.35)',
              }}
              className="pointer-events-none absolute inset-[14px] sm:inset-[18px] rounded-[6px]"
            />
          )}
          {isRoyalCastle && (
            <div
              aria-hidden="true"
              style={{
                boxShadow: '0 0 0 2px #F5EBD4, 0 0 0 4px #A9823A, 0 0 12px rgba(169,130,58,0.4)',
              }}
              className="pointer-events-none absolute inset-[14px] sm:inset-[18px] rounded-[6px]"
            />
          )}

          {/* 15x15 Playable Surface Plane */}
          <div
            style={{
              backgroundColor: palette.boardBg,
              transformStyle: 'preserve-3d',
            }}
            className={`relative w-full h-full grid grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] shadow-inner overflow-visible ${
              isMarbleGold || isRoyalCastle ? 'rounded-[4px] ring-1 ring-[#C9A24B]' : 'rounded-xl'
            }`}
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
                  background: isMarbleGold
                    ? `radial-gradient(circle at 28% 24%, ${palette.laneBg[col]} 0%, ${palette.quadrantBg[col]} 68%, ${palette.tokenEdge[col]} 100%)`
                    : isRoyalCastle
                    ? `linear-gradient(145deg, ${palette.laneBg[col]} 0%, ${palette.quadrantBg[col]} 70%, ${palette.tokenEdge[col]} 100%)`
                    : palette.quadrantBg[col],
                  borderColor: isMarbleGold || isRoyalCastle ? '#C9A24B' : palette.frameBg,
                  boxShadow: isMarbleGold
                    ? 'inset 2px 2px 0 rgba(255,244,210,0.4), inset -2px -2px 6px rgba(0,0,0,0.42)'
                    : isRoyalCastle
                    ? 'inset 0 0 0 3px #E8DAC0, inset 0 0 0 5px #A9823A, inset 2px 2px 6px rgba(0,0,0,0.38)'
                    : `inset 2px 2px 0 rgba(255,255,255,0.45), inset 0 0 18px ${palette.tokenFill[col]}38, inset -2px -2px 4px rgba(0,0,0,0.22)`,
                }}
                className={`${pos} border relative overflow-hidden ${
                  isMarbleGold || isRoyalCastle
                    ? 'p-2 sm:p-3 flex items-center justify-center'
                    : 'p-2.5 sm:p-3.5 border-black/20 flex items-center justify-center'
                }`}
              >
                {isMarbleGold ? (
                  <>
                    {/* Subtle marble sheen inside yard */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 120 120"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
                    >
                      <path d="M-4 32 Q36 22 62 56 T126 84" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
                      <path d="M18 -4 Q48 44 20 82 T68 124" fill="none" stroke="#FFE9A8" strokeWidth="0.9" />
                    </svg>
                    {/* 4 Recessed Circular Gold-Rimmed Sockets directly on the colored marble */}
                    <div className="relative w-full h-full grid grid-cols-2 grid-rows-2 place-items-center p-1 sm:p-1.5 gap-1">
                      {[0, 1, 2, 3].map((slot) => (
                        <div
                          key={slot}
                          style={{
                            background: `radial-gradient(circle at 68% 68%, ${palette.laneBg[col]} 0%, ${palette.quadrantBg[col]} 48%, ${palette.tokenEdge[col]} 100%)`,
                            borderColor: '#E5BE61',
                            boxShadow:
                              'inset 2px 3px 6px rgba(0,0,0,0.58), inset -1px -1px 2px rgba(255,232,163,0.45), 0 0 0 1.5px rgba(8,8,10,0.45), 0 1px 2px rgba(255,235,175,0.4)',
                          }}
                          className="w-7 h-7 sm:w-9 sm:h-9 rounded-full border-[1.75px]"
                        />
                      ))}
                    </div>
                  </>
                ) : isRoyalCastle ? (
                  <div className="relative w-full h-full grid grid-cols-2 grid-rows-2 place-items-center p-1.5 sm:p-2 gap-1.5">
                    {[0, 1, 2, 3].map((slot) => (
                      <div
                        key={slot}
                        style={{
                          background: `radial-gradient(circle at 32% 28%, rgba(255,248,225,0.3) 0%, ${palette.quadrantBg[col]} 60%, ${palette.tokenEdge[col]} 100%)`,
                          borderColor: '#E8CA7A',
                          boxShadow:
                            'inset 1.5px 1.5px 4px rgba(0,0,0,0.42), 0 0 0 2px #EFE4CC, 0 2px 4px rgba(0,0,0,0.35)',
                        }}
                        className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg border-[1.5px] rotate-45"
                      />
                    ))}
                  </div>
                ) : (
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
                )}
                <span
                  className={`absolute bottom-1 right-1.5 text-[8px] sm:text-[9px] font-mono font-bold uppercase tracking-wider ${
                    isMarbleGold || isRoyalCastle
                      ? 'text-amber-100/80 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]'
                      : 'text-black/55'
                  }`}
                >
                  {activeColors.includes(col) ? COLOR_LABEL[col] : 'Closed'}
                </span>
              </div>
            ))}

            {/* Center Floral Rosette / Stepped Gemstone Castle Pyramid */}
            <div
              style={{
                boxShadow: isMarbleGold
                  ? 'inset 0 0 0 1.5px #E5BE61, inset 0 0 16px rgba(0,0,0,0.35)'
                  : isRoyalCastle
                  ? '0 0 0 2px #E8DAC0, 0 0 0 4px #A9823A, 0 6px 14px rgba(0,0,0,0.45)'
                  : 'inset 0 0 14px rgba(251, 191, 36, 0.55), inset 1.5px 1.5px 0 rgba(255,255,255,0.55)',
              }}
              className={`row-[7/10] col-[7/10] relative overflow-visible bg-white ${
                isMarbleGold || isRoyalCastle ? 'border border-[#C9A24B]' : 'border border-black/25'
              }`}
            >
              {isRoyalCastle ? (
                <div className="relative w-full h-full bg-[#E6D7BA] flex items-center justify-center">
                  {/* Stepped Sandstone Dais Base */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'repeating-linear-gradient(0deg, rgba(169,130,58,0.28) 0 1px, transparent 1px 6px), repeating-linear-gradient(90deg, rgba(169,130,58,0.28) 0 1px, transparent 1px 6px)',
                    }}
                  />
                  {/* Faceted 4-Color Gemstone Pyramid floating above center */}
                  <svg
                    viewBox="0 0 100 100"
                    style={{
                      transform: 'translateZ(4px)',
                    }}
                    className="relative w-[94%] h-[94%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]"
                  >
                    <defs>
                      <linearGradient id="pyrGreen" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#35B873" />
                        <stop offset="100%" stopColor="#094D2A" />
                      </linearGradient>
                      <linearGradient id="pyrYellow" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FCE07A" />
                        <stop offset="100%" stopColor="#A66E0E" />
                      </linearGradient>
                      <linearGradient id="pyrBlue" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#4F8CF0" />
                        <stop offset="100%" stopColor="#0C2E6E" />
                      </linearGradient>
                      <linearGradient id="pyrRed" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#E84F55" />
                        <stop offset="100%" stopColor="#690B0E" />
                      </linearGradient>
                    </defs>
                    {/* Outer gold stepped terrace frame */}
                    <rect x="2" y="2" width="96" height="96" fill="#D5BE92" stroke="#9E772E" strokeWidth="3" />
                    <rect x="8" y="8" width="84" height="84" fill="#EFE4CC" stroke="#B88E38" strokeWidth="2" />
                    {/* Faceted crystal pyramid faces */}
                    <polygon points="10,10 50,50 10,90" fill="url(#pyrGreen)" stroke="#F6DC8C" strokeWidth="2" />
                    <polygon points="10,10 90,10 50,50" fill="url(#pyrYellow)" stroke="#F6DC8C" strokeWidth="2" />
                    <polygon points="90,10 90,90 50,50" fill="url(#pyrBlue)" stroke="#F6DC8C" strokeWidth="2" />
                    <polygon points="10,90 90,90 50,50" fill="url(#pyrRed)" stroke="#F6DC8C" strokeWidth="2" />
                    {/* Crisp golden ridge lines */}
                    <line x1="10" y1="10" x2="90" y2="90" stroke="#FCE8A4" strokeWidth="1.6" />
                    <line x1="90" y1="10" x2="10" y2="90" stroke="#FCE8A4" strokeWidth="1.6" />
                    {/* Sunlit apex finial cap */}
                    <polygon points="50,36 60,50 50,64 40,50" fill="rgba(255,232,163,0.35)" />
                    <circle cx="50" cy="50" r="8" fill="#E8C262" stroke="#7A5612" strokeWidth="1.6" />
                    <circle cx="48.5" cy="48.5" r="3" fill="#FFF7D6" />
                  </svg>
                </div>
              ) : (
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <polygon
                    points="0,0 50,50 0,100"
                    fill={palette.laneBg.green}
                    stroke={isMarbleGold ? '#E5BE61' : 'none'}
                    strokeWidth={isMarbleGold ? '1.8' : '0'}
                  />
                  <polygon
                    points="0,0 100,0 50,50"
                    fill={palette.laneBg.yellow}
                    stroke={isMarbleGold ? '#E5BE61' : 'none'}
                    strokeWidth={isMarbleGold ? '1.8' : '0'}
                  />
                  <polygon
                    points="100,0 100,100 50,50"
                    fill={palette.laneBg.blue}
                    stroke={isMarbleGold ? '#E5BE61' : 'none'}
                    strokeWidth={isMarbleGold ? '1.8' : '0'}
                  />
                  <polygon
                    points="0,100 100,100 50,50"
                    fill={palette.laneBg.red}
                    stroke={isMarbleGold ? '#E5BE61' : 'none'}
                    strokeWidth={isMarbleGold ? '1.8' : '0'}
                  />
                  {isMarbleGold ? (
                    <>
                      {/* Crisp diagonal gold inlay lines matching reference marble center */}
                      <line x1="0" y1="0" x2="100" y2="100" stroke="#F6DC8C" strokeWidth="1.2" />
                      <line x1="100" y1="0" x2="0" y2="100" stroke="#F6DC8C" strokeWidth="1.2" />
                      <rect
                        x="1"
                        y="1"
                        width="98"
                        height="98"
                        fill="none"
                        stroke="#E5BE61"
                        strokeWidth="2.4"
                      />
                      <circle cx="50" cy="50" r="6.5" fill="#F6DC8C" stroke="#7A5612" strokeWidth="1.4" />
                    </>
                  ) : (
                    <>
                      {/* Inner Rim Glow & Sculpted Finish Crown */}
                      <circle cx="50" cy="50" r="22" fill="rgba(251,191,36,0.25)" />
                      <circle cx="50" cy="50" r="17" fill="#171717" stroke="#FBBF24" strokeWidth="2.5" />
                      <circle cx="49" cy="49" r="9.5" fill="#FDE68A" />
                      <circle cx="49" cy="49" r="4" fill="#9E1B24" />
                    </>
                  )}
                </svg>
              )}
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
