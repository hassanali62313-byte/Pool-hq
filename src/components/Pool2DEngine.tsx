import React, { useEffect, useRef, useState, useCallback } from 'react';
import { AIDifficulty, Ball, GameCategory, GameMode, MatchSummaryData, Player, SnookerPhase, TableConfig, TrickShot } from '../types';
import {
  TABLE_WIDTH,
  TABLE_HEIGHT,
  RAIL_SIZE,
  POCKETS,
  BALL_COLORS,
  createInitialRack,
  updatePhysics,
  calculateAimTrajectory,
  computeSmartAIShot,
  clampCueBallPosition,
  findSafeCueBallSpot,
  getBallColor,
  AimTrajectory,
} from '../utils/physics';
import {
  SNOOKER_BALL_RADIUS,
  SNOOKER_BAULK_X,
  SNOOKER_CENTER_Y,
  SNOOKER_D_RADIUS,
  SNOOKER_SPOTS,
  SNOOKER_COLORS_ASC,
  createInitialSnookerRack,
  clampSnookerCueBallInD,
  findSafeSnookerDSpot,
  findSnookerRespotPosition,
  computeSnookerPointsRemaining,
  computeSnookerAIShot,
  evaluateSnookerTurn,
  getPhaseLabel,
  getSnookerBallLabel,
} from '../utils/snooker';
import { soundSystem } from '../utils/audio';
import {
  ArrowLeft,
  Target,
  Volume2,
  VolumeX,
  ShieldAlert,
  Sparkles,
  Maximize2,
  Minimize2,
  RotateCw,
  Zap,
  Compass,
  Hand,
  Sun,
  Moon,
  Flag,
  Sliders,
} from 'lucide-react';
import { AudioMixerPopover } from './AudioMixerPopover';

interface Pool2DEngineProps {
  gameCategory?: GameCategory;
  mode: GameMode;
  config: TableConfig;
  selectedArena?: string;
  initialDifficulty?: AIDifficulty;
  autoStart?: boolean;
  roomId?: string;
  roomName?: string;
  playerDisplayName?: string;
  defaultAimAssist?: boolean;
  xpMultiplier?: number;
  winBonusCoins?: number;
  prizePool?: number;
  winStreak?: number;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onReturnToLobby: () => void;
  onGameOver: (summary: MatchSummaryData) => void;
  selectedTrick?: TrickShot | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
}

export const Pool2DEngine: React.FC<Pool2DEngineProps> = ({
  gameCategory = 'pool_8ball',
  mode,
  config,
  selectedArena = 'pk',
  initialDifficulty = 'pro',
  autoStart = true,
  roomId = 'starter_table',
  roomName,
  playerDisplayName = 'Player 1',
  defaultAimAssist = true,
  xpMultiplier = 1,
  winBonusCoins = 0,
  prizePool = 100,
  winStreak = 0,
  theme = 'light',
  onToggleTheme,
  onReturnToLobby,
  onGameOver,
  selectedTrick,
}) => {
  const isSnooker = gameCategory === 'snooker';
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const feltPatternRef = useRef<CanvasPattern | null>(null);

  const arenaInfo = React.useMemo(() => {
    const defaults: Record<string, { country: string; flag: string; name: string; opponentFlag: string }> = {
      pk: { country: 'Pakistan', flag: '🇵🇰', name: 'Lahore Royal Billiards Club', opponentFlag: '🇦🇪' },
      uae: { country: 'United Arab Emirates', flag: '🇦🇪', name: 'Dubai Burj Al Arab Lounge', opponentFlag: '🇬🇧' },
      uk: { country: 'United Kingdom', flag: '🇬🇧', name: 'London Westminster Club', opponentFlag: '🇯🇵' },
      jp: { country: 'Japan', flag: '🇯🇵', name: 'Tokyo Midnight Arena', opponentFlag: '🇺🇸' },
    };
    return defaults[selectedArena] || defaults.pk;
  }, [selectedArena]);

  const diffLabel = (d: AIDifficulty) => (d === 'casual' ? 'Casual' : d === 'master' ? 'Master' : 'Pro');
  const defaultP2 =
    mode === 'AI' ? `AI (${diffLabel(initialDifficulty)})` : mode === 'PRACTICE' ? 'Solo Practice' : 'Player 2';

  const [isSetupDone, setIsSetupDone] = useState<boolean>(autoStart);
  const [p1Name, setP1Name] = useState<string>(playerDisplayName);
  const [p2Name, setP2Name] = useState<string>(defaultP2);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>(initialDifficulty);
  const [lightingMode, setLightingMode] = useState<'classic' | 'neon' | 'spotlight'>('classic');
  const [aimAssist, setAimAssist] = useState<boolean>(defaultAimAssist);
  const [isFullscreenLandscape, setIsFullscreenLandscape] = useState<boolean>(false);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));
  const [soundMuted, setSoundMuted] = useState<boolean>(!soundSystem.isEnabled());
  const [showAudioMixer, setShowAudioMixer] = useState<boolean>(false);

  const [balls, setBalls] = useState<Ball[]>(() => {
    if (!autoStart) return [];
    if (gameCategory === 'snooker') return createInitialSnookerRack();
    return mode !== 'TRICKS' ? createInitialRack(config.ballSet || 'classic') : [];
  });

  // Full Snooker state (WPBSA Rules)
  const [snookerPhase, setSnookerPhase] = useState<SnookerPhase>('RED');
  const [snookerFinalColor, setSnookerFinalColor] = useState<number>(2);
  const [p1Break, setP1Break] = useState<number>(0);
  const [p2Break, setP2Break] = useState<number>(0);
  const [bestSnookerBreak, setBestSnookerBreak] = useState<number>(0);
  const [foulChoiceFor, setFoulChoiceFor] = useState<1 | 2 | null>(null);

  const [player1, setPlayer1] = useState<
    Player & { pocketedBalls: Ball[]; fouls: number; wins: number; streak: number }
  >({
    name: playerDisplayName,
    type: 'unassigned',
    score: 0,
    pocketedBalls: [],
    fouls: 0,
    wins: 0,
    streak: winStreak,
  });

  const [player2, setPlayer2] = useState<
    Player & { pocketedBalls: Ball[]; fouls: number; wins: number; streak: number }
  >({
    name: defaultP2,
    type: 'unassigned',
    score: 0,
    pocketedBalls: [],
    fouls: 0,
    wins: 0,
    streak: 0,
  });

  const [currentTurn, setCurrentTurn] = useState<1 | 2>(1);
  const [ballInHandFor, setBallInHandFor] = useState<1 | 2 | null>(gameCategory === 'snooker' ? 1 : null);
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [powerPercent, setPowerPercent] = useState<number>(0);
  const [spinX, setSpinX] = useState<number>(0);
  const [spinY, setSpinY] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string>(
    gameCategory === 'snooker'
      ? `Full Snooker · Place cue ball in D & break on Reds.`
      : mode === 'PRACTICE'
      ? `Practice Table · Warm up your aim & spin.`
      : roomName
      ? `${roomName} · ${playerDisplayName} to break.`
      : `Break the rack. ${playerDisplayName} to strike.`
  );
  const [foulAlert, setFoulAlert] = useState<string | null>(null);
  const [shotCallout, setShotCallout] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isPowerDragging, setIsPowerDragging] = useState<boolean>(false);
  const [isHoldCharging, setIsHoldCharging] = useState<boolean>(false);
  const [isSpinDragging, setIsSpinDragging] = useState<boolean>(false);
  const [isShotActive, setIsShotActive] = useState<boolean>(false);

  // Synced high-fps refs
  const ballsRef = useRef<Ball[]>(balls);
  const player1Ref = useRef(player1);
  const player2Ref = useRef(player2);
  const aimAngleRef = useRef<number>(0);
  const powerPercentRef = useRef<number>(0);
  const spinXRef = useRef<number>(0);
  const spinYRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const isPlacingCueBallRef = useRef<boolean>(false);
  const isPowerDraggingRef = useRef<boolean>(false);
  const isHoldChargingRef = useRef<boolean>(false);
  const chargeAnimRef = useRef<number | null>(null);
  const holdStartTimeRef = useRef<number>(0);
  const lightingModeRef = useRef<'classic' | 'neon' | 'spotlight'>('classic');
  const aimAssistRef = useRef<boolean>(defaultAimAssist);
  const configRef = useRef<TableConfig>(config);
  const currentTurnRef = useRef<1 | 2>(1);
  const ballInHandRef = useRef<1 | 2 | null>(gameCategory === 'snooker' ? 1 : null);
  const modeRef = useRef<GameMode>(mode);
  const snookerPhaseRef = useRef<SnookerPhase>('RED');
  const snookerFinalColorRef = useRef<number>(2);
  const p1BreakRef = useRef<number>(0);
  const p2BreakRef = useRef<number>(0);
  const bestSnookerBreakRef = useRef<number>(0);
  const foulChoiceForRef = useRef<1 | 2 | null>(null);
  const isBallMovingRef = useRef<boolean>(false);
  const turnCommittedRef = useRef<boolean>(false);
  const matchEndedRef = useRef<boolean>(false);
  const wasNativeFullscreenRef = useRef<boolean>(false);

  // Official 8-Ball / Snooker rule & analytics tracking refs
  const isBreakShotRef = useRef<boolean>(true);
  const shotWasBreakRef = useRef<boolean>(false);
  const firstHitBallRef = useRef<Ball | null>(null);
  const turnPocketedBallsRef = useRef<Ball[]>([]);
  const scratchedThisTurnRef = useRef<boolean>(false);
  const eightBallPocketedThisTurnRef = useRef<boolean>(false);
  const ballCushionCountRef = useRef<Record<number, number>>({});
  const shotStartTimeRef = useRef<number>(0);

  // Match stats for Summary Card & Daily Challenges
  const matchStatsRef = useRef({
    p1BallsPotted: 0,
    p1SolidsPotted: 0,
    p1StripesPotted: 0,
    p1Combos: 0,
    p1BankShots: 0,
    p1Fouls: 0,
  });

  // Visual juice refs
  const isStrikingRef = useRef<boolean>(false);
  const strikeProgressRef = useRef<number>(0);
  const strikePowerPercentRef = useRef<number>(55);
  const particlesRef = useRef<Particle[]>([]);
  const calloutsRef = useRef<FloatingCallout[]>([]);
  const pocketShakeRef = useRef<Record<number, number>>({});
  const powerGlowRef = useRef<number>(0);
  const celebrationGlowRef = useRef<number>(0);

  // CSS rotation fallback triggers when expanded mode is active on a portrait viewport
  const isCssRotated = isFullscreenLandscape && viewportSize.height > viewportSize.width;
  const isCssRotatedRef = useRef<boolean>(false);
  isCssRotatedRef.current = isCssRotated;

  // Sync React state -> refs
  useEffect(() => { ballsRef.current = balls; }, [balls]);
  useEffect(() => { player1Ref.current = player1; }, [player1]);
  useEffect(() => { player2Ref.current = player2; }, [player2]);
  useEffect(() => { aimAngleRef.current = aimAngle; }, [aimAngle]);
  useEffect(() => { powerPercentRef.current = powerPercent; }, [powerPercent]);
  useEffect(() => { spinXRef.current = spinX; }, [spinX]);
  useEffect(() => { spinYRef.current = spinY; }, [spinY]);
  useEffect(() => { isDraggingRef.current = isDragging; }, [isDragging]);
  useEffect(() => { isPowerDraggingRef.current = isPowerDragging; }, [isPowerDragging]);
  useEffect(() => { isHoldChargingRef.current = isHoldCharging; }, [isHoldCharging]);
  useEffect(() => { lightingModeRef.current = lightingMode; }, [lightingMode]);
  useEffect(() => { aimAssistRef.current = aimAssist; }, [aimAssist]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { currentTurnRef.current = currentTurn; }, [currentTurn]);
  useEffect(() => { ballInHandRef.current = ballInHandFor; }, [ballInHandFor]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { snookerPhaseRef.current = snookerPhase; }, [snookerPhase]);
  useEffect(() => { snookerFinalColorRef.current = snookerFinalColor; }, [snookerFinalColor]);
  useEffect(() => { p1BreakRef.current = p1Break; }, [p1Break]);
  useEffect(() => { p2BreakRef.current = p2Break; }, [p2Break]);
  useEffect(() => { bestSnookerBreakRef.current = bestSnookerBreak; }, [bestSnookerBreak]);
  useEffect(() => { foulChoiceForRef.current = foulChoiceFor; }, [foulChoiceFor]);

  const spawnCallout = useCallback((text: string, x: number, y: number, color = '#FBBF24') => {
    calloutsRef.current.push({ text, x, y: Math.max(RAIL_SIZE + 25, y), life: 1.0, color });
    setShotCallout(text);
    setTimeout(() => {
      setShotCallout((curr) => (curr === text ? null : curr));
    }, 2000);
  }, []);

  const getFullscreenElement = () => {
    if (typeof document === 'undefined') return null;
    const doc = document as any;
    return (
      document.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement ||
      null
    );
  };

  useEffect(() => {
    const syncViewport = () => {
      if (typeof window !== 'undefined') {
        setViewportSize({ width: window.innerWidth, height: window.innerHeight });
      }
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    const handleFSChange = () => {
      const fsEl = getFullscreenElement();
      if (fsEl) {
        wasNativeFullscreenRef.current = true;
        setIsFullscreenLandscape(true);
      } else if (wasNativeFullscreenRef.current) {
        wasNativeFullscreenRef.current = false;
        setIsFullscreenLandscape(false);
        try {
          if (screen.orientation && 'unlock' in screen.orientation) {
            (screen.orientation as any).unlock();
          }
        } catch {}
      }
      syncViewport();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenLandscape && !getFullscreenElement()) {
        setIsFullscreenLandscape(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    document.addEventListener('mozfullscreenchange', handleFSChange);
    document.addEventListener('MSFullscreenChange', handleFSChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
      document.removeEventListener('mozfullscreenchange', handleFSChange);
      document.removeEventListener('MSFullscreenChange', handleFSChange);
      window.removeEventListener('keydown', handleKeyDown);
      soundSystem.stopRolling();
      soundSystem.stopAmbience();
    };
  }, [isFullscreenLandscape]);

  useEffect(() => {
    if (isSetupDone) {
      soundSystem.startAmbience();
    }
  }, [isSetupDone]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isFullscreenLandscape) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isFullscreenLandscape]);

  const toggleFullscreenLandscape = async () => {
    soundSystem.playUITap();
    if (!isFullscreenLandscape) {
      setIsFullscreenLandscape(true);
      const target = (wrapperRef.current || document.documentElement) as any;
      try {
        if (target.requestFullscreen) await target.requestFullscreen();
        else if (target.webkitRequestFullscreen) await target.webkitRequestFullscreen();
        else if (target.mozRequestFullScreen) await target.mozRequestFullScreen();
        else if (target.msRequestFullscreen) await target.msRequestFullscreen();
      } catch {}
      try {
        if (screen.orientation && 'lock' in screen.orientation) {
          await (screen.orientation as any).lock('landscape');
        }
      } catch {}
    } else {
      wasNativeFullscreenRef.current = false;
      setIsFullscreenLandscape(false);
      const doc = document as any;
      try {
        if (getFullscreenElement()) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
          else if (doc.mozCancelFullScreen) await doc.mozCancelFullScreen();
          else if (doc.msExitFullscreen) await doc.msExitFullscreen();
        }
      } catch {}
      try {
        if (screen.orientation && 'unlock' in screen.orientation) {
          (screen.orientation as any).unlock();
        }
      } catch {}
    }
  };

  const handleToggleMute = () => {
    const nextEnabled = !soundSystem.isEnabled();
    soundSystem.setEnabled(nextEnabled);
    setSoundMuted(!nextEnabled);
    if (nextEnabled) soundSystem.playUITap();
  };

  // Accurate Pointer Coordinate Conversion (Accounts for Resize, Scale & CSS 90deg Rotation)
  const getCanvasCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT / 2 };
    }
    if (isCssRotatedRef.current) {
      const x = ((e.clientY - rect.top) / rect.height) * TABLE_WIDTH;
      const y = ((rect.right - e.clientX) / rect.width) * TABLE_HEIGHT;
      return { x, y };
    }
    const x = ((e.clientX - rect.left) / rect.width) * TABLE_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * TABLE_HEIGHT;
    return { x, y };
  };

  const updateSpinFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((mode === 'AI' && currentTurn === 2) || isBallMovingRef.current || isStrikingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    let rawX: number;
    let rawY: number;
    if (isCssRotatedRef.current) {
      rawX = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      rawY = ((rect.right - e.clientX) / rect.width) * 2 - 1;
    } else {
      rawX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      rawY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }
    const sx = parseFloat(Math.max(-1, Math.min(1, rawX)).toFixed(2));
    const sy = parseFloat(Math.max(-1, Math.min(1, rawY)).toFixed(2));
    setSpinX(sx);
    setSpinY(sy);
    spinXRef.current = sx;
    spinYRef.current = sy;
  };

  const updatePowerFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((mode === 'AI' && currentTurn === 2) || isBallMovingRef.current || isStrikingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const ratio = isCssRotatedRef.current
      ? (e.clientY - rect.top) / rect.height
      : (e.clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, ratio));
    const pct = Math.round(clamped * 100);
    setPowerPercent(pct);
    powerPercentRef.current = pct;
  };

  const startMatch = () => {
    soundSystem.playUITap();
    matchEndedRef.current = false;
    isBreakShotRef.current = true;
    const rack = isSnooker ? createInitialSnookerRack() : createInitialRack(config.ballSet || 'classic');
    setBalls(rack);
    ballsRef.current = rack;
    setPlayer1(p => ({ ...p, name: p1Name.trim() || 'Player 1', type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0 }));
    setPlayer2(p => ({ ...p, name: p2Name.trim() || defaultP2, type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0 }));
    setSnookerPhase('RED');
    setSnookerFinalColor(2);
    setP1Break(0);
    setP2Break(0);
    setBestSnookerBreak(0);
    setFoulChoiceFor(null);
    setCurrentTurn(1);
    setBallInHandFor(isSnooker ? 1 : null);
    setGameMessage(
      isSnooker
        ? `Full Snooker · ${p1Name.trim() || 'Player 1'} to break from the D.`
        : `${p1Name.trim() || 'Player 1'} to break.`
    );
    setIsSetupDone(true);
  };

  useEffect(() => {
    if (mode === 'TRICKS' && selectedTrick) {
      const ballSet = config.ballSet || 'classic';
      const b: Ball[] = [
        {
          id: 0,
          number: 0,
          x: selectedTrick.cueBall.x,
          y: selectedTrick.cueBall.y,
          vx: 0,
          vy: 0,
          radius: 12,
          color: getBallColor(0, ballSet),
          type: 'cue',
          pocketed: false,
          spinX: 0,
          spinY: 0,
          rotX: 0,
          rotY: 0,
        },
        ...selectedTrick.balls.map((tb, idx) => ({
          id: idx + 1,
          number: tb.number,
          x: tb.x,
          y: tb.y,
          vx: 0,
          vy: 0,
          radius: 12,
          color: getBallColor(tb.number, ballSet),
          type: tb.number === 8 ? ('eight' as const) : tb.number <= 7 ? ('solid' as const) : ('stripe' as const),
          pocketed: false,
          spinX: 0,
          spinY: 0,
          rotX: 0,
          rotY: 0,
        })),
      ];
      setBalls(b);
      ballsRef.current = b;
      isBreakShotRef.current = false;
      setIsSetupDone(true);
    }
  }, [mode, selectedTrick, config.ballSet]);

  // Handle individual ball pocketed during physics loop
  const handlePocket = useCallback(
    (ball: Ball) => {
      soundSystem.playPocketDrop();
      turnPocketedBallsRef.current.push(ball);

      if (isSnooker) {
        if (ball.number === 0) {
          scratchedThisTurnRef.current = true;
          spawnCallout('In-Off! Foul', ball.x, ball.y, '#EF4444');
        } else {
          spawnCallout(getSnookerBallLabel(ball), ball.x, ball.y, '#FBBF24');
        }
        return;
      }

      if (ball.number === 0) {
        scratchedThisTurnRef.current = true;
        spawnCallout('Scratch!', ball.x, ball.y, '#EF4444');
        return;
      }

      if (ball.number === 8) {
        eightBallPocketedThisTurnRef.current = true;
        return;
      }

      const shooterTurn = currentTurnRef.current;
      const wasBank = (ballCushionCountRef.current[ball.number] || 0) >= 1;
      const potCountSoFar = turnPocketedBallsRef.current.filter(b => b.number > 0 && b.number !== 8).length;

      if (shooterTurn === 1) {
        matchStatsRef.current.p1BallsPotted += 1;
        if (ball.type === 'solid') matchStatsRef.current.p1SolidsPotted += 1;
        if (ball.type === 'stripe') matchStatsRef.current.p1StripesPotted += 1;
        if (wasBank) matchStatsRef.current.p1BankShots += 1;
        if (potCountSoFar >= 2) matchStatsRef.current.p1Combos += 1;
      }

      if (wasBank) {
        soundSystem.playComboChime(potCountSoFar + 1);
        spawnCallout('Bank Shot!', ball.x, ball.y, '#F59E0B');
      } else if (potCountSoFar >= 2) {
        soundSystem.playComboChime(potCountSoFar);
        spawnCallout(`Combo x${potCountSoFar}!`, ball.x, ball.y, '#FBBF24');
      } else {
        spawnCallout(`Nice Shot! #${ball.number}`, ball.x, ball.y, '#4ADE80');
      }

      const points = 100 + (wasBank ? 75 : 0) + (potCountSoFar > 1 ? 50 : 0);
      if (shooterTurn === 1) {
        setPlayer1(p => ({
          ...p,
          score: p.score + points,
          pocketedBalls: [...p.pocketedBalls, ball],
        }));
      } else {
        setPlayer2(p => ({
          ...p,
          score: p.score + points,
          pocketedBalls: [...p.pocketedBalls, ball],
        }));
      }
    },
    [isSnooker, spawnCallout]
  );

  const finishSnookerFrame = useCallback(
    (winnerTurn: 1 | 2, finalP1Score: number, finalP2Score: number, reasonText: string) => {
      if (matchEndedRef.current) return;
      matchEndedRef.current = true;
      soundSystem.stopRolling();

      const isPractice = modeRef.current === 'PRACTICE' || modeRef.current === 'TRICKS';
      const humanWon = isPractice ? true : winnerTurn === 1;
      if (humanWon) {
        celebrationGlowRef.current = 1.0;
        soundSystem.playWinSting();
      } else {
        soundSystem.playLossSting();
      }

      const stats = matchStatsRef.current;
      const hiBreak = Math.max(bestSnookerBreakRef.current, p1BreakRef.current);
      const baseXp = 45 + stats.p1BallsPotted * 12 + hiBreak * 2 + (humanWon ? 150 : 35);
      const xpEarned = Math.round(baseXp * xpMultiplier);
      const coinsAwarded = isPractice ? (humanWon ? 40 : 15) : humanWon ? prizePool + winBonusCoins : 0;

      setTimeout(() => {
        onGameOver({
          title: humanWon ? 'Frame Won!' : modeRef.current === 'AI' ? 'Frame Lost' : `${player2Ref.current.name} Wins Frame!`,
          subtitle: `Full Snooker · Final Score ${finalP1Score} – ${finalP2Score} (High Break: ${hiBreak})`,
          won: humanWon,
          reason: reasonText,
          score: finalP1Score,
          ballsPotted: stats.p1BallsPotted,
          combos: hiBreak,
          bankShots: stats.p1BankShots,
          fouls: stats.p1Fouls,
          coinsAwarded,
          xpEarned,
          winStreak: isPractice ? winStreak : humanWon ? winStreak + 1 : 0,
          roomId,
          isPractice,
        });
      }, 650);
    },
    [onGameOver, prizePool, roomId, winBonusCoins, winStreak, xpMultiplier]
  );

  // Official 8-Ball & Full Snooker Post-Shot Rule Evaluation
  const finalizeTurn = useCallback(() => {
    if (matchEndedRef.current) return;

    const shooterTurn = currentTurnRef.current;
    const otherTurn: 1 | 2 = shooterTurn === 1 ? 2 : 1;
    const p1 = player1Ref.current;
    const p2 = player2Ref.current;
    const shooter = shooterTurn === 1 ? p1 : p2;
    const opponent = shooterTurn === 1 ? p2 : p1;
    const currentBalls = ballsRef.current;

    const pottedBalls = turnPocketedBallsRef.current;
    const scratched = scratchedThisTurnRef.current;
    const firstHit = firstHitBallRef.current;

    // --- FULL SNOOKER RULES BRANCH ---
    if (isSnooker) {
      const isPractice = modeRef.current === 'PRACTICE' || modeRef.current === 'TRICKS';
      const res = evaluateSnookerTurn({
        phase: snookerPhaseRef.current,
        finalColorValue: snookerFinalColorRef.current,
        shooterTurn,
        p1Score: p1.score,
        p2Score: p2.score,
        balls: currentBalls,
        firstHit,
        pocketedBalls: pottedBalls,
        scratched,
        isPractice,
      });

      // Apply ball re-spotting & D-zone cue ball placement
      let updatedBalls = [...currentBalls];
      if (scratched || res.triggerRespottedBlack) {
        const dSpot = findSafeSnookerDSpot(updatedBalls);
        updatedBalls = updatedBalls.map(b =>
          b.number === 0
            ? { ...b, x: dSpot.x, y: dSpot.y, vx: 0, vy: 0, pocketed: false, dropping: false, dropProgress: 0, trail: [] }
            : b
        );
      }

      if (res.respotBallNumbers.length > 0) {
        for (const numToRespot of res.respotBallNumbers) {
          const target = updatedBalls.find(b => b.number === numToRespot);
          if (target) {
            const spotPos = findSnookerRespotPosition(target, updatedBalls);
            updatedBalls = updatedBalls.map(b =>
              b.number === numToRespot
                ? { ...b, x: spotPos.x, y: spotPos.y, vx: 0, vy: 0, pocketed: false, dropping: false, dropProgress: 0, trail: [] }
                : b
            );
          }
        }
      }

      ballsRef.current = updatedBalls;
      setBalls(updatedBalls);

      let nextP1Score = p1.score;
      let nextP2Score = p2.score;

      if (res.foul) {
        soundSystem.playFoul();
        if (shooterTurn === 1) {
          nextP2Score += res.foulPenaltyPoints;
          matchStatsRef.current.p1Fouls += 1;
          setPlayer1(prev => ({ ...prev, fouls: prev.fouls + 1 }));
          setPlayer2(prev => ({ ...prev, score: prev.score + res.foulPenaltyPoints }));
          setP1Break(0);
          p1BreakRef.current = 0;
        } else {
          nextP1Score += res.foulPenaltyPoints;
          setPlayer2(prev => ({ ...prev, fouls: prev.fouls + 1 }));
          setPlayer1(prev => ({ ...prev, score: prev.score + res.foulPenaltyPoints }));
          setP2Break(0);
          p2BreakRef.current = 0;
        }

        if (res.triggerRespottedBlack) {
          spawnCallout('Re-spotted Black!', TABLE_WIDTH / 2, TABLE_HEIGHT / 2 - 36, '#FBBF24');
        }
        setFoulAlert(`${res.foulReason} (+${res.foulPenaltyPoints} pts to ${opponent.name})`);
      } else {
        setFoulAlert(null);
        if (res.pointsScored > 0) {
          const legalPotted = pottedBalls.filter(b => b.number > 0);
          if (shooterTurn === 1) {
            nextP1Score += res.pointsScored;
            matchStatsRef.current.p1BallsPotted += legalPotted.length;
            const newBreak = p1BreakRef.current + res.pointsScored;
            p1BreakRef.current = newBreak;
            setP1Break(newBreak);
            if (newBreak > bestSnookerBreakRef.current) {
              bestSnookerBreakRef.current = newBreak;
              setBestSnookerBreak(newBreak);
            }
            setPlayer1(prev => ({
              ...prev,
              score: prev.score + res.pointsScored,
              pocketedBalls: [...prev.pocketedBalls, ...legalPotted],
            }));
            if (newBreak >= 20) {
              soundSystem.playComboChime(Math.min(5, Math.floor(newBreak / 10)));
              spawnCallout(newBreak >= 50 ? `Half-Century ${newBreak}!` : `Break ${newBreak}!`, TABLE_WIDTH / 2, TABLE_HEIGHT / 2 - 34, '#4ADE80');
            }
          } else {
            nextP2Score += res.pointsScored;
            const newBreak = p2BreakRef.current + res.pointsScored;
            p2BreakRef.current = newBreak;
            setP2Break(newBreak);
            setPlayer2(prev => ({
              ...prev,
              score: prev.score + res.pointsScored,
              pocketedBalls: [...prev.pocketedBalls, ...legalPotted],
            }));
          }
        } else {
          if (shooterTurn === 1) {
            setP1Break(0);
            p1BreakRef.current = 0;
          } else {
            setP2Break(0);
            p2BreakRef.current = 0;
          }
        }
      }

      setSnookerPhase(res.nextPhase);
      snookerPhaseRef.current = res.nextPhase;
      setSnookerFinalColor(res.nextFinalColorValue);
      snookerFinalColorRef.current = res.nextFinalColorValue;

      if (res.frameOver && res.winnerTurn) {
        const winnerName = res.winnerTurn === 1 ? p1.name : p2.name;
        finishSnookerFrame(
          res.winnerTurn,
          nextP1Score,
          nextP2Score,
          `${winnerName} won the frame ${nextP1Score} – ${nextP2Score}!`
        );
        return;
      }

      setCurrentTurn(res.nextTurn);
      currentTurnRef.current = res.nextTurn;
      setBallInHandFor(res.ballInHandInDFor);
      ballInHandRef.current = res.ballInHandInDFor;
      setFoulChoiceFor(res.foulChoiceFor);
      foulChoiceForRef.current = res.foulChoiceFor;

      const nextShooterName = res.nextTurn === 1 ? p1.name : p2.name;
      const ballOnText = getPhaseLabel(res.nextPhase, res.nextFinalColorValue);
      if (res.ballInHandInDFor) {
        setGameMessage(`${nextShooterName} · Cue ball in the D · On ${ballOnText}`);
      } else if (res.continueBreak) {
        setGameMessage(`${nextShooterName} Break · Shoot ${ballOnText}`);
      } else {
        setGameMessage(`${nextShooterName}'s visit · On ${ballOnText}`);
      }
      return;
    }

    // --- 8-BALL POOL RULES BRANCH ---
    const nonCuePotted = pottedBalls.filter(b => b.number > 0 && b.number !== 8);
    const eightPotted = eightBallPocketedThisTurnRef.current;
    const wasBreak = shotWasBreakRef.current;

    // 1. Check 8-Ball Win / Loss first
    if (eightPotted) {
      if (wasBreak) {
        // Re-spot 8-ball cleanly if pocketed on the break
        setBalls(prev =>
          prev.map(b =>
            b.number === 8
              ? { ...b, x: TABLE_WIDTH * 0.72, y: TABLE_HEIGHT / 2, vx: 0, vy: 0, pocketed: false, dropping: false, dropProgress: 0 }
              : b
          )
        );
        spawnCallout('8-Ball Re-Spotted on Break!', TABLE_WIDTH * 0.72, TABLE_HEIGHT / 2, '#FBBF24');
      } else {
        const remainingInShooterGroup =
          shooter.type === 'unassigned'
            ? 7
            : currentBalls.filter(
                b =>
                  !b.pocketed &&
                  ((shooter.type === 'solid' && b.type === 'solid') ||
                    (shooter.type === 'stripe' && b.type === 'stripe'))
              ).length;

        const legalWin = shooter.type !== 'unassigned' && remainingInShooterGroup === 0 && !scratched;
        const winnerTurn: 1 | 2 = legalWin ? shooterTurn : otherTurn;
        const humanWon = modeRef.current === 'PRACTICE' ? legalWin : winnerTurn === 1;

        matchEndedRef.current = true;
        soundSystem.stopRolling();
        if (humanWon) {
          celebrationGlowRef.current = 1.0;
          soundSystem.playWinSting();
        } else {
          soundSystem.playLossSting();
        }

        const bonusScore = legalWin ? 500 : 0;
        if (shooterTurn === 1 && legalWin) {
          setPlayer1(p => ({ ...p, score: p.score + bonusScore, wins: p.wins + 1 }));
        } else if (shooterTurn === 2 && legalWin) {
          setPlayer2(p => ({ ...p, score: p.score + bonusScore, wins: p.wins + 1 }));
        }

        const stats = matchStatsRef.current;
        const isPractice = modeRef.current === 'PRACTICE' || modeRef.current === 'TRICKS';
        const baseXp = 35 + stats.p1BallsPotted * 15 + stats.p1Combos * 25 + stats.p1BankShots * 30 + (humanWon ? 120 : 25);
        const xpEarned = Math.round(baseXp * xpMultiplier);
        const coinsAwarded = isPractice ? (humanWon ? 25 : 10) : humanWon ? prizePool + winBonusCoins : 0;

        const reason = scratched
          ? `${shooter.name} scratched while potting the 8-Ball.`
          : remainingInShooterGroup > 0 || shooter.type === 'unassigned'
          ? `${shooter.name} pocketed the 8-Ball before clearing their group.`
          : `${shooter.name} legally cleared their rack and sank the 8-Ball!`;

        setTimeout(() => {
          onGameOver({
            title: humanWon ? 'Victory!' : modeRef.current === 'AI' ? 'Defeat' : `${opponent.name} Wins!`,
            subtitle: humanWon ? 'Clean 8-Ball Finish' : 'Frame Complete',
            won: humanWon,
            reason,
            score: player1Ref.current.score + (humanWon ? bonusScore : 0),
            ballsPotted: stats.p1BallsPotted,
            combos: stats.p1Combos,
            bankShots: stats.p1BankShots,
            fouls: stats.p1Fouls,
            coinsAwarded,
            xpEarned,
            winStreak: isPractice ? winStreak : humanWon ? winStreak + 1 : 0,
            roomId,
            isPractice,
          });
        }, 650);
        return;
      }
    }

    // 2. Check Official Fouls (Scratch, No-Ball-Hit, Wrong-Ball-First)
    let foulReason: string | null = null;
    if (scratched) {
      foulReason = 'Scratch! Cue ball potted.';
    } else if (!firstHit) {
      foulReason = 'Foul! Cue ball missed all balls.';
    } else if (!wasBreak && shooter.type !== 'unassigned') {
      const remainingGroup = currentBalls.filter(
        b =>
          !b.pocketed &&
          ((shooter.type === 'solid' && b.type === 'solid') || (shooter.type === 'stripe' && b.type === 'stripe'))
      ).length;

      if (remainingGroup > 0 && firstHit.type !== shooter.type) {
        foulReason = `Foul! Hit ${firstHit.type === 'eight' ? 'the 8-Ball' : "opponent's ball"} first.`;
      } else if (remainingGroup === 0 && firstHit.number !== 8) {
        foulReason = 'Foul! Must strike the 8-Ball first.';
      }
    }

    if (foulReason) {
      soundSystem.playFoul();
      if (shooterTurn === 1) {
        matchStatsRef.current.p1Fouls += 1;
        setPlayer1(p => ({ ...p, fouls: p.fouls + 1 }));
      } else {
        setPlayer2(p => ({ ...p, fouls: p.fouls + 1 }));
      }

      // Respawn cue ball at a safe unobstructed spot if scratched
      if (scratched) {
        const safePos = findSafeCueBallSpot(currentBalls, TABLE_WIDTH * 0.28, TABLE_HEIGHT / 2);
        const updated = currentBalls.map(b =>
          b.number === 0
            ? { ...b, x: safePos.x, y: safePos.y, vx: 0, vy: 0, pocketed: false, dropping: false, dropProgress: 0, trail: [] }
            : b
        );
        ballsRef.current = updated;
        setBalls(updated);
      }

      if (modeRef.current === 'PRACTICE' || modeRef.current === 'TRICKS') {
        setFoulAlert(`${foulReason} Cue ball reset — place anywhere to practice.`);
        setBallInHandFor(1);
        ballInHandRef.current = 1;
        setGameMessage('Ball-in-Hand · Drag cue ball anywhere on the table.');
      } else {
        setFoulAlert(`${foulReason} ${opponent.name} gets Ball-in-Hand.`);
        setCurrentTurn(otherTurn);
        currentTurnRef.current = otherTurn;
        setBallInHandFor(otherTurn);
        ballInHandRef.current = otherTurn;
        setGameMessage(`${opponent.name} has Ball-in-Hand!`);
      }
      return;
    }

    setFoulAlert(null);

    // 3. Solids vs. Stripes Group Assignment on first legal post-break pot
    let assignedGroup = shooter.type;
    if (!wasBreak && assignedGroup === 'unassigned' && nonCuePotted.length > 0) {
      const firstLegal = nonCuePotted[0];
      if (firstLegal.type === 'solid' || firstLegal.type === 'stripe') {
        assignedGroup = firstLegal.type;
        const oppGroup: 'solid' | 'stripe' = assignedGroup === 'solid' ? 'stripe' : 'solid';
        if (shooterTurn === 1) {
          setPlayer1(p => ({ ...p, type: assignedGroup }));
          setPlayer2(p => ({ ...p, type: oppGroup }));
        } else {
          setPlayer2(p => ({ ...p, type: assignedGroup }));
          setPlayer1(p => ({ ...p, type: oppGroup }));
        }
        spawnCallout(
          `${shooter.name}: ${assignedGroup === 'solid' ? 'SOLIDS (1–7)' : 'STRIPES (9–15)'}`,
          TABLE_WIDTH / 2,
          TABLE_HEIGHT / 2 - 40,
          '#FBBF24'
        );
      }
    } else if (wasBreak && nonCuePotted.length > 0) {
      spawnCallout('Clean Break Pot!', TABLE_WIDTH / 2, TABLE_HEIGHT / 2 - 40, '#4ADE80');
    }

    // 4. Turn Continuity Check
    const pottedOwnBall =
      nonCuePotted.length > 0 &&
      (wasBreak ||
        assignedGroup === 'unassigned' ||
        nonCuePotted.some(b => b.type === assignedGroup));

    if (modeRef.current === 'PRACTICE' || modeRef.current === 'TRICKS') {
      setGameMessage(pottedOwnBall ? 'Great pot! Line up your next shot.' : 'Practice Table · Line up your next shot.');
      return;
    }

    if (pottedOwnBall) {
      setGameMessage(`${shooter.name} potted a ball! Shoot again.`);
    } else {
      soundSystem.playTurnChime();
      setCurrentTurn(otherTurn);
      currentTurnRef.current = otherTurn;
      setGameMessage(`${opponent.name}'s turn to strike.`);
    }
  }, [finishSnookerFrame, isSnooker, onGameOver, prizePool, roomId, spawnCallout, winBonusCoins, winStreak, xpMultiplier]);

  // Initiate human or AI cue strike
  const strikeCue = useCallback((overridePercent?: number) => {
    const cue = ballsRef.current.find(b => b.number === 0);
    if (!cue || cue.pocketed || isBallMovingRef.current || isStrikingRef.current || matchEndedRef.current) return;

    setBallInHandFor(null);
    ballInHandRef.current = null;
    setFoulChoiceFor(null);
    foulChoiceForRef.current = null;
    setFoulAlert(null);

    const targetPct = Math.max(5, Math.min(100, overridePercent ?? (powerPercentRef.current >= 3 ? powerPercentRef.current : 55)));
    strikePowerPercentRef.current = targetPct;
    powerPercentRef.current = targetPct;
    setPowerPercent(targetPct);

    isStrikingRef.current = true;
    strikeProgressRef.current = 0;
    setIsShotActive(true);
  }, []);

  // Autonomous Smart AI Turn Loop + Ball-in-Hand Placement + Foul Choice + Fail-Safe Timer
  useEffect(() => {
    if (!isSetupDone || mode !== 'AI' || currentTurn !== 2 || matchEndedRef.current) return;
    if (isBallMovingRef.current || isStrikingRef.current) return;

    setGameMessage(`${player2.name} is reading the table...`);

    const executeAIShot = () => {
      if (matchEndedRef.current || isBallMovingRef.current || isStrikingRef.current || currentTurnRef.current !== 2) return;

      let activeBalls = ballsRef.current;
      let cue = activeBalls.find(b => b.number === 0);

      // Handle AI Ball-in-Hand placement (8-Ball anywhere or Snooker inside the D)
      if (ballInHandRef.current === 2 || !cue || cue.pocketed) {
        let safePos: { x: number; y: number };
        if (isSnooker) {
          safePos = findSafeSnookerDSpot(activeBalls);
        } else {
          const targets = activeBalls.filter(
            b =>
              b.number > 0 &&
              !b.pocketed &&
              !b.dropping &&
              (player2Ref.current.type === 'unassigned'
                ? b.type !== 'eight'
                : b.type === player2Ref.current.type || b.number === 8)
          );
          const anchor = targets[0];
          const prefX = anchor ? Math.max(RAIL_SIZE + 30, anchor.x - 110) : TABLE_WIDTH * 0.28;
          const prefY = anchor ? anchor.y : TABLE_HEIGHT / 2;
          safePos = findSafeCueBallSpot(activeBalls, prefX, prefY);
        }

        const updated = activeBalls.map(b =>
          b.number === 0
            ? { ...b, x: safePos.x, y: safePos.y, vx: 0, vy: 0, pocketed: false, dropping: false, dropProgress: 0, trail: [] }
            : b
        );
        ballsRef.current = updated;
        setBalls(updated);
        activeBalls = updated;
        cue = updated.find(b => b.number === 0);
        setBallInHandFor(null);
        ballInHandRef.current = null;
      }

      if (!cue) return;

      if (isSnooker) {
        const sShot = computeSnookerAIShot(
          cue,
          activeBalls,
          snookerPhaseRef.current,
          snookerFinalColorRef.current,
          aiDifficulty
        );

        // Latest WPBSA Rule: If AI was left a foul choice and has no direct pot, 55% chance to put opponent back in!
        if (foulChoiceForRef.current === 2 && !sShot.hasDirectPot && Math.random() < 0.65) {
          setFoulChoiceFor(null);
          foulChoiceForRef.current = null;
          setCurrentTurn(1);
          currentTurnRef.current = 1;
          setFoulAlert(`${player2Ref.current.name} put you back in!`);
          setGameMessage(`${player1Ref.current.name} put back in · On ${getPhaseLabel(snookerPhaseRef.current, snookerFinalColorRef.current)}`);
          return;
        }

        setFoulChoiceFor(null);
        foulChoiceForRef.current = null;
        setAimAngle(sShot.angle);
        aimAngleRef.current = sShot.angle;
        setPowerPercent(sShot.powerPercent);
        powerPercentRef.current = sShot.powerPercent;
        strikePowerPercentRef.current = sShot.powerPercent;
      } else {
        const shot = computeSmartAIShot(cue, activeBalls, player2Ref.current.type, aiDifficulty);
        setAimAngle(shot.angle);
        aimAngleRef.current = shot.angle;
        setPowerPercent(shot.powerPercent);
        powerPercentRef.current = shot.powerPercent;
        strikePowerPercentRef.current = shot.powerPercent;
      }

      isStrikingRef.current = true;
      strikeProgressRef.current = 0;
      setIsShotActive(true);
      setGameMessage(`${player2.name} takes the shot!`);
    };

    const thinkTimer = setTimeout(executeAIShot, 1250);
    // Fail-safe timer: guarantees AI never hangs beyond 2.7s
    const failSafeTimer = setTimeout(() => {
      if (!isBallMovingRef.current && !isStrikingRef.current && currentTurnRef.current === 2 && !matchEndedRef.current) {
        executeAIShot();
      }
    }, 2700);

    return () => {
      clearTimeout(thinkTimer);
      clearTimeout(failSafeTimer);
    };
  }, [isSetupDone, isSnooker, mode, currentTurn, aiDifficulty, player2.name, isShotActive]);

  // Hold-to-charge Shoot button loop
  const stopHoldCharging = useCallback(
    (shouldShoot: boolean) => {
      if (chargeAnimRef.current !== null) {
        cancelAnimationFrame(chargeAnimRef.current);
        chargeAnimRef.current = null;
      }
      const wasCharging = isHoldChargingRef.current;
      isHoldChargingRef.current = false;
      setIsHoldCharging(false);

      if (shouldShoot && wasCharging) {
        const heldDuration = performance.now() - holdStartTimeRef.current;
        const pct = heldDuration < 160 && powerPercentRef.current < 15 ? 55 : Math.max(8, powerPercentRef.current);
        strikeCue(pct);
      }
    },
    [strikeCue]
  );

  const startHoldCharging = useCallback(() => {
    if (isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2)) return;
    if (chargeAnimRef.current !== null) cancelAnimationFrame(chargeAnimRef.current);

    isHoldChargingRef.current = true;
    setIsHoldCharging(true);
    holdStartTimeRef.current = performance.now();

    let direction = 1;
    let currentPct = powerPercentRef.current >= 5 ? powerPercentRef.current : 4;
    let lastTime = performance.now();

    const step = (now: number) => {
      if (!isHoldChargingRef.current) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      currentPct += direction * dt * 88;
      if (currentPct >= 100) {
        currentPct = 100;
        direction = -1;
      } else if (currentPct <= 6) {
        currentPct = 6;
        direction = 1;
      }
      const rounded = Math.round(currentPct);
      powerPercentRef.current = rounded;
      setPowerPercent(rounded);
      chargeAnimRef.current = requestAnimationFrame(step);
    };

    chargeAnimRef.current = requestAnimationFrame(step);
  }, [mode, currentTurn]);

  useEffect(() => {
    return () => {
      if (chargeAnimRef.current !== null) cancelAnimationFrame(chargeAnimRef.current);
    };
  }, []);

  // Main 60/120fps Physics & Canvas Render Loop
  useEffect(() => {
    if (!isSetupDone) return;
    let animationFrameId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const currentBalls = ballsRef.current;

      // Lazy-create subtle woven felt grain pattern once
      if (!feltPatternRef.current && typeof document !== 'undefined') {
        const patCanvas = document.createElement('canvas');
        patCanvas.width = 40;
        patCanvas.height = 40;
        const pctx = patCanvas.getContext('2d');
        if (pctx) {
          for (let i = 0; i < 120; i++) {
            const x = Math.random() * 40;
            const y = Math.random() * 40;
            pctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.055)';
            pctx.fillRect(x, y, 1.2, 1.2);
          }
          feltPatternRef.current = ctx.createPattern(patCanvas, 'repeat');
        }
      }

      // 1. Handle Cue Stroke Animation Progression
      if (isStrikingRef.current) {
        strikeProgressRef.current += 0.16;
        if (strikeProgressRef.current >= 1) {
          strikeProgressRef.current = 1;
          isStrikingRef.current = false;

          const cue = currentBalls.find(b => b.number === 0);
          if (cue && !cue.pocketed) {
            const normalizedPower = 1 + (strikePowerPercentRef.current / 100) * 9;
            const wasBreak = isBreakShotRef.current;
            shotWasBreakRef.current = wasBreak;
            isBreakShotRef.current = false;

            soundSystem.playCueStrike(normalizedPower, wasBreak);
            if (strikePowerPercentRef.current >= 70) {
              powerGlowRef.current = 1.0;
            }

            const baseSpeed = normalizedPower * 1.9;
            const spinEffect = -spinYRef.current * 0.35;
            const finalSpeed = Math.max(0.7, baseSpeed + spinEffect);

            cue.vx = Math.cos(aimAngleRef.current) * finalSpeed;
            cue.vy = Math.sin(aimAngleRef.current) * finalSpeed;
            cue.spinX = spinXRef.current;
            cue.spinY = spinYRef.current;

            powerPercentRef.current = 0;
            setPowerPercent(0);

            // Spawn crisp chalk impact particles
            const sparkCount = wasBreak ? 14 : 8;
            for (let p = 0; p < sparkCount; p++) {
              const pAngle = aimAngleRef.current + (Math.random() - 0.5) * 1.3;
              particlesRef.current.push({
                x: cue.x - Math.cos(aimAngleRef.current) * cue.radius,
                y: cue.y - Math.sin(aimAngleRef.current) * cue.radius,
                vx: -Math.cos(pAngle) * (Math.random() * 2.5 + 1),
                vy: -Math.sin(pAngle) * (Math.random() * 2.5 + 1),
                life: 1.0,
                size: wasBreak ? 2.8 : 2.1,
                color: wasBreak ? '#FBBF24' : '#38BDF8',
              });
            }

            firstHitBallRef.current = null;
            turnPocketedBallsRef.current = [];
            scratchedThisTurnRef.current = false;
            eightBallPocketedThisTurnRef.current = false;
            ballCushionCountRef.current = {};
            shotStartTimeRef.current = performance.now();

            isBallMovingRef.current = true;
            turnCommittedRef.current = true;
          }
        }
      }

      // 2. Multi-substep Physics Integration + Auto-Settle Guard
      const { isMoving: physMoving, maxSpeed } = updatePhysics(currentBalls, {
        onBallHit: (speed, ballA, ballB) => {
          soundSystem.playBallHit(speed, ballA.number + ballB.number);
          if (!firstHitBallRef.current) {
            if (ballA.number === 0 && ballB.number > 0) firstHitBallRef.current = ballB;
            else if (ballB.number === 0 && ballA.number > 0) firstHitBallRef.current = ballA;
          }
          // Impact spark burst on crisp hits
          if (speed > 4.5) {
            const mx = (ballA.x + ballB.x) / 2;
            const my = (ballA.y + ballB.y) / 2;
            const sparks = Math.min(8, Math.floor(speed / 2.2));
            for (let s = 0; s < sparks; s++) {
              const ang = Math.random() * Math.PI * 2;
              particlesRef.current.push({
                x: mx,
                y: my,
                vx: Math.cos(ang) * (Math.random() * 2.2 + 0.6),
                vy: Math.sin(ang) * (Math.random() * 2.2 + 0.6),
                life: 0.85,
                size: 2.0,
                color: '#FEF3C7',
              });
            }
          }
        },
        onCushionHit: (speed, ball) => {
          soundSystem.playCushionHit(speed);
          if (ball.number > 0) {
            ballCushionCountRef.current[ball.number] = (ballCushionCountRef.current[ball.number] || 0) + 1;
          }
        },
        onPocketEnter: (_ball, pocketIdx) => {
          soundSystem.playPocketRattle();
          pocketShakeRef.current[pocketIdx] = 1.0;
        },
        onPocket: handlePocket,
      });

      // Rolling felt texture audio
      soundSystem.updateRollingAudio(maxSpeed);

      // Fail-safe auto-settle after 9.5 seconds so physics can never stall
      let moving = physMoving;
      if (moving && turnCommittedRef.current && performance.now() - shotStartTimeRef.current > 9500) {
        currentBalls.forEach(b => {
          b.vx = 0;
          b.vy = 0;
        });
        moving = false;
        soundSystem.stopRolling();
      }

      isBallMovingRef.current = moving || isStrikingRef.current;

      // 3. Turn Transition & Rules Resolution when balls come to rest
      if (turnCommittedRef.current && !moving && !isStrikingRef.current) {
        turnCommittedRef.current = false;
        soundSystem.stopRolling();
        setIsShotActive(false);
        finalizeTurn();
      }

      // --- RENDERING CANVAS ---
      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // 1. Table Frame & Rails
      ctx.fillStyle = '#17110C';
      ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      const railGrad = ctx.createLinearGradient(0, 0, 0, RAIL_SIZE);
      railGrad.addColorStop(0, '#2D1B11');
      railGrad.addColorStop(0.5, '#4A2B1A');
      railGrad.addColorStop(1, '#1A0E08');
      ctx.fillStyle = railGrad;
      ctx.fillRect(0, 0, TABLE_WIDTH, RAIL_SIZE);
      ctx.fillRect(0, TABLE_HEIGHT - RAIL_SIZE, TABLE_WIDTH, RAIL_SIZE);
      ctx.fillRect(0, 0, RAIL_SIZE, TABLE_HEIGHT);
      ctx.fillRect(TABLE_WIDTH - RAIL_SIZE, 0, RAIL_SIZE, TABLE_HEIGHT);

      // Trim accent colors (Brass, Chrome, Rose Gold, Bronze)
      const trimColors: Record<string, string> = {
        brass: '#E2B144',
        chrome: '#E2E8F0',
        rosegold: '#F4A29E',
        bronze: '#C2844E',
      };
      const trimColor = trimColors[configRef.current.trim] || '#E2B144';

      // Inlaid Rail Sights
      ctx.fillStyle = trimColor;
      for (let d = 1; d <= 7; d++) {
        if (d !== 4) {
          const dx = RAIL_SIZE + ((TABLE_WIDTH - 2 * RAIL_SIZE) / 8) * d;
          ctx.beginPath();
          ctx.arc(dx, RAIL_SIZE / 2, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(dx, TABLE_HEIGHT - RAIL_SIZE / 2, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let d = 1; d <= 3; d++) {
        const dy = RAIL_SIZE + ((TABLE_HEIGHT - 2 * RAIL_SIZE) / 4) * d;
        ctx.beginPath();
        ctx.arc(RAIL_SIZE / 2, dy, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(TABLE_WIDTH - RAIL_SIZE / 2, dy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Playfield Felt Surface + Subtle Woven Grain + Country/Luxury Crest
      const feltColors: Record<string, string> = {
        obsidian: '#111827',
        slate: '#334155',
        midnight: '#0F172A',
        emerald: '#065F46',
        crimson: '#8B1520',
        sapphire: '#1E40AF',
        gold: '#92400E',
        pk: '#064E3B',
        uk: '#7F1D1D',
        uae: '#18181B',
        jp: '#0F294D',
      };
      const activeFelt = configRef.current.felt;
      ctx.fillStyle = feltColors[activeFelt] || '#065F46';
      ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Subtle inner cushion shadow lip for authentic depth
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.lineWidth = 8;
      ctx.strokeRect(RAIL_SIZE + 2, RAIL_SIZE + 2, TABLE_WIDTH - 2 * RAIL_SIZE - 4, TABLE_HEIGHT - 2 * RAIL_SIZE - 4);
      ctx.restore();

      if (feltPatternRef.current) {
        ctx.fillStyle = feltPatternRef.current;
        ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);
      }

      // Subtle Country Flag Emblem on Felt (Country-themed felt overrides arena flag)
      const feltFlagMap: Record<string, string> = {
        pk: '🇵🇰',
        uk: '🇬🇧',
        uae: '🇦🇪',
        jp: '🇯🇵',
      };
      const centerEmblem = feltFlagMap[activeFelt] || arenaInfo.flag || '🇵🇰';
      ctx.save();
      ctx.font = 'bold 104px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = feltFlagMap[activeFelt] ? 0.13 : 0.08;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(centerEmblem, TABLE_WIDTH / 2, TABLE_HEIGHT / 2);
      ctx.restore();

      // Reactive Overhead Arena Lighting (Brighter while aiming, power shot glow, celebratory shift)
      const cue = currentBalls.find(b => b.number === 0);
      const isAimingNow = isDraggingRef.current || isPowerDraggingRef.current || isHoldChargingRef.current;
      const lightCenterX = isAimingNow && cue ? cue.x * 0.45 + (TABLE_WIDTH / 2) * 0.55 : TABLE_WIDTH / 2;
      const lightCenterY = isAimingNow && cue ? cue.y * 0.45 + (TABLE_HEIGHT / 2) * 0.55 : TABLE_HEIGHT / 2;

      const feltGrad = ctx.createRadialGradient(
        lightCenterX,
        lightCenterY,
        isAimingNow ? 90 : 60,
        TABLE_WIDTH / 2,
        TABLE_HEIGHT / 2,
        TABLE_WIDTH * 0.62
      );
      if (celebrationGlowRef.current > 0.02) {
        feltGrad.addColorStop(0, `rgba(251, 191, 36, ${0.32 * celebrationGlowRef.current})`);
        celebrationGlowRef.current *= 0.96;
      } else if (powerGlowRef.current > 0.02) {
        feltGrad.addColorStop(0, `rgba(245, 158, 11, ${0.24 * powerGlowRef.current})`);
        powerGlowRef.current *= 0.92;
      } else if (lightingModeRef.current === 'neon') {
        feltGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      } else {
        feltGrad.addColorStop(0, isAimingNow ? 'rgba(255, 250, 240, 0.14)' : 'rgba(255, 255, 255, 0.06)');
      }
      feltGrad.addColorStop(1, lightingModeRef.current === 'spotlight' ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.42)');
      ctx.fillStyle = feltGrad;
      ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Head string baize line / Snooker "D" zone & 6 color spots
      if (isSnooker) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(SNOOKER_BAULK_X, RAIL_SIZE);
        ctx.lineTo(SNOOKER_BAULK_X, TABLE_HEIGHT - RAIL_SIZE);
        ctx.stroke();

        // Official "D" Semicircle opening left from Baulk line
        ctx.beginPath();
        ctx.arc(SNOOKER_BAULK_X, SNOOKER_CENTER_Y, SNOOKER_D_RADIUS, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();

        if (ballInHandRef.current && !isBallMovingRef.current) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Subtle Color Spot Crosshairs (Yellow, Green, Brown, Blue, Pink, Black)
        for (const sp of SNOOKER_SPOTS) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(TABLE_WIDTH * 0.28, RAIL_SIZE);
        ctx.lineTo(TABLE_WIDTH * 0.28, TABLE_HEIGHT - RAIL_SIZE);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(TABLE_WIDTH * 0.28, TABLE_HEIGHT / 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      // 3. Draw Pockets with Rim Rattle / Shake Juice
      POCKETS.forEach((p, idx) => {
        const shake = pocketShakeRef.current[idx] || 0;
        const jx = shake > 0.05 ? (Math.random() - 0.5) * shake * 4 : 0;
        const jy = shake > 0.05 ? (Math.random() - 0.5) * shake * 4 : 0;
        if (shake > 0) pocketShakeRef.current[idx] = Math.max(0, shake - 0.08);

        ctx.beginPath();
        ctx.arc(p.x + jx, p.y + jy, p.radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = '#030303';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x + jx, p.y + jy, p.radius, 0, Math.PI * 2);
        const pocketGrad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
        pocketGrad.addColorStop(0, '#000000');
        pocketGrad.addColorStop(1, '#0c0c0c');
        ctx.fillStyle = pocketGrad;
        ctx.fill();

        ctx.lineWidth = shake > 0.1 ? 3.5 : 2.5;
        ctx.strokeStyle = shake > 0.1 ? '#FBBF24' : trimColor;
        ctx.stroke();
      });

      // 4. Ball-in-Hand Placement Halo
      if (cue && !cue.pocketed && ballInHandRef.current && !isBallMovingRef.current) {
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.15;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cue.x, cue.y, cue.radius * 1.9 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Aiming Guideline & Ghost Ball (Respects Aim-Assist Toggle)
      if (
        cue &&
        !cue.pocketed &&
        !isBallMovingRef.current &&
        !isPlacingCueBallRef.current &&
        (currentTurnRef.current === 1 || modeRef.current === 'LOCAL_2P')
      ) {
        if (aimAssistRef.current) {
          const trajectory: AimTrajectory = calculateAimTrajectory(cue, aimAngleRef.current, currentBalls);
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(cue.x, cue.y);
          ctx.lineTo(trajectory.aimLineEnd.x, trajectory.aimLineEnd.y);
          ctx.stroke();

          if (trajectory.ghostBall) {
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(trajectory.ghostBall.x, trajectory.ghostBall.y, cue.radius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(trajectory.ghostBall.x, trajectory.ghostBall.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
          }

          if (trajectory.targetPath) {
            ctx.setLineDash([]);
            ctx.strokeStyle = '#22C55E';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(trajectory.targetPath.fromX, trajectory.targetPath.fromY);
            ctx.lineTo(trajectory.targetPath.toX, trajectory.targetPath.toY);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(trajectory.targetPath.toX, trajectory.targetPath.toY, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = '#22C55E';
            ctx.fill();
          }

          if (trajectory.cueDeflection) {
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(trajectory.cueDeflection.fromX, trajectory.cueDeflection.fromY);
            ctx.lineTo(trajectory.cueDeflection.toX, trajectory.cueDeflection.toY);
            ctx.stroke();
          }

          if (trajectory.cushionBounce) {
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(trajectory.cushionBounce.x, trajectory.cushionBounce.y);
            ctx.lineTo(trajectory.cushionBounce.endX, trajectory.cushionBounce.endY);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          // Pro Mode (No Aim Assist): minimal short directional tick
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cue.x, cue.y);
          ctx.lineTo(cue.x + Math.cos(aimAngleRef.current) * 75, cue.y + Math.sin(aimAngleRef.current) * 75);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Ball Velocity Trails (for fast breaks & shots)
      currentBalls.forEach(ball => {
        if (ball.pocketed || !ball.trail || ball.trail.length < 2) return;
        ctx.save();
        for (let t = 0; t < ball.trail.length - 1; t++) {
          const p1 = ball.trail[t];
          const alpha = ((t + 1) / ball.trail.length) * 0.22;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, ball.radius * ((t + 1) / ball.trail.length) * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = ball.number === 0 ? `rgba(255,255,255,${alpha})` : `rgba(253, 230, 138, ${alpha})`;
          ctx.fill();
        }
        ctx.restore();
      });

      // 7. Draw 3D Spherical Billiard Balls with Rolling Rotation
      const activeBallSet = configRef.current.ballSet || 'classic';
      currentBalls.forEach(ball => {
        if (ball.pocketed) return;
        const ballColor =
          isSnooker && (ball.type === 'snooker_red' || ball.type === 'snooker_color')
            ? ball.color || getBallColor(ball.number, activeBallSet)
            : getBallColor(ball.number, activeBallSet);

        const currentRadius =
          ball.radius * (ball.dropping ? Math.max(0.32, 1 - (ball.dropProgress || 0) * 0.58) : 1);
        const opacity = ball.dropping ? Math.max(0.15, 1 - (ball.dropProgress || 0) * 0.8) : 1;

        ctx.save();
        ctx.globalAlpha = opacity;

        // Ambient occlusion contact shadow
        ctx.beginPath();
        ctx.ellipse(ball.x + 2, ball.y + 3.5, currentRadius * 0.95, currentRadius * 0.65, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ball.x, ball.y, currentRadius, 0, Math.PI * 2);
        const sphereGrad = ctx.createRadialGradient(
          ball.x - currentRadius * 0.35,
          ball.y - currentRadius * 0.38,
          currentRadius * 0.1,
          ball.x,
          ball.y,
          currentRadius
        );

        const isStripe = ball.type === 'stripe';
        const isCue = ball.number === 0;

        if (isCue) {
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.5, activeBallSet === 'ivory' ? '#FEF3C7' : '#F1F5F9');
          sphereGrad.addColorStop(0.88, '#CBD5E1');
          sphereGrad.addColorStop(1, '#64748B');
          ctx.fillStyle = sphereGrad;
          ctx.fill();

          if (spinXRef.current !== 0 || spinYRef.current !== 0) {
            ctx.beginPath();
            ctx.arc(ball.x + spinXRef.current * 4.5, ball.y + spinYRef.current * 4.5, 2, 0, Math.PI * 2);
            ctx.fillStyle = '#DC2626';
            ctx.fill();
          }
        } else if (!isStripe) {
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.24, ballColor);
          sphereGrad.addColorStop(0.8, ballColor);
          sphereGrad.addColorStop(1, '#05070B');
          ctx.fillStyle = sphereGrad;
          ctx.fill();
        } else {
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.5, activeBallSet === 'ivory' ? '#FEF9EC' : '#F8FAFC');
          sphereGrad.addColorStop(0.85, '#E2E8F0');
          sphereGrad.addColorStop(1, '#475569');
          ctx.fillStyle = sphereGrad;
          ctx.fill();

          ctx.save();
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, currentRadius, 0, Math.PI * 2);
          ctx.clip();

          const bandThickness = currentRadius * 1.1;
          const bandOffsetY = Math.sin(ball.rotX || 0) * (currentRadius * 0.4);
          const bandAngle = ball.rotY || 0;

          ctx.translate(ball.x, ball.y);
          ctx.rotate(bandAngle * 0.35);
          ctx.beginPath();
          ctx.rect(-currentRadius * 1.25, bandOffsetY - bandThickness / 2, currentRadius * 2.5, bandThickness);

          const stripeGrad = ctx.createLinearGradient(0, bandOffsetY - bandThickness / 2, 0, bandOffsetY + bandThickness / 2);
          stripeGrad.addColorStop(0, 'rgba(0,0,0,0.28)');
          stripeGrad.addColorStop(0.15, ballColor);
          stripeGrad.addColorStop(0.85, ballColor);
          stripeGrad.addColorStop(1, 'rgba(0,0,0,0.38)');
          ctx.fillStyle = stripeGrad;
          ctx.fill();
          ctx.restore();
        }

        // Rolling Number Badge (Skipped on Snooker Reds for authentic Championship look; shows subtle point value on Snooker Colors)
        const showSnookerValue = isSnooker && ball.type === 'snooker_color';
        if (ball.number > 0 && (!isSnooker || showSnookerValue)) {
          const rollX = ball.rotX || 0;
          const rollY = ball.rotY || 0;
          const normZ = Math.cos(rollX) * Math.cos(rollY);

          if (normZ > -0.2) {
            const offsetX = Math.sin(rollY) * (currentRadius * 0.56);
            const offsetY = Math.sin(rollX) * (currentRadius * 0.56);
            const badgeScale = Math.max(0.35, Math.min(1.0, normZ * 1.2));

            ctx.save();
            ctx.translate(ball.x + offsetX, ball.y + offsetY);
            ctx.scale(badgeScale, badgeScale);

            if (showSnookerValue) {
              ctx.fillStyle =
                ball.snookerKind === 'yellow' || ball.snookerKind === 'pink'
                  ? '#0F172A'
                  : 'rgba(255, 255, 255, 0.94)';
              ctx.font = `bold ${Math.round(currentRadius * 0.8)}px system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText((ball.snookerValue || '').toString(), 0, 0.5);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, currentRadius * 0.46, 0, Math.PI * 2);
              ctx.fillStyle = '#FFFFFF';
              ctx.fill();
              ctx.lineWidth = 0.8;
              ctx.strokeStyle = 'rgba(0,0,0,0.18)';
              ctx.stroke();

              ctx.fillStyle = '#0F172A';
              ctx.font = `bold ${Math.round(currentRadius * 0.68)}px system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(ball.number.toString(), 0, 0.5);

              if (ball.number === 6 || ball.number === 9) {
                ctx.beginPath();
                ctx.rect(-currentRadius * 0.2, currentRadius * 0.28, currentRadius * 0.4, 1.4);
                ctx.fillStyle = '#0F172A';
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }

        // Glossy specular highlight
        ctx.beginPath();
        ctx.arc(ball.x - currentRadius * 0.32, ball.y - currentRadius * 0.36, currentRadius * 0.26, 0, Math.PI * 2);
        const specGrad = ctx.createRadialGradient(
          ball.x - currentRadius * 0.32,
          ball.y - currentRadius * 0.36,
          0,
          ball.x - currentRadius * 0.32,
          ball.y - currentRadius * 0.36,
          currentRadius * 0.26
        );
        specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
        specGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.35)');
        specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = specGrad;
        ctx.fill();

        ctx.restore();
      });

      // 8. Draw Impact Sparks & Chalk Particles
      for (let p = particlesRef.current.length - 1; p >= 0; p--) {
        const pt = particlesRef.current[p];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.045;
        if (pt.life <= 0) {
          particlesRef.current.splice(p, 1);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.life * pt.size, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = pt.life;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      }

      // 9. Draw Floating Canvas Score/Event Callouts
      for (let c = calloutsRef.current.length - 1; c >= 0; c--) {
        const co = calloutsRef.current[c];
        co.y -= 0.45;
        co.life -= 0.014;
        if (co.life <= 0) {
          calloutsRef.current.splice(c, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = Math.min(1, co.life * 1.4);
          ctx.font = 'bold 14px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillText(co.text, co.x + 1, co.y + 1);
          ctx.fillStyle = co.color;
          ctx.fillText(co.text, co.x, co.y);
          ctx.restore();
        }
      }

      // 10. Draw Cue Stick (Styled by Selected Cue Design)
      if (cue && !cue.pocketed && !isPlacingCueBallRef.current && (!isBallMovingRef.current || isStrikingRef.current)) {
        ctx.save();
        ctx.translate(cue.x, cue.y);
        ctx.rotate(aimAngleRef.current + Math.PI);

        const isChargingNow = isDraggingRef.current || isPowerDraggingRef.current || isHoldChargingRef.current;
        const activePct = isStrikingRef.current ? strikePowerPercentRef.current : powerPercentRef.current;
        let pullback = cue.radius + 10 + (isChargingNow ? (activePct / 100) * 135 : (activePct / 100) * 55);
        if (isStrikingRef.current) {
          const maxPull = cue.radius + 12 + (activePct / 100) * 135;
          pullback = maxPull * (1 - strikeProgressRef.current) + cue.radius * strikeProgressRef.current;
        }

        const stickLength = 350;
        const stickWidth = 6.5;

        const cueStyle = configRef.current.cue || 'carbon';
        const cueGrad = ctx.createLinearGradient(pullback, 0, pullback + stickLength, 0);
        cueGrad.addColorStop(0, cueStyle === 'cyber' ? '#22D3EE' : '#38BDF8'); // Chalk tip
        cueGrad.addColorStop(0.015, '#FDF8F2'); // Ferrule
        cueGrad.addColorStop(0.04, cueStyle === 'ivory_gold' ? '#D4AF37' : '#1C1917'); // Collar

        if (cueStyle === 'carbon') {
          cueGrad.addColorStop(0.14, '#475569');
          cueGrad.addColorStop(0.62, '#1E293B');
          cueGrad.addColorStop(0.95, '#020617');
          cueGrad.addColorStop(1, '#CBD5E1');
        } else if (cueStyle === 'rosewood') {
          cueGrad.addColorStop(0.14, '#F5DEB3');
          cueGrad.addColorStop(0.55, '#9A3412');
          cueGrad.addColorStop(0.9, '#431407');
          cueGrad.addColorStop(1, '#FBBF24');
        } else if (cueStyle === 'cyber') {
          cueGrad.addColorStop(0.14, '#E0F2FE');
          cueGrad.addColorStop(0.45, '#0284C7');
          cueGrad.addColorStop(0.7, '#0F172A');
          cueGrad.addColorStop(0.94, '#06B6D4');
          cueGrad.addColorStop(1, '#22D3EE');
        } else if (cueStyle === 'ivory_gold') {
          cueGrad.addColorStop(0.14, '#FEF9EC');
          cueGrad.addColorStop(0.55, '#FDE68A');
          cueGrad.addColorStop(0.85, '#B45309');
          cueGrad.addColorStop(1, '#FBBF24');
        } else if (cueStyle === 'dragon') {
          cueGrad.addColorStop(0.14, '#F3D078');
          cueGrad.addColorStop(0.48, '#9E1B24');
          cueGrad.addColorStop(0.76, '#18181B');
          cueGrad.addColorStop(0.92, '#D97706');
          cueGrad.addColorStop(1, '#FDE68A');
        } else if (cueStyle === 'ebony') {
          cueGrad.addColorStop(0.14, '#D6B88C');
          cueGrad.addColorStop(0.55, '#1C1917');
          cueGrad.addColorStop(0.88, '#09090B');
          cueGrad.addColorStop(1, '#EAB308');
        } else if (cueStyle === 'crimson_royal') {
          cueGrad.addColorStop(0.14, '#E7C99B');
          cueGrad.addColorStop(0.58, '#9E1B24');
          cueGrad.addColorStop(0.95, '#4A0D12');
          cueGrad.addColorStop(1, '#D4AF37');
        } else {
          // Mahogany default
          cueGrad.addColorStop(0.14, '#E7C99B');
          cueGrad.addColorStop(0.62, '#7C2D12');
          cueGrad.addColorStop(0.95, '#451A03');
          cueGrad.addColorStop(1, '#D4AF37');
        }

        ctx.fillStyle = cueGrad;
        ctx.fillRect(pullback, -stickWidth / 2, stickLength, stickWidth);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(pullback, -stickWidth / 2, stickLength, stickWidth);
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isSetupDone, isSnooker, arenaInfo.flag, handlePocket, finalizeTurn]);

  if (!isSetupDone) {
    return (
      <div className="relative min-h-[calc(100vh-73px)] flex items-center justify-center p-6 bg-[#FDF8F2] dark:bg-[#0D0B0A] text-[#1F1A17] dark:text-[#F5EFE6] select-none transition-colors duration-200">
        <div className="relative z-10 w-full max-w-md p-8 rounded-3xl border border-red-200 dark:border-[#3A2D28] bg-white dark:bg-[#191412] shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Billiards Match Setup</h2>
            <p className="text-xs text-neutral-500 dark:text-[#B8A89A]">Configure players and AI difficulty before breaking the rack.</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-neutral-600 dark:text-[#C4B5A7]">Player 1 Name</label>
              <input
                type="text"
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                placeholder="Enter Player 1 name"
                className="w-full px-4 py-2.5 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#0F0C0B] text-[#1F1A17] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#9E1B24]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-neutral-600 dark:text-[#C4B5A7]">
                {mode === 'AI' ? 'AI Difficulty' : 'Player 2 Name'}
              </label>
              {mode === 'AI' ? (
                <div className="grid grid-cols-3 gap-2">
                  {(['casual', 'pro', 'master'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setAiDifficulty(diff)}
                      className={`py-2 rounded-xl text-xs font-bold uppercase ${
                        aiDifficulty === diff
                          ? 'btn-emboss-crimson btn-emboss-sm'
                          : 'btn-emboss-surface btn-emboss-sm'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  placeholder="Enter Player 2 name"
                  className="w-full px-4 py-2.5 rounded-xl border border-red-200 dark:border-[#4A3A34] bg-[#FDF8F2] dark:bg-[#0F0C0B] text-[#1F1A17] dark:text-[#F5EFE6] text-sm focus:outline-none focus:border-[#9E1B24]"
                />
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={startMatch}
            className="w-full py-3.5 text-xs font-bold tracking-wider uppercase btn-emboss-crimson rounded-xl"
          >
            Start Match & Break Rack
          </button>
        </div>
      </div>
    );
  }

  const getPlayerStats = (player: typeof player1) => {
    const isSolid = player.type === 'solid';
    const isStripe = player.type === 'stripe';

    let potted = 0;
    let remaining = 7;

    if (isSolid) {
      potted = balls.filter(b => b.number >= 1 && b.number <= 7 && b.pocketed).length;
      remaining = Math.max(0, 7 - potted);
    } else if (isStripe) {
      potted = balls.filter(b => b.number >= 9 && b.number <= 15 && b.pocketed).length;
      remaining = Math.max(0, 7 - potted);
    } else {
      potted = player.pocketedBalls.length;
      remaining = Math.max(0, 7 - potted);
    }

    const onEightBall = (isSolid || isStripe) && remaining === 0;
    const groupLabel = onEightBall
      ? '8-Ball Next!'
      : isSolid
      ? 'Solids (1–7)'
      : isStripe
      ? 'Stripes (9–15)'
      : 'Open Table';
    return { potted, remaining, groupLabel, onEightBall };
  };

  const renderBallSphere = (num: number, sizeClass = 'w-4 h-4 text-[7px]') => {
    const ball = balls.find(b => b.number === num);
    const isPocketed = ball ? ball.pocketed : false;
    const color = BALL_COLORS[num] || '#9E1B24';
    const isStripe = num >= 9 && num <= 15;
    const isEight = num === 8;

    return (
      <div
        key={num}
        title={`Ball ${num} ${isPocketed ? '(Potted)' : '(Remaining)'}`}
        className={`relative ${sizeClass} rounded-full flex items-center justify-center font-bold border overflow-hidden transition-all duration-500 ease-out shrink-0 ${
          isPocketed
            ? 'opacity-20 grayscale scale-75 border-neutral-300 bg-neutral-200'
            : isEight
            ? 'opacity-100 border-amber-400/70 shadow-sm scale-100'
            : 'opacity-100 border-black/25 shadow-xs scale-100'
        }`}
        style={{
          background: isPocketed
            ? undefined
            : isStripe
            ? 'radial-gradient(circle at 30% 30%, #FFFFFF, #F1F5F9 65%, #CBD5E1)'
            : `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.45), ${color} 45%, #0F172A 130%)`,
          backgroundColor: isPocketed ? undefined : isStripe ? '#FFFFFF' : color,
        }}
      >
        {isStripe && !isPocketed && (
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[54%]"
            style={{ backgroundColor: color }}
          />
        )}

        <span
          className={`relative z-10 flex items-center justify-center rounded-full leading-none font-extrabold ${
            isPocketed
              ? 'text-neutral-500 text-[7px]'
              : 'w-[58%] h-[58%] bg-white/95 text-[#0F172A] shadow-2xs text-[6.5px]'
          }`}
        >
          {num}
        </span>
      </div>
    );
  };

  const renderPlayerBallRack = (playerType: 'solid' | 'stripe' | 'unassigned', side: 1 | 2, compact = false) => {
    const ballNumbers =
      playerType === 'solid'
        ? [1, 2, 3, 4, 5, 6, 7]
        : playerType === 'stripe'
        ? [9, 10, 11, 12, 13, 14, 15]
        : side === 1
        ? [1, 2, 3, 4, 5, 6, 7]
        : [9, 10, 11, 12, 13, 14, 15];

    const sizeClass = compact ? 'w-3.5 h-3.5 text-[6px]' : 'w-4 h-4 sm:w-[18px] sm:h-[18px] text-[6.5px]';
    const isAssigned = playerType !== 'unassigned';
    const remainingCount = ballNumbers.filter(n => !balls.find(b => b.number === n)?.pocketed).length;
    const readyForEight = isAssigned && remainingCount === 0;

    return (
      <div className="flex items-center gap-0.5 sm:gap-1 flex-wrap justify-end">
        {ballNumbers.map((num) => renderBallSphere(num, sizeClass))}
        <div className="w-px h-3 bg-red-200/80 mx-0.5" />
        <div className={readyForEight ? 'rounded-full ring-2 ring-amber-400 animate-pulse' : ''}>
          {renderBallSphere(8, sizeClass)}
        </div>
      </div>
    );
  };

  const p1Stats = getPlayerStats(player1);
  const p2Stats = getPlayerStats(player2);

  // Full Snooker live HUD metrics
  const snookerRedsLeft = isSnooker ? balls.filter(b => b.type === 'snooker_red' && !b.pocketed).length : 0;
  const snookerPointsLeft = isSnooker ? computeSnookerPointsRemaining(balls, snookerPhase, snookerFinalColor) : 0;
  const snookerBallOnLabel = isSnooker ? getPhaseLabel(snookerPhase, snookerFinalColor) : '';
  const snookerDiff = player1.score - player2.score;

  const renderSnookerColorSphere = (spot: typeof SNOOKER_COLORS_ASC[number], sizeClass = 'w-4 h-4 text-[7px]') => {
    const ball = balls.find(b => b.number === spot.number);
    const isPocketed = ball ? ball.pocketed : false;
    const isTarget =
      snookerPhase === 'COLOR' ||
      (snookerPhase === 'FINAL_COLORS' && spot.value === snookerFinalColor) ||
      (snookerPhase === 'RESPOTTED_BLACK' && spot.value === 7);

    return (
      <div
        key={spot.number}
        title={`${spot.label} (${spot.value} pts)`}
        className={`relative ${sizeClass} rounded-full flex items-center justify-center font-bold border transition-all duration-300 shrink-0 ${
          isPocketed
            ? 'opacity-20 grayscale scale-75 border-neutral-400 bg-neutral-300'
            : isTarget
            ? 'opacity-100 border-amber-300 ring-1 ring-amber-400 scale-105 shadow-xs'
            : 'opacity-95 border-black/30'
        }`}
        style={{
          background: isPocketed
            ? undefined
            : `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.45), ${spot.color} 52%, #05070B 130%)`,
        }}
      >
        <span
          className={`leading-none font-extrabold text-[7px] ${
            spot.kind === 'yellow' || spot.kind === 'pink' ? 'text-neutral-950' : 'text-white'
          }`}
        >
          {spot.value}
        </span>
      </div>
    );
  };

  const renderSnookerRackSummary = (compact = false) => {
    const redBalls = balls.filter(b => b.type === 'snooker_red');
    const redSize = compact ? 'w-2 h-2' : 'w-2.5 h-2.5 sm:w-3 sm:h-3';
    const colorSize = compact ? 'w-3.5 h-3.5 text-[6px]' : 'w-4 h-4 sm:w-[18px] sm:h-[18px] text-[7px]';
    return (
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        <div
          className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg border ${
            snookerPhase === 'RED' && snookerRedsLeft > 0
              ? 'border-[#D61F26]/50 bg-red-50/70 dark:bg-red-950/30'
              : 'border-red-100 dark:border-[#3A2D28] bg-[#FDF8F2] dark:bg-[#0F0C0B]'
          }`}
          title={`${snookerRedsLeft} of 15 Reds remaining`}
        >
          {(redBalls.length > 0 ? redBalls : Array.from({ length: 15 }, (_, idx) => ({ id: 101 + idx, pocketed: false }))).map((rb) => (
            <span
              key={rb.id}
              className={`${redSize} rounded-full transition-all duration-300 shrink-0 border ${
                rb.pocketed
                  ? 'opacity-20 grayscale scale-75 bg-neutral-400 border-neutral-500'
                  : 'opacity-100 border-black/30 shadow-2xs'
              }`}
              style={{
                background: rb.pocketed
                  ? undefined
                  : 'radial-gradient(circle at 30% 30%, #FCA5A5, #D61F26 52%, #450A0A 120%)',
              }}
            />
          ))}
          <span className="ml-1 text-[9px] font-mono font-bold text-[#9E1B24] dark:text-[#F0525B] tabular-nums">
            {snookerRedsLeft}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {SNOOKER_COLORS_ASC.map(sp => renderSnookerColorSphere(sp, colorSize))}
        </div>
      </div>
    );
  };

  const powerGradient =
    powerPercent >= 75
      ? 'linear-gradient(90deg, #FEF3C7 0%, #F59E0B 45%, #DC2626 80%, #9E1B24 100%)'
      : powerPercent >= 40
      ? 'linear-gradient(90deg, #FEF3C7 0%, #F59E0B 65%, #EA580C 100%)'
      : 'linear-gradient(90deg, #FDF8F2 0%, #FDE68A 60%, #F59E0B 100%)';

  const isPlayerInputBlocked = isShotActive || isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2);

  const effectiveW = isCssRotated ? viewportSize.height : viewportSize.width;
  const effectiveH = isCssRotated ? viewportSize.width : viewportSize.height;
  const expandedAvailW = Math.max(280, effectiveW - 24);
  const expandedOverhead = effectiveW < 1024 ? 156 : 132;
  const expandedAvailH = Math.max(130, effectiveH - expandedOverhead);
  const expandedTableW = Math.floor(Math.min(expandedAvailW, expandedAvailH * 2));
  const expandedTableH = Math.floor(expandedTableW / 2);

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreenLandscape
          ? 'fixed inset-0 z-[100] bg-[#160709] dark:bg-[#090707] overflow-hidden select-none'
          : 'relative w-full h-[calc(100vh-73px)] p-2 sm:p-4 bg-[#FDF8F2] dark:bg-[#0D0B0A] flex flex-col justify-between items-center text-[#1F1A17] dark:text-[#F5EFE6] overflow-hidden select-none transition-colors duration-200'
      }
    >
      <div
        style={
          isCssRotated
            ? {
                position: 'fixed',
                top: '50%',
                left: '50%',
                width: `${viewportSize.height}px`,
                height: `${viewportSize.width}px`,
                transform: 'translate(-50%, -50%) rotate(90deg)',
                transformOrigin: 'center center',
              }
            : undefined
        }
        className={
          isFullscreenLandscape
            ? 'w-full h-full flex flex-col justify-between items-center p-1.5 sm:p-2.5 text-[#1F1A17] dark:text-[#F5EFE6] transition-transform duration-300 ease-out'
            : 'w-full h-full flex flex-col justify-between items-center'
        }
      >
        {/* Top Action & Scoreboard Header */}
        <div className={`w-full ${isFullscreenLandscape ? 'max-w-6xl' : 'max-w-5xl'} z-20 shrink-0`}>
          {isFullscreenLandscape ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 bg-[#FDF8F2]/95 dark:bg-[#191412]/95 backdrop-blur-md px-2.5 sm:px-3.5 py-1 rounded-2xl border border-red-200 dark:border-[#3A2D28] shadow-lg text-[#1F1A17] dark:text-[#F5EFE6]">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className="text-sm sm:text-base shrink-0">{arenaInfo.flag || '🇵🇰'}</span>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] sm:text-xs font-bold truncate max-w-[75px] sm:max-w-[130px]">{player1.name}</span>
                      <span className="text-[9px] font-mono font-bold text-[#9E1B24] dark:text-[#F0525B] shrink-0">
                        · {isSnooker ? `Break ${p1Break}` : p1Stats.groupLabel}
                      </span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-neutral-600 dark:text-[#B8A89A] font-mono font-semibold tabular-nums">
                      {isSnooker ? `${player1.score} pts · On ${snookerBallOnLabel}` : `${player1.score} pts · ${p1Stats.potted}/7 potted`}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono uppercase font-bold shrink-0 ${currentTurn === 1 ? 'bg-[#9E1B24] text-white' : 'bg-red-100/70 dark:bg-[#2A211D] text-neutral-500 dark:text-[#B8A89A]'}`}>
                    {currentTurn === 1 ? (ballInHandFor === 1 ? (isSnooker ? 'IN D' : 'BALL IN HAND') : 'TURN') : 'WAIT'}
                  </span>
                </div>

                {/* Center Compact On-Screen Balls Tracker (Landscape Desktop/Tablet) */}
                {isSnooker ? (
                  <div className="hidden lg:flex items-center gap-2 bg-white dark:bg-[#0F0C0B] px-2.5 py-1 rounded-xl border border-red-100 dark:border-[#3A2D28] shadow-2xs">
                    <span className="text-[9px] font-mono font-bold text-[#9E1B24] dark:text-[#F3D078]">
                      Left: {snookerPointsLeft}
                    </span>
                    {renderSnookerRackSummary(true)}
                  </div>
                ) : (
                  <div className="hidden lg:flex items-center gap-2 bg-white dark:bg-[#0F0C0B] px-2.5 py-1 rounded-xl border border-red-100 dark:border-[#3A2D28] shadow-2xs">
                    <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg ${player1.type === 'solid' || player2.type === 'solid' ? 'bg-red-50/80 dark:bg-red-950/50 ring-1 ring-red-200 dark:ring-red-800' : ''}`}>
                      {[1, 2, 3, 4, 5, 6, 7].map(n => renderBallSphere(n, 'w-3.5 h-3.5 text-[6px]'))}
                    </div>
                    {renderBallSphere(8, 'w-4 h-4 text-[6.5px]')}
                    <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg ${player1.type === 'stripe' || player2.type === 'stripe' ? 'bg-red-50/80 dark:bg-red-950/50 ring-1 ring-red-200 dark:ring-red-800' : ''}`}>
                      {[9, 10, 11, 12, 13, 14, 15].map(n => renderBallSphere(n, 'w-3.5 h-3.5 text-[6px]'))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono uppercase font-bold shrink-0 ${currentTurn === 2 ? 'bg-[#9E1B24] text-white' : 'bg-red-100/70 dark:bg-[#2A211D] text-neutral-500 dark:text-[#B8A89A]'}`}>
                    {currentTurn === 2 ? (mode === 'AI' ? 'AI' : 'TURN') : 'WAIT'}
                  </span>
                  <div className="flex flex-col text-right min-w-0">
                    <div className="flex items-center justify-end gap-1">
                      <span className="text-[9px] font-mono font-bold text-[#9E1B24] dark:text-[#F0525B] shrink-0">
                        {isSnooker ? `Break ${p2Break}` : p2Stats.groupLabel} ·
                      </span>
                      <span className="text-[11px] sm:text-xs font-bold truncate max-w-[75px] sm:max-w-[130px]">{player2.name}</span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-neutral-600 dark:text-[#B8A89A] font-mono font-semibold tabular-nums">
                      {isSnooker ? `${player2.score} pts · Reds ${snookerRedsLeft}` : `${player2.score} pts · ${p2Stats.potted}/7 potted`}
                    </span>
                  </div>
                  <span className="text-sm sm:text-base shrink-0">{arenaInfo.opponentFlag || '🇦🇪'}</span>

                  {onToggleTheme && (
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      aria-label={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
                      className="btn-emboss-surface btn-emboss-sm p-1.5 rounded-xl shrink-0"
                    >
                      {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-[#9E1B24]" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundSystem.playUITap();
                      setAimAssist(a => !a);
                    }}
                    aria-label="Toggle Aim Assist"
                    className={`px-2 py-1.5 rounded-xl text-[9px] font-mono font-bold uppercase shrink-0 ${
                      aimAssist ? 'btn-emboss-gold btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                    }`}
                  >
                    Guide: {aimAssist ? 'ON' : 'OFF'}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={soundMuted ? 'Unmute Sound' : 'Mute Sound'}
                    className="btn-emboss-surface btn-emboss-sm p-1.5 rounded-xl shrink-0"
                  >
                    {soundMuted ? <VolumeX className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" /> : <Volume2 className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreenLandscape}
                    aria-label="Exit Fullscreen Landscape"
                    className="btn-emboss-crimson btn-emboss-sm flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold uppercase shrink-0"
                  >
                    <Minimize2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Exit</span>
                  </button>
                </div>
              </div>

              {isSnooker ? (
                <div className="flex lg:hidden items-center justify-center gap-2 bg-[#FDF8F2]/90 dark:bg-[#191412]/90 backdrop-blur-sm px-2.5 py-0.5 rounded-xl border border-red-200/80 dark:border-[#3A2D28] shadow-sm mx-auto">
                  <span className="text-[8.5px] font-mono font-bold uppercase text-[#9E1B24] dark:text-[#F3D078]">
                    On: {snookerBallOnLabel} · Left {snookerPointsLeft}
                  </span>
                  {renderSnookerRackSummary(true)}
                </div>
              ) : (
                <div className="flex lg:hidden items-center justify-center gap-2 bg-[#FDF8F2]/90 dark:bg-[#191412]/90 backdrop-blur-sm px-2.5 py-0.5 rounded-xl border border-red-200/80 dark:border-[#3A2D28] shadow-sm mx-auto">
                  <div className="flex items-center gap-0.5">
                    <span className={`text-[8px] font-mono font-bold uppercase mr-1 ${player1.type === 'solid' ? 'text-[#9E1B24] dark:text-[#F0525B]' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                      {player1.type === 'solid' ? 'YOU:' : player2.type === 'solid' ? 'OPP:' : 'SOL:'}
                    </span>
                    {[1, 2, 3, 4, 5, 6, 7].map(n => renderBallSphere(n, 'w-3 h-3 text-[5.5px]'))}
                  </div>
                  {renderBallSphere(8, 'w-3.5 h-3.5 text-[6px]')}
                  <div className="flex items-center gap-0.5">
                    {[9, 10, 11, 12, 13, 14, 15].map(n => renderBallSphere(n, 'w-3 h-3 text-[5.5px]'))}
                    <span className={`text-[8px] font-mono font-bold uppercase ml-1 ${player1.type === 'stripe' ? 'text-[#9E1B24] dark:text-[#F0525B]' : 'text-neutral-500 dark:text-[#B8A89A]'}`}>
                      {player1.type === 'stripe' ? ':YOU' : player2.type === 'stripe' ? ':OPP' : ':STR'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 w-full">
              <div className="flex items-center justify-between gap-2 px-1">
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
                  <span className="text-[11px] font-medium text-neutral-700 dark:text-[#C4B5A7] truncate">{gameMessage}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
                  {isSnooker && mode !== 'PRACTICE' && !matchEndedRef.current && (
                    <button
                      type="button"
                      onClick={() => {
                        soundSystem.playUITap();
                        finishSnookerFrame(2, player1.score, player2.score, `${player1.name} conceded the frame.`);
                      }}
                      title="Concede Frame"
                      className="btn-emboss-surface btn-emboss-sm flex items-center gap-1 px-2 py-1.5 rounded-xl text-[10px] font-mono font-bold uppercase text-[#9E1B24] dark:text-[#F0525B]"
                    >
                      <Flag className="w-3 h-3" />
                      <span className="hidden md:inline">Concede</span>
                    </button>
                  )}

                  {onToggleTheme && (
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      aria-label={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
                      title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
                      className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
                    >
                      {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-[#9E1B24]" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundSystem.playUITap();
                      setAimAssist(a => !a);
                    }}
                    title="Toggle Aim-Assist Guideline"
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold uppercase ${
                      aimAssist
                        ? 'btn-emboss-gold btn-emboss-sm'
                        : 'btn-emboss-surface btn-emboss-sm'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Guide {aimAssist ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={soundMuted ? 'Unmute Sound' : 'Mute Sound'}
                    title={soundMuted ? 'Unmute Sound' : 'Mute Sound'}
                    className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
                  >
                    {soundMuted ? <VolumeX className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" /> : <Volume2 className="w-4 h-4 text-[#9E1B24] dark:text-[#F0525B]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundSystem.playUITap();
                      setShowAudioMixer(true);
                    }}
                    aria-label="Audio Channel Mixer"
                    title="Audio Channel Mixer (SFX / Ambience / UI)"
                    className="btn-emboss-surface btn-emboss-sm p-2 rounded-xl"
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#9E1B24] dark:text-[#F0525B]" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreenLandscape}
                    aria-label="Fullscreen & Landscape Table View"
                    title="Fullscreen & Landscape Table View"
                    className="btn-emboss-crimson btn-emboss-sm flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold uppercase tracking-wider"
                  >
                    <Maximize2 className="w-4 h-4" />
                    <RotateCw className="w-3.5 h-3.5 opacity-90" />
                    <span className="hidden sm:inline">Landscape</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
                {/* Player 1 Card */}
                <div className={`p-2 sm:p-2.5 rounded-2xl border transition-all bg-white dark:bg-[#191412] shadow-md flex flex-col justify-between space-y-1 ${currentTurn === 1 ? 'border-[#9E1B24] dark:border-[#F0525B] ring-2 ring-[#9E1B24]/25' : 'border-red-200 dark:border-[#3A2D28] opacity-90'}`}>
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm sm:text-base shrink-0">{arenaInfo.flag || '🇵🇰'}</span>
                      <span className="text-xs sm:text-sm font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6] truncate">{player1.name}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-mono uppercase font-bold shrink-0 ${currentTurn === 1 ? 'bg-[#9E1B24] text-white shadow-xs' : 'bg-[#FDF8F2] dark:bg-[#2A211D] text-neutral-500 dark:text-[#B8A89A]'}`}>
                      {currentTurn === 1 ? (ballInHandFor === 1 ? (isSnooker ? 'IN THE D' : 'BALL IN HAND') : 'YOUR TURN') : 'WAITING'}
                    </span>
                  </div>

                  {isSnooker ? (
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 dark:text-[#C4B5A7] border-t border-red-100 dark:border-[#3A2D28] pt-1 font-mono tabular-nums">
                      <div>Score: <strong className="text-[#9E1B24] dark:text-[#F3D078]">{player1.score}</strong></div>
                      <div>Break: <strong className="text-amber-700 dark:text-amber-400">{p1Break}</strong></div>
                      <div className="truncate">On: <strong className="text-[#9E1B24] dark:text-[#F0525B]">{snookerBallOnLabel}</strong></div>
                      <div>Diff: <strong className="text-[#1F1A17] dark:text-[#F5EFE6]">{snookerDiff >= 0 ? `+${snookerDiff}` : snookerDiff}</strong></div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 dark:text-[#C4B5A7] border-t border-red-100 dark:border-[#3A2D28] pt-1 font-mono tabular-nums">
                        <div>Score: <strong className="text-[#9E1B24] dark:text-[#F3D078]">{player1.score}</strong></div>
                        <div className="truncate">
                          Group: <strong className={p1Stats.onEightBall ? 'text-amber-700 dark:text-amber-400' : 'text-[#9E1B24] dark:text-[#F0525B]'}>{p1Stats.groupLabel}</strong>
                        </div>
                        <div>Potted: <strong className="text-[#9E1B24] dark:text-[#F0525B]">{p1Stats.potted} / 7</strong></div>
                        <div>Left: <strong className="text-[#1F1A17] dark:text-[#F5EFE6]">{p1Stats.remaining}</strong></div>
                      </div>

                      <div className="border-t border-red-50 dark:border-[#2C221E] pt-1 flex items-center justify-between gap-1">
                        <span className="text-[8.5px] font-mono uppercase font-semibold text-neutral-500 dark:text-[#B8A89A] shrink-0">
                          {player1.type === 'unassigned' ? 'Solids:' : 'Rack:'}
                        </span>
                        {renderPlayerBallRack(player1.type, 1)}
                      </div>
                    </>
                  )}
                </div>

                {/* Player 2 Card */}
                <div className={`p-2 sm:p-2.5 rounded-2xl border transition-all bg-white dark:bg-[#191412] shadow-md flex flex-col justify-between space-y-1 ${currentTurn === 2 ? 'border-[#9E1B24] dark:border-[#F0525B] ring-2 ring-[#9E1B24]/25' : 'border-red-200 dark:border-[#3A2D28] opacity-90'}`}>
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm sm:text-base shrink-0">{arenaInfo.opponentFlag || '🇦🇪'}</span>
                      <span className="text-xs sm:text-sm font-serif font-bold text-[#1F1A17] dark:text-[#F5EFE6] truncate">{player2.name}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-mono uppercase font-bold shrink-0 ${currentTurn === 2 ? 'bg-[#9E1B24] text-white shadow-xs' : 'bg-[#FDF8F2] dark:bg-[#2A211D] text-neutral-500 dark:text-[#B8A89A]'}`}>
                      {currentTurn === 2 ? (mode === 'AI' ? 'AI THINKING' : 'PLAYER 2') : 'WAITING'}
                    </span>
                  </div>

                  {isSnooker ? (
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 dark:text-[#C4B5A7] border-t border-red-100 dark:border-[#3A2D28] pt-1 font-mono tabular-nums">
                      <div>Score: <strong className="text-[#9E1B24] dark:text-[#F3D078]">{player2.score}</strong></div>
                      <div>Break: <strong className="text-amber-700 dark:text-amber-400">{p2Break}</strong></div>
                      <div>Reds: <strong className="text-[#9E1B24] dark:text-[#F0525B]">{snookerRedsLeft}</strong></div>
                      <div>Best: <strong className="text-[#1F1A17] dark:text-[#F5EFE6]">{bestSnookerBreak}</strong></div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 dark:text-[#C4B5A7] border-t border-red-100 dark:border-[#3A2D28] pt-1 font-mono tabular-nums">
                        <div>Score: <strong className="text-[#9E1B24] dark:text-[#F3D078]">{player2.score}</strong></div>
                        <div className="truncate">
                          Group: <strong className={p2Stats.onEightBall ? 'text-amber-700 dark:text-amber-400' : 'text-[#9E1B24] dark:text-[#F0525B]'}>{p2Stats.groupLabel}</strong>
                        </div>
                        <div>Potted: <strong className="text-[#9E1B24] dark:text-[#F0525B]">{p2Stats.potted} / 7</strong></div>
                        <div>Left: <strong className="text-[#1F1A17] dark:text-[#F5EFE6]">{p2Stats.remaining}</strong></div>
                      </div>

                      <div className="border-t border-red-50 dark:border-[#2C221E] pt-1 flex items-center justify-between gap-1">
                        <span className="text-[8.5px] font-mono uppercase font-semibold text-neutral-500 dark:text-[#B8A89A] shrink-0">
                          {player2.type === 'unassigned' ? 'Stripes:' : 'Rack:'}
                        </span>
                        {renderPlayerBallRack(player2.type, 2)}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {isSnooker && (
                <div className="w-full px-2.5 py-1.5 rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-white/95 dark:bg-[#191412]/95 shadow-sm flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[9.5px] font-mono font-bold uppercase tracking-wide text-neutral-600 dark:text-[#C4B5A7] tabular-nums">
                    15 Reds &amp; 6 Colors · Left: <strong className="text-[#9E1B24] dark:text-[#F3D078]">{snookerPointsLeft} pts</strong>
                  </span>
                  {renderSnookerRackSummary(false)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Official Snooker Foul Decision Banner (Play From Here vs Put Opponent Back In) */}
        {isSnooker && foulChoiceFor && currentTurn === foulChoiceFor && !(mode === 'AI' && currentTurn === 2) && !isBallMovingRef.current && (
          <div className="absolute top-24 z-50 px-3.5 py-2 rounded-2xl bg-[#FDF8F2] dark:bg-[#191412] border-2 border-[#9E1B24] shadow-2xl flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-serif font-bold text-[#9E1B24] dark:text-[#F0525B]">Opponent Fouled:</span>
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                setFoulChoiceFor(null);
                foulChoiceForRef.current = null;
              }}
              className="btn-emboss-crimson btn-emboss-sm px-3 py-1 rounded-xl text-[11px] font-bold"
            >
              Play From Here
            </button>
            <button
              type="button"
              onClick={() => {
                soundSystem.playUITap();
                const other: 1 | 2 = currentTurn === 1 ? 2 : 1;
                setFoulChoiceFor(null);
                foulChoiceForRef.current = null;
                setBallInHandFor(null);
                ballInHandRef.current = null;
                setCurrentTurn(other);
                currentTurnRef.current = other;
                const otherName = other === 1 ? player1.name : player2.name;
                setGameMessage(`${otherName} put back in · On ${snookerBallOnLabel}`);
              }}
              className="btn-emboss-gold btn-emboss-sm px-3 py-1 rounded-xl text-[11px] font-bold"
            >
              Put Opponent Back In
            </button>
          </div>
        )}

        {/* Ball-in-Hand Helper Banner */}
        {(ballInHandFor === 1 || (mode === 'LOCAL_2P' && ballInHandFor === 2)) && !isBallMovingRef.current && (
          <div className="absolute top-20 z-40 px-3.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-semibold flex items-center gap-2 shadow-md">
            <Hand className="w-3.5 h-3.5 text-amber-700" />
            <span>
              {isSnooker
                ? 'In the D: Drag the cue ball inside the D semicircle to place it, then aim & shoot.'
                : 'Ball-in-Hand: Drag the cue ball anywhere on the felt to place it, then aim & shoot.'}
            </span>
          </div>
        )}

        {/* Foul Alert Toast */}
        {foulAlert && (
          <div className="absolute top-16 z-50 px-4 py-2 rounded-xl bg-red-100 border border-red-300 text-red-900 text-xs font-semibold tracking-wide flex items-center gap-2 shadow-lg">
            <ShieldAlert className="w-4 h-4 text-[#9E1B24]" />
            <span>{foulAlert}</span>
            <button onClick={() => setFoulAlert(null)} className="ml-2 text-[#9E1B24] hover:text-red-950 font-bold">×</button>
          </div>
        )}

        {/* Shot Callout Toast */}
        {shotCallout && (
          <div className="absolute top-28 z-50 px-5 py-2 rounded-2xl bg-[#9E1B24] border border-amber-300/60 text-white text-xs font-bold tracking-wider uppercase flex items-center gap-2 shadow-2xl">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{shotCallout}</span>
          </div>
        )}

        {/* 2D High-Definition Pool Table Canvas - Exact 2:1 Aspect Ratio */}
        <div
          style={
            isFullscreenLandscape
              ? { width: `${expandedTableW}px`, height: `${expandedTableH}px` }
              : undefined
          }
          className={
            isFullscreenLandscape
              ? 'shrink-0 my-auto rounded-2xl sm:rounded-3xl border-4 border-[#D4AF37]/45 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.75)] overflow-hidden bg-neutral-950 flex items-center justify-center relative transition-all duration-300'
              : 'w-full max-w-[900px] aspect-[2/1] shrink-0 my-auto rounded-3xl border-4 border-[#4A0D12]/40 shadow-[0_25px_60px_-15px_rgba(100,20,25,0.28)] overflow-hidden bg-neutral-950 flex items-center justify-center relative transition-all duration-300'
          }
        >
          <canvas
            ref={canvasRef}
            width={TABLE_WIDTH}
            height={TABLE_HEIGHT}
            onPointerDown={(e) => {
              if (isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2) || matchEndedRef.current) return;
              const canvas = e.currentTarget;
              canvas.setPointerCapture(e.pointerId);
              const { x, y } = getCanvasCoordinates(e);
              const cue = ballsRef.current.find(b => b.number === 0);
              if (!cue) return;

              // Check Ball-in-Hand placement drag near cue ball (in D for Snooker, anywhere for 8-Ball)
              if (ballInHandRef.current && (ballInHandRef.current === currentTurnRef.current)) {
                const distToCue = Math.hypot(x - cue.x, y - cue.y);
                if (distToCue < 44) {
                  isPlacingCueBallRef.current = true;
                  const clamped = isSnooker
                    ? clampSnookerCueBallInD(x, y, ballsRef.current, cue.radius)
                    : clampCueBallPosition(x, y, ballsRef.current, cue.radius);
                  if (clamped.valid) {
                    cue.x = clamped.x;
                    cue.y = clamped.y;
                  }
                  return;
                }
              }

              setIsDragging(true);
              isDraggingRef.current = true;
              const angle = Math.atan2(y - cue.y, x - cue.x);
              setAimAngle(angle);
              aimAngleRef.current = angle;
              const dist = Math.hypot(x - cue.x, y - cue.y);
              const pct = Math.min(100, Math.max(0, Math.round(((dist - 14) / 220) * 100)));
              setPowerPercent(pct);
              powerPercentRef.current = pct;
            }}
            onPointerMove={(e) => {
              if (isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2) || matchEndedRef.current) return;
              const { x, y } = getCanvasCoordinates(e);
              const cue = ballsRef.current.find(b => b.number === 0);
              if (!cue) return;

              if (isPlacingCueBallRef.current) {
                const clamped = isSnooker
                  ? clampSnookerCueBallInD(x, y, ballsRef.current, cue.radius)
                  : clampCueBallPosition(x, y, ballsRef.current, cue.radius);
                if (clamped.valid) {
                  cue.x = clamped.x;
                  cue.y = clamped.y;
                }
                return;
              }

              const angle = Math.atan2(y - cue.y, x - cue.x);
              if (Math.abs(angle - aimAngleRef.current) > 0.08 && isDraggingRef.current) {
                soundSystem.playUITap(true);
              }
              setAimAngle(angle);
              aimAngleRef.current = angle;

              if (isDraggingRef.current) {
                const dist = Math.hypot(x - cue.x, y - cue.y);
                const pct = Math.min(100, Math.max(0, Math.round(((dist - 14) / 220) * 100)));
                setPowerPercent(pct);
                powerPercentRef.current = pct;
              }
            }}
            onPointerUp={(e) => {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {}

              if (isPlacingCueBallRef.current) {
                isPlacingCueBallRef.current = false;
                soundSystem.playUITap();
                return;
              }

              if (!isDraggingRef.current || (mode === 'AI' && currentTurn === 2)) return;
              setIsDragging(false);
              isDraggingRef.current = false;

              if (powerPercentRef.current >= 3) {
                strikeCue(powerPercentRef.current);
              } else {
                setPowerPercent(0);
                powerPercentRef.current = 0;
              }
            }}
            onPointerCancel={() => {
              isPlacingCueBallRef.current = false;
              setIsDragging(false);
              isDraggingRef.current = false;
              setPowerPercent(0);
              powerPercentRef.current = 0;
            }}
            className="w-full h-full object-contain cursor-crosshair touch-none"
          />
        </div>

        {/* Bottom Control Dock: Cue Power Fill Bar, Spin Dial & Hold-to-Shoot Button */}
        <div className={`w-full ${isFullscreenLandscape ? 'max-w-3xl' : 'max-w-2xl'} z-20 flex flex-col items-center gap-1.5 shrink-0`}>
          <div className={`w-full ${isFullscreenLandscape ? 'px-3 py-1.5' : 'p-2.5 sm:p-3'} rounded-2xl border border-red-200 dark:border-[#3A2D28] bg-[#FDF8F2]/95 dark:bg-[#191412]/95 backdrop-blur-md shadow-xl flex items-center justify-between gap-2.5 sm:gap-4`}>
            {/* Rotation-Aware Interactive 0-100% Cue Power Fill Meter */}
            <div className="flex-1 space-y-1">
              <div className="flex justify-between items-center text-[11px] sm:text-xs font-mono">
                <span className="flex items-center gap-1 font-semibold text-[#1F1A17] dark:text-[#F5EFE6]">
                  <Zap className={`w-3.5 h-3.5 ${powerPercent >= 75 ? 'text-[#9E1B24] dark:text-[#F0525B]' : 'text-amber-500'}`} />
                  <span>Cue Power</span>
                  {(isDragging || isPowerDragging || isHoldCharging) && (
                    <span className="hidden sm:inline text-[9px] uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold ml-1">
                      Release to shoot
                    </span>
                  )}
                </span>
                <span className={`font-bold tabular-nums transition-colors ${powerPercent >= 75 ? 'text-[#9E1B24] dark:text-[#F0525B]' : powerPercent >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-600 dark:text-[#B8A89A]'}`}>
                  {powerPercent}%
                </span>
              </div>

              <div
                role="slider"
                aria-label="Cue Power Fill"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={powerPercent}
                onPointerDown={(e) => {
                  if (isPlayerInputBlocked) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsPowerDragging(true);
                  isPowerDraggingRef.current = true;
                  updatePowerFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (isPowerDraggingRef.current) updatePowerFromPointer(e);
                }}
                onPointerUp={(e) => {
                  if (!isPowerDraggingRef.current) return;
                  setIsPowerDragging(false);
                  isPowerDraggingRef.current = false;
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {}
                  if (powerPercentRef.current >= 3) {
                    strikeCue(powerPercentRef.current);
                  } else {
                    setPowerPercent(0);
                    powerPercentRef.current = 0;
                  }
                }}
                onPointerCancel={() => {
                  setIsPowerDragging(false);
                  isPowerDraggingRef.current = false;
                }}
                className="relative w-full h-4 sm:h-[18px] bg-white dark:bg-[#0D0B0A] border border-red-200 dark:border-[#4A3A34] rounded-full cursor-pointer touch-none flex items-center p-0.5 shadow-inner overflow-visible"
              >
                <div className="relative w-full h-full rounded-full overflow-hidden bg-[#FDF8F2] dark:bg-[#14100E]">
                  <div
                    className="h-full rounded-full transition-[width] duration-75 ease-out"
                    style={{
                      width: `${powerPercent}%`,
                      background: powerGradient,
                    }}
                  />
                </div>

                <div
                  className={`absolute w-5 h-5 rounded-full bg-white dark:bg-[#2A221E] border-2 shadow-md -translate-x-1/2 pointer-events-none flex items-center justify-center transition-transform duration-75 ${
                    powerPercent >= 75 ? 'border-[#9E1B24] dark:border-[#F0525B] scale-110' : 'border-amber-500 scale-100'
                  }`}
                  style={{ left: `${Math.max(3, Math.min(97, powerPercent))}%` }}
                >
                  <div className={`w-2 h-2 rounded-full ${powerPercent >= 75 ? 'bg-[#9E1B24] dark:bg-[#F0525B]' : 'bg-amber-500'}`} />
                </div>
              </div>
            </div>

            {/* Spin / English Dial */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-[11px] text-neutral-600 dark:text-[#C4B5A7] font-mono hidden sm:inline">Spin</span>
              <div
                title="Drag to apply Topspin, Backspin, or Left/Right English"
                onPointerDown={(e) => {
                  if (isPlayerInputBlocked) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsSpinDragging(true);
                  updateSpinFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (isSpinDragging) updateSpinFromPointer(e);
                }}
                onPointerUp={(e) => {
                  setIsSpinDragging(false);
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {}
                }}
                onPointerCancel={() => setIsSpinDragging(false)}
                onDoubleClick={() => {
                  setSpinX(0);
                  setSpinY(0);
                  spinXRef.current = 0;
                  spinYRef.current = 0;
                }}
                className="relative w-10 h-10 rounded-full border border-red-200 dark:border-[#4A3A34] bg-white dark:bg-[#0D0B0A] flex items-center justify-center cursor-pointer shadow-inner touch-none shrink-0"
              >
                <div
                  className="absolute w-2.5 h-2.5 rounded-full bg-[#9E1B24] dark:bg-[#F0525B] shadow-md transition-all pointer-events-none"
                  style={{
                    transform: `translate(${spinX * 11}px, ${spinY * 11}px)`,
                  }}
                />
              </div>
            </div>

            {/* Hold-to-Fill & Release Super Embossed Shoot Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                if (isPlayerInputBlocked) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                startHoldCharging();
              }}
              onPointerUp={(e) => {
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {}
                stopHoldCharging(true);
              }}
              onPointerCancel={() => stopHoldCharging(false)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isPlayerInputBlocked) {
                  e.preventDefault();
                  strikeCue(powerPercentRef.current >= 3 ? powerPercentRef.current : 55);
                }
              }}
              disabled={isPlayerInputBlocked}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none ${
                isPlayerInputBlocked
                  ? 'btn-emboss-disabled'
                  : isHoldCharging
                  ? 'btn-emboss-gold scale-95'
                  : 'btn-emboss-crimson'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>{isHoldCharging ? 'Release!' : 'Strike'}</span>
            </button>
          </div>

          {!isFullscreenLandscape && (
            <div className="flex items-center justify-center w-full px-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase text-neutral-500 dark:text-[#B8A89A] font-semibold">Lighting:</span>
                <div className="flex items-center gap-1.5 bg-white dark:bg-[#191412] px-2 py-1 rounded-xl border border-red-200 dark:border-[#3A2D28] shadow-xs">
                  {(['classic', 'neon', 'spotlight'] as const).map((modeKey) => (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => {
                        soundSystem.playUITap();
                        setLightingMode(modeKey);
                      }}
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider ${
                        lightingMode === modeKey ? 'btn-emboss-crimson btn-emboss-sm' : 'btn-emboss-surface btn-emboss-sm'
                      }`}
                    >
                      {modeKey}
                    </button>
                  ))}
                </div>
              </div>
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
