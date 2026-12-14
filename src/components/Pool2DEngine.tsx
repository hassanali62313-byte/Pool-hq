import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameMode, TableConfig, Ball, Player, TrickShot } from '../types';
import { TABLE_WIDTH, TABLE_HEIGHT, RAIL_SIZE, POCKETS, createInitialRack, updatePhysics, BALL_COLORS, calculateAimTrajectory, AimTrajectory } from '../utils/physics';
import { soundSystem } from '../utils/audio';
import { RotateCcw, ArrowLeft, Target, Volume2, VolumeX, ShieldAlert, Sparkles, Maximize2, Minimize2, Smartphone, Compass, Zap } from 'lucide-react';

interface Pool2DEngineProps {
  mode: GameMode;
  config: TableConfig;
  selectedArena?: string;
  onUpdateConfig: (newConfig: Partial<TableConfig>) => void;
  onReturnToLobby: () => void;
  onGameOver: (title: string, message: string) => void;
  selectedTrick?: TrickShot | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export const Pool2DEngine: React.FC<Pool2DEngineProps> = ({
  mode,
  config,
  selectedArena = 'pk',
  onUpdateConfig,
  onReturnToLobby,
  onGameOver,
  selectedTrick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const arenaInfo = React.useMemo(() => {
    try {
      const saved = localStorage.getItem('pool_arenas_catalog');
      if (saved) {
        const catalog = JSON.parse(saved);
        const found = catalog.find((a: any) => a.id === selectedArena);
        if (found) return found;
      }
    } catch {}
    const defaults: Record<string, { country: string; flag: string; name: string; opponentFlag: string }> = {
      pk: { country: 'Pakistan', flag: '🇵🇰', name: 'Lahore Royal Billiards Club', opponentFlag: '🇦🇪' },
      uae: { country: 'United Arab Emirates', flag: '🇦🇪', name: 'Dubai Burj Al Arab Luxury Lounge', opponentFlag: '🇬🇧' },
      uk: { country: 'United Kingdom', flag: '🇬🇧', name: 'London Westminster Cue Club', opponentFlag: '🇯🇵' },
      jp: { country: 'Japan', flag: '🇯🇵', name: 'Tokyo Neon Neon Billiards Arena', opponentFlag: '🇺🇸' },
    };
    return defaults[selectedArena] || defaults.pk;
  }, [selectedArena]);

  const [isSetupDone, setIsSetupDone] = useState<boolean>(false);
  const [p1Name, setP1Name] = useState<string>('Player 1');
  const [p2Name, setP2Name] = useState<string>(mode === 'AI' ? `AI Bot (${arenaInfo.flag} Master)` : 'Player 2');
  const [aiDifficulty, setAiDifficulty] = useState<'rookie' | 'pro' | 'master'>('pro');
  const [lightingMode, setLightingMode] = useState<'classic' | 'neon' | 'spotlight'>('classic');
  const [isFullscreenLandscape, setIsFullscreenLandscape] = useState<boolean>(false);
  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(false);
  const [soundMuted, setSoundMuted] = useState<boolean>(!soundSystem.isEnabled());

  const [balls, setBalls] = useState<Ball[]>([]);
  const [player1, setPlayer1] = useState<Player & { pocketedBalls: Ball[]; fouls: number; wins: number; streak: number }>({ name: 'Player 1', type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0, wins: 0, streak: 0 });
  const [player2, setPlayer2] = useState<Player & { pocketedBalls: Ball[]; fouls: number; wins: number; streak: number }>({ name: 'AI Bot', type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0, wins: 0, streak: 0 });
  const [currentTurn, setCurrentTurn] = useState<1 | 2>(1);
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [power, setPower] = useState<number>(5.5);
  const [spinX, setSpinX] = useState<number>(0);
  const [spinY, setSpinY] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string>('Break the rack. Player 1 to strike.');
  const [foulAlert, setFoulAlert] = useState<string | null>(null);
  const [shotCallout, setShotCallout] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Performance & high-frame-rate synchronization refs
  const aimAngleRef = useRef<number>(0);
  const powerRef = useRef<number>(5.5);
  const spinXRef = useRef<number>(0);
  const spinYRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const lightingModeRef = useRef<'classic' | 'neon' | 'spotlight'>('classic');
  const configRef = useRef<TableConfig>(config);
  const currentTurnRef = useRef<1 | 2>(1);
  const modeRef = useRef<GameMode>(mode);
  const isBallMovingRef = useRef<boolean>(false);
  const turnCommittedRef = useRef<boolean>(false);
  const turnPocketedCountRef = useRef<number>(0);
  const foulOccurredRef = useRef<boolean>(false);

  // Cue strike animation refs
  const isStrikingRef = useRef<boolean>(false);
  const strikeProgressRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);

  // Sync state to refs for uninterrupted 60/120fps render loop
  useEffect(() => { aimAngleRef.current = aimAngle; }, [aimAngle]);
  useEffect(() => { powerRef.current = power; }, [power]);
  useEffect(() => { spinXRef.current = spinX; }, [spinX]);
  useEffect(() => { spinYRef.current = spinY; }, [spinY]);
  useEffect(() => { isDraggingRef.current = isDragging; }, [isDragging]);
  useEffect(() => { lightingModeRef.current = lightingMode; }, [lightingMode]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { currentTurnRef.current = currentTurn; }, [currentTurn]);
  useEffect(() => { modeRef.current = mode; }, [mode]);

  // Orientation & Fullscreen listeners
  useEffect(() => {
    const handleOrientation = () => {
      if (typeof window !== 'undefined') {
        const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 800;
        setIsMobilePortrait(isPortrait);
      }
    };
    handleOrientation();
    window.addEventListener('resize', handleOrientation);
    window.addEventListener('orientationchange', handleOrientation);

    const handleFSChange = () => {
      setIsFullscreenLandscape(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);

    return () => {
      window.removeEventListener('resize', handleOrientation);
      window.removeEventListener('orientationchange', handleOrientation);
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
    };
  }, []);

  const toggleFullscreenLandscape = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        try {
          if (screen.orientation && 'lock' in screen.orientation) {
            await (screen.orientation as any).lock('landscape');
          }
        } catch {}
        setIsFullscreenLandscape(true);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
        try {
          if (screen.orientation && 'unlock' in screen.orientation) {
            (screen.orientation as any).unlock();
          }
        } catch {}
        setIsFullscreenLandscape(false);
      }
    } catch {
      // CSS Fallback toggle if browser fullscreen permission is sandboxed
      setIsFullscreenLandscape(prev => !prev);
    }
  };

  useEffect(() => {
    try {
      const savedStats = localStorage.getItem('pool_stats_p1');
      if (savedStats) {
        const stats = JSON.parse(savedStats);
        setPlayer1(p => ({ ...p, wins: stats.wins || 0, streak: stats.streak || 0 }));
      }
    } catch {}
  }, []);

  const saveStats = (wins: number, streak: number) => {
    try {
      localStorage.setItem('pool_stats_p1', JSON.stringify({ wins, streak }));
    } catch {}
  };

  const startMatch = () => {
    setPlayer1(p => ({ ...p, name: p1Name.trim() || 'Player 1', type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0 }));
    setPlayer2(p => ({ ...p, name: p2Name.trim() || (mode === 'AI' ? 'AI Bot' : 'Player 2'), type: 'unassigned', score: 0, pocketedBalls: [], fouls: 0 }));
    setBalls(createInitialRack());
    setCurrentTurn(1);
    setGameMessage(`${p1Name.trim() || 'Player 1'}'s turn to break.`);
    setIsSetupDone(true);
  };

  useEffect(() => {
    if (mode === 'TRICKS' && selectedTrick) {
      const b: Ball[] = [
        {
          id: 0,
          number: 0,
          x: selectedTrick.cueBall.x,
          y: selectedTrick.cueBall.y,
          vx: 0,
          vy: 0,
          radius: 12,
          color: '#F8FAFC',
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
          color: tb.number === 8 ? '#0F172A' : tb.number <= 7 ? '#EF4444' : '#3B82F6',
          type: tb.number === 8 ? ('eight' as const) : tb.number <= 7 ? ('solid' as const) : ('stripe' as const),
          pocketed: false,
          spinX: 0,
          spinY: 0,
          rotX: 0,
          rotY: 0,
        })),
      ];
      setBalls(b);
      setIsSetupDone(true);
    }
  }, [mode, selectedTrick]);

  // Turn continuity and pocket scoring
  const handlePocket = useCallback((ball: Ball) => {
    turnPocketedCountRef.current += 1;
    soundSystem.playPocketDrop();

    if (ball.number === 0) {
      // Cue scratch foul
      foulOccurredRef.current = true;
      setFoulAlert('Scratch Foul! Cue ball potted. Opponent awarded Ball-in-Hand.');
      if (currentTurn === 1) {
        setPlayer1(p => ({ ...p, fouls: p.fouls + 1 }));
      } else {
        setPlayer2(p => ({ ...p, fouls: p.fouls + 1 }));
      }
      setTimeout(() => {
        setBalls(prev => {
          const cue = prev.find(b => b.number === 0);
          if (cue) {
            return prev.map(b => b.number === 0 ? {
              ...b,
              x: TABLE_WIDTH * 0.28,
              y: TABLE_HEIGHT / 2,
              vx: 0,
              vy: 0,
              pocketed: false,
              dropping: false,
              dropProgress: 0,
            } : b);
          }
          return prev;
        });
      }, 700);
      return;
    }

    setShotCallout(`Ball ${ball.number} Potted!`);
    setTimeout(() => setShotCallout(null), 2500);

    const activePlayer = currentTurn === 1 ? player1 : player2;

    if (ball.number === 8) {
      const newWins = activePlayer.wins + 1;
      const newStreak = activePlayer.streak + 1;
      if (currentTurn === 1) {
        setPlayer1(p => ({ ...p, wins: newWins, streak: newStreak, score: p.score + 500 }));
        saveStats(newWins, newStreak);
      } else {
        setPlayer2(p => ({ ...p, wins: newWins, streak: newStreak, score: p.score + 500 }));
      }
      onGameOver('Victory!', `${activePlayer.name} potted the 8-Ball and won the frame!`);
    } else if (ball.type === 'solid' || ball.type === 'stripe') {
      const shooterTurn = currentTurn;
      const points = 100 + (turnPocketedCountRef.current > 1 ? 50 : 0);

      if (shooterTurn === 1) {
        setPlayer1(p => {
          let newType = p.type;
          if (newType === 'unassigned') {
            newType = ball.type as 'solid' | 'stripe';
            setPlayer2(p2 => ({
              ...p2,
              type: ball.type === 'solid' ? 'stripe' : 'solid',
            }));
          }
          return {
            ...p,
            type: newType,
            score: p.score + points,
            pocketedBalls: [...p.pocketedBalls, ball],
          };
        });
      } else {
        setPlayer2(p => {
          let newType = p.type;
          if (newType === 'unassigned') {
            newType = ball.type as 'solid' | 'stripe';
            setPlayer1(p1 => ({
              ...p1,
              type: ball.type === 'solid' ? 'stripe' : 'solid',
            }));
          }
          return {
            ...p,
            type: newType,
            score: p.score + points,
            pocketedBalls: [...p.pocketedBalls, ball],
          };
        });
      }
    }
  }, [currentTurn, player1, player2, onGameOver]);

  // AI Turn Logic & Fail-safe Execution Loop
  useEffect(() => {
    if (isSetupDone && mode === 'AI' && currentTurn === 2 && !isBallMovingRef.current && !isStrikingRef.current) {
      setGameMessage(`${player2.name} is calculating shot...`);
      const timer = setTimeout(() => {
        const cue = balls.find(b => b.number === 0);
        if (!cue || cue.pocketed) {
          const safeCue = cue || { id: 0, number: 0, x: TABLE_WIDTH * 0.28, y: TABLE_HEIGHT / 2, vx: 0, vy: 0, radius: 12, color: '#F8FAFC', type: 'cue' as const, pocketed: false, spinX: 0, spinY: 0 };
          safeCue.x = TABLE_WIDTH * 0.28;
          safeCue.y = TABLE_HEIGHT / 2;
          safeCue.vx = 0;
          safeCue.vy = 0;
          safeCue.pocketed = false;
          safeCue.dropping = false;
          if (!cue) setBalls(prev => [...prev, safeCue]);
        }

        const activeCue = balls.find(b => b.number === 0);
        const target = balls.find(b => b.number > 0 && !b.pocketed && !b.dropping && b.type !== 'eight') || balls.find(b => b.number === 8 && !b.pocketed);

        if (activeCue && target) {
          const angle = Math.atan2(target.y - activeCue.y, target.x - activeCue.x);
          const spreadAngle = angle + (Math.random() - 0.5) * (aiDifficulty === 'rookie' ? 0.22 : aiDifficulty === 'pro' ? 0.08 : 0.02);
          setAimAngle(spreadAngle);
          aimAngleRef.current = spreadAngle;
          const hitPower = aiDifficulty === 'rookie' ? 5 : aiDifficulty === 'pro' ? 7.2 : 8.8;
          setPower(hitPower);
          powerRef.current = hitPower;

          // AI initiates cue stroke animation
          isStrikingRef.current = true;
          strikeProgressRef.current = 0;
          setGameMessage(`${player2.name} executing strike!`);
        }
      }, 1400);
      return () => clearTimeout(timer);
    }
  }, [isSetupDone, mode, currentTurn, balls, aiDifficulty, player2.name]);

  // Initiate human or AI cue strike
  const strikeCue = useCallback(() => {
    const cue = balls.find(b => b.number === 0);
    if (!cue || cue.pocketed || isBallMovingRef.current || isStrikingRef.current) return;

    // Trigger forward cue stroke animation
    isStrikingRef.current = true;
    strikeProgressRef.current = 0;
  }, [balls]);

  // Main Render & Physics Loop (Runs at pure 60/120fps)
  useEffect(() => {
    if (!isSetupDone) return;
    let animationFrameId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Handle Cue Stroke Animation Progression
      if (isStrikingRef.current) {
        strikeProgressRef.current += 0.16; // ~100ms fluid forward cue surge
        if (strikeProgressRef.current >= 1) {
          strikeProgressRef.current = 1;
          isStrikingRef.current = false;

          const cue = balls.find(b => b.number === 0);
          if (cue && !cue.pocketed) {
            soundSystem.playCueStrike(powerRef.current);

            const baseSpeed = powerRef.current * 1.85;
            const spinEffect = spinYRef.current * 0.35;
            const finalSpeed = Math.max(0.6, baseSpeed + spinEffect);

            cue.vx = Math.cos(aimAngleRef.current) * finalSpeed;
            cue.vy = Math.sin(aimAngleRef.current) * finalSpeed;
            cue.spinX = spinXRef.current;
            cue.spinY = spinYRef.current;

            // Spawn chalk impact particle flare
            for (let p = 0; p < 7; p++) {
              const pAngle = aimAngleRef.current + (Math.random() - 0.5) * 1.2;
              particlesRef.current.push({
                x: cue.x - Math.cos(aimAngleRef.current) * cue.radius,
                y: cue.y - Math.sin(aimAngleRef.current) * cue.radius,
                vx: -Math.cos(pAngle) * (Math.random() * 2 + 1),
                vy: -Math.sin(pAngle) * (Math.random() * 2 + 1),
                life: 1.0,
                color: '#38BDF8',
              });
            }

            isBallMovingRef.current = true;
            turnCommittedRef.current = true;
            turnPocketedCountRef.current = 0;
            foulOccurredRef.current = false;
          }
        }
      }

      // Physics multi-step integration
      const moving = updatePhysics(
        balls,
        (spd) => soundSystem.playBallHit(spd),
        (spd) => soundSystem.playCushionHit(spd),
        handlePocket
      );

      isBallMovingRef.current = moving || isStrikingRef.current;

      // Turn transition when all balls come to rest
      if (turnCommittedRef.current && !moving && !isStrikingRef.current) {
        turnCommittedRef.current = false;
        const pottedCount = turnPocketedCountRef.current;
        const fouled = foulOccurredRef.current;

        if (pottedCount > 0 && !fouled) {
          const activeName = currentTurnRef.current === 1 ? player1.name : player2.name;
          setGameMessage(`${activeName} legally potted a ball! Shoot again.`);
        } else {
          const nextTurn = currentTurnRef.current === 1 ? 2 : 1;
          setCurrentTurn(nextTurn);
          currentTurnRef.current = nextTurn;
          const nextName = nextTurn === 1 ? player1.name : player2.name;
          setGameMessage(`${nextName}'s turn to strike.`);
        }

        turnPocketedCountRef.current = 0;
      }

      // --- RENDERING CANVAS ---
      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // 1. Table Frame & Cushions (Rich Mahogany Wood & Brass Trim)
      ctx.fillStyle = '#17110C';
      ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Cushions with 3D bevel
      const railGrad = ctx.createLinearGradient(0, 0, 0, RAIL_SIZE);
      railGrad.addColorStop(0, '#2D1B11');
      railGrad.addColorStop(0.5, '#422718');
      railGrad.addColorStop(1, '#1A0E08');
      ctx.fillStyle = railGrad;
      ctx.fillRect(0, 0, TABLE_WIDTH, RAIL_SIZE);
      ctx.fillRect(0, TABLE_HEIGHT - RAIL_SIZE, TABLE_WIDTH, RAIL_SIZE);
      ctx.fillRect(0, 0, RAIL_SIZE, TABLE_HEIGHT);
      ctx.fillRect(TABLE_WIDTH - RAIL_SIZE, 0, RAIL_SIZE, TABLE_HEIGHT);

      // Brass Inlaid Diamonds / Sights
      ctx.fillStyle = '#E2B144';
      for (let d = 1; d <= 7; d++) {
        if (d !== 4) {
          const dx = RAIL_SIZE + ((TABLE_WIDTH - 2 * RAIL_SIZE) / 8) * d;
          ctx.beginPath();
          ctx.arc(dx, RAIL_SIZE / 2, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(dx, TABLE_HEIGHT - RAIL_SIZE / 2, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let d = 1; d <= 3; d++) {
        const dy = RAIL_SIZE + ((TABLE_HEIGHT - 2 * RAIL_SIZE) / 4) * d;
        ctx.beginPath();
        ctx.arc(RAIL_SIZE / 2, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(TABLE_WIDTH - RAIL_SIZE / 2, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Playfield Felt Surface
      const feltColors: Record<string, string> = {
        obsidian: '#111827',
        slate: '#334155',
        midnight: '#0c1a30',
        emerald: '#064e3b',
        crimson: '#9E1B24',
      };
      ctx.fillStyle = feltColors[configRef.current.felt] || '#9E1B24';
      ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Subtle Country Flag Watermark on felt
      ctx.save();
      ctx.font = 'bold 110px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(arenaInfo.flag || '🇵🇰', TABLE_WIDTH / 2, TABLE_HEIGHT / 2);
      ctx.restore();

      // Dynamic Felt Lighting Vignette
      const feltGrad = ctx.createRadialGradient(
        TABLE_WIDTH / 2, TABLE_HEIGHT / 2, 60,
        TABLE_WIDTH / 2, TABLE_HEIGHT / 2, TABLE_WIDTH * 0.58
      );
      feltGrad.addColorStop(0, lightingModeRef.current === 'neon' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255, 255, 255, 0.06)');
      feltGrad.addColorStop(1, lightingModeRef.current === 'spotlight' ? 'rgba(0, 0, 0, 0.75)' : 'rgba(0, 0, 0, 0.42)');
      ctx.fillStyle = feltGrad;
      ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Head string baize line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(TABLE_WIDTH * 0.28, RAIL_SIZE);
      ctx.lineTo(TABLE_WIDTH * 0.28, TABLE_HEIGHT - RAIL_SIZE);
      ctx.stroke();

      // Head spot
      ctx.beginPath();
      ctx.arc(TABLE_WIDTH * 0.28, TABLE_HEIGHT / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fill();

      // 3. Draw Table Pockets (Realistic Leather Cups & Brass Rim Jaws)
      POCKETS.forEach(p => {
        // Deep pocket recess
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = '#030303';
        ctx.fill();

        // Inner shadow
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        const pocketGrad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
        pocketGrad.addColorStop(0, '#000000');
        pocketGrad.addColorStop(1, '#0c0c0c');
        ctx.fillStyle = pocketGrad;
        ctx.fill();

        // Metallic corner trim
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = configRef.current.trim === 'chrome' ? '#E2E8F0' : '#E2B144';
        ctx.stroke();
      });

      // 4. Draw Raycast Trajectory & Ghost Ball
      const cue = balls.find(b => b.number === 0);
      if (cue && !cue.pocketed && !isBallMovingRef.current && (currentTurnRef.current === 1 || modeRef.current === 'LOCAL_2P')) {
        const trajectory: AimTrajectory = calculateAimTrajectory(cue, aimAngleRef.current, balls);

        ctx.save();
        // A. Cue Aim Ray to Ghost Ball
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(trajectory.aimLineEnd.x, trajectory.aimLineEnd.y);
        ctx.stroke();

        // B. Ghost Ball at Contact Point
        if (trajectory.ghostBall) {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(trajectory.ghostBall.x, trajectory.ghostBall.y, cue.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Center target pip
          ctx.beginPath();
          ctx.arc(trajectory.ghostBall.x, trajectory.ghostBall.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }

        // C. Target Ball Deflection Path (Clean emerald ray toward pocket)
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

        // D. Cue Ball Tangent Deflection Line
        if (trajectory.cueDeflection) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(trajectory.cueDeflection.fromX, trajectory.cueDeflection.fromY);
          ctx.lineTo(trajectory.cueDeflection.toX, trajectory.cueDeflection.toY);
          ctx.stroke();
        }

        // E. Cushion Bank Reflection Guide
        if (trajectory.cushionBounce) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = '#EAB308';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(trajectory.cushionBounce.x, trajectory.cushionBounce.y);
          ctx.lineTo(trajectory.cushionBounce.endX, trajectory.cushionBounce.endY);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(trajectory.cushionBounce.x, trajectory.cushionBounce.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#EAB308';
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Draw 3D Spherical Billiard Balls with Rolling Rotation
      balls.forEach(ball => {
        if (ball.pocketed) return;

        const currentRadius = ball.radius * (ball.dropping ? Math.max(0.35, 1 - (ball.dropProgress || 0) * 0.55) : 1);
        const opacity = ball.dropping ? Math.max(0.15, 1 - (ball.dropProgress || 0) * 0.8) : 1;

        ctx.save();
        ctx.globalAlpha = opacity;

        // Soft ambient occlusion contact shadow on felt
        ctx.beginPath();
        ctx.ellipse(ball.x + 2, ball.y + 3.5, currentRadius * 0.95, currentRadius * 0.65, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();

        // Base 3D Sphere Shading
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, currentRadius, 0, Math.PI * 2);
        const sphereGrad = ctx.createRadialGradient(
          ball.x - currentRadius * 0.35, ball.y - currentRadius * 0.38, currentRadius * 0.1,
          ball.x, ball.y, currentRadius
        );

        const isStripe = ball.type === 'stripe';
        const isCue = ball.number === 0;

        if (isCue) {
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.45, '#F1F5F9');
          sphereGrad.addColorStop(0.85, '#CBD5E1');
          sphereGrad.addColorStop(1, '#64748B');
          ctx.fillStyle = sphereGrad;
          ctx.fill();

          // Cue ball red spin contact dot
          if (spinXRef.current !== 0 || spinYRef.current !== 0) {
            ctx.beginPath();
            ctx.arc(ball.x + spinXRef.current * 4, ball.y + spinYRef.current * 4, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = '#EF4444';
            ctx.fill();
          }
        } else if (!isStripe) {
          // Solid Ball
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.25, ball.color);
          sphereGrad.addColorStop(0.8, ball.color);
          sphereGrad.addColorStop(1, '#05070B');
          ctx.fillStyle = sphereGrad;
          ctx.fill();
        } else {
          // Striped Ball (White sphere with 3D tilted revolving stripe)
          sphereGrad.addColorStop(0, '#FFFFFF');
          sphereGrad.addColorStop(0.5, '#F8FAFC');
          sphereGrad.addColorStop(0.85, '#E2E8F0');
          sphereGrad.addColorStop(1, '#475569');
          ctx.fillStyle = sphereGrad;
          ctx.fill();

          // 3D Equator Stripe Band with Rotation Projection
          ctx.save();
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, currentRadius, 0, Math.PI * 2);
          ctx.clip();

          const bandThickness = currentRadius * 1.1;
          const bandOffsetY = Math.sin(ball.rotX || 0) * (currentRadius * 0.4);
          const bandAngle = (ball.rotY || 0);

          ctx.translate(ball.x, ball.y);
          ctx.rotate(bandAngle * 0.35);
          ctx.beginPath();
          ctx.rect(-currentRadius * 1.25, bandOffsetY - bandThickness / 2, currentRadius * 2.5, bandThickness);

          const stripeGrad = ctx.createLinearGradient(0, bandOffsetY - bandThickness / 2, 0, bandOffsetY + bandThickness / 2);
          stripeGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
          stripeGrad.addColorStop(0.15, ball.color);
          stripeGrad.addColorStop(0.85, ball.color);
          stripeGrad.addColorStop(1, 'rgba(0,0,0,0.4)');
          ctx.fillStyle = stripeGrad;
          ctx.fill();
          ctx.restore();
        }

        // Spherical Number Badge (Rolls into view/perspective based on rotX, rotY)
        if (ball.number > 0) {
          const rollX = ball.rotX || 0;
          const rollY = ball.rotY || 0;
          const normZ = Math.cos(rollX) * Math.cos(rollY);

          if (normZ > -0.2) {
            const offsetX = Math.sin(rollY) * (currentRadius * 0.58);
            const offsetY = Math.sin(rollX) * (currentRadius * 0.58);
            const badgeScale = Math.max(0.35, Math.min(1.0, normZ * 1.2));

            ctx.save();
            ctx.translate(ball.x + offsetX, ball.y + offsetY);
            ctx.scale(badgeScale, badgeScale);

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
            ctx.restore();
          }
        }

        // Specular glossy reflection (Aligned to overhead arena lighting)
        ctx.beginPath();
        ctx.arc(ball.x - currentRadius * 0.32, ball.y - currentRadius * 0.36, currentRadius * 0.26, 0, Math.PI * 2);
        const specGrad = ctx.createRadialGradient(
          ball.x - currentRadius * 0.32, ball.y - currentRadius * 0.36, 0,
          ball.x - currentRadius * 0.32, ball.y - currentRadius * 0.36, currentRadius * 0.26
        );
        specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        specGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.35)');
        specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = specGrad;
        ctx.fill();

        ctx.restore();
      });

      // 6. Draw Chalk Particles
      for (let p = particlesRef.current.length - 1; p >= 0; p--) {
        const pt = particlesRef.current[p];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.04;
        if (pt.life <= 0) {
          particlesRef.current.splice(p, 1);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.life * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = pt.life;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      }

      // 7. Draw Cue Stick with Smooth Strike Stroke Animation
      if (cue && !cue.pocketed && (!isBallMovingRef.current || isStrikingRef.current) && (currentTurnRef.current === 1 || modeRef.current === 'LOCAL_2P' || modeRef.current === 'AI')) {
        ctx.save();
        ctx.translate(cue.x, cue.y);
        ctx.rotate(aimAngleRef.current + Math.PI);

        // Pullback calculation: resting pullback, drag pullback, and strike forward surge
        let pullback = cue.radius + 10 + (isDraggingRef.current ? powerRef.current * 14 : powerRef.current * 4);
        if (isStrikingRef.current) {
          const maxPull = cue.radius + 10 + powerRef.current * 14;
          // Interpolate forward into cue ball
          pullback = maxPull * (1 - strikeProgressRef.current) + cue.radius * strikeProgressRef.current;
        }

        const stickLength = 350;
        const stickWidth = 6.5;

        const cueGrad = ctx.createLinearGradient(pullback, 0, pullback + stickLength, 0);
        cueGrad.addColorStop(0, '#38BDF8'); // Chalk blue tip
        cueGrad.addColorStop(0.015, '#F8FAFC'); // White ferrule
        cueGrad.addColorStop(0.04, '#1C1917'); // Ebony collar
        cueGrad.addColorStop(0.12, '#15803D'); // Emerald tournament shaft
        cueGrad.addColorStop(0.75, '#14532D'); // Deep green butt
        cueGrad.addColorStop(1, '#1C1917'); // Bumper

        ctx.fillStyle = cueGrad;
        ctx.fillRect(pullback, -stickWidth / 2, stickLength, stickWidth);

        // Subtle cue tip outline
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(pullback, -stickWidth / 2, stickLength, stickWidth);

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isSetupDone, balls, handlePocket]);

  if (!isSetupDone) {
    return (
      <div className="relative min-h-[calc(100vh-73px)] flex items-center justify-center p-6 bg-[#F0FDF4] text-[#1F1A17] select-none">
        <div className="relative z-10 w-full max-w-md p-8 rounded-3xl border border-emerald-500/30 bg-white shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-serif font-bold text-red-600">Billiards Match Setup</h2>
            <p className="text-xs text-neutral-500">Configure players, arena, and difficulty before breaking the rack.</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-neutral-600">Player 1 Name</label>
              <input
                type="text"
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                placeholder="Enter Player 1 name"
                className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 bg-[#F0FDF4] text-[#1F1A17] text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase text-neutral-600">
                {mode === 'AI' ? 'AI Bot Difficulty' : 'Player 2 Name'}
              </label>
              {mode === 'AI' ? (
                <div className="grid grid-cols-3 gap-2">
                  {(['rookie', 'pro', 'master'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setAiDifficulty(diff)}
                      className={`py-2 rounded-xl text-xs font-medium uppercase border transition-all ${aiDifficulty === diff ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-emerald-200 bg-[#F0FDF4] text-neutral-700 hover:border-emerald-300'}`}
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
                  className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 bg-[#F0FDF4] text-[#1F1A17] text-sm focus:outline-none focus:border-emerald-600"
                />
              )}
            </div>
          </div>

          <button
            onClick={startMatch}
            className="w-full py-3.5 text-xs font-semibold tracking-wider uppercase text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20"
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

    const groupLabel = isSolid ? 'Solids (1–7)' : isStripe ? 'Stripes (9–15)' : 'Unassigned';
    return { potted, remaining, groupLabel };
  };

  const renderBallPips = (playerType: 'solid' | 'stripe' | 'unassigned') => {
    const ballNumbers = playerType === 'solid'
      ? [1, 2, 3, 4, 5, 6, 7]
      : playerType === 'stripe'
      ? [9, 10, 11, 12, 13, 14, 15]
      : [1, 2, 3, 4, 5, 6, 7];

    return (
      <div className="flex items-center gap-1">
        {ballNumbers.map((num) => {
          const ball = balls.find(b => b.number === num);
          const isPocketed = ball ? ball.pocketed : false;
          const color = BALL_COLORS[num] || '#16A34A';
          const isStripe = num >= 9;

          return (
            <div
              key={num}
              title={`Ball ${num} ${isPocketed ? '(Pocketed)' : '(On Table)'}`}
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[7px] font-bold border transition-all ${
                isPocketed
                  ? 'opacity-25 border-neutral-300 bg-neutral-200 text-neutral-400 scale-90'
                  : 'opacity-100 border-black/30 shadow-xs'
              }`}
              style={{
                backgroundColor: isPocketed ? undefined : color,
                color: isStripe || num === 1 ? '#0F172A' : '#FFFFFF',
                boxShadow: isPocketed ? 'none' : 'inset -1px -1px 2px rgba(0,0,0,0.4)',
              }}
            >
              {isPocketed ? '✓' : num}
            </div>
          );
        })}
      </div>
    );
  };

  const p1Stats = getPlayerStats(player1);
  const p2Stats = getPlayerStats(player2);

  // Fullscreen Landscape Layout Container
  return (
    <div className={`relative w-full ${isFullscreenLandscape ? 'fixed inset-0 z-50 bg-[#05140D] p-2' : 'h-[calc(100vh-73px)] p-2 sm:p-4 bg-[#F0FDF4]'} flex flex-col justify-between items-center text-[#1F1A17] overflow-hidden select-none transition-all duration-300`}>
      
      {/* Mobile Orientation Hint Banner */}
      {isMobilePortrait && !isFullscreenLandscape && (
        <div className="w-full max-w-xl mb-1 bg-amber-500/15 border border-amber-500/30 rounded-xl px-3 py-1.5 flex items-center justify-between text-xs text-amber-900 shrink-0 shadow-sm animate-pulse">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-amber-600 rotate-90" />
            <span>Rotate to Landscape for full-screen table view</span>
          </div>
          <button
            onClick={toggleFullscreenLandscape}
            className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-emerald-700"
          >
            Go Landscape
          </button>
        </div>
      )}

      {/* Top Header & Scoreboard: Compact 2-column HUD / Broadcast Bar */}
      <div className={`w-full ${isFullscreenLandscape ? 'max-w-6xl py-1' : 'max-w-5xl'} z-20 shrink-0`}>
        {isFullscreenLandscape ? (
          /* Landscape Broadcast Bar */
          <div className="flex items-center justify-between gap-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-emerald-900/20 shadow-lg text-[#1F1A17]">
            {/* Player 1 summary */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base">{arenaInfo.flag || '🇵🇰'}</span>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold truncate max-w-[100px] sm:max-w-[140px]">{player1.name}</span>
                <span className="text-[10px] text-emerald-700 font-mono font-bold">Pts: {player1.score} · Left: {p1Stats.remaining}</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono uppercase font-bold shrink-0 ${currentTurn === 1 ? 'bg-emerald-600 text-white animate-pulse' : 'bg-neutral-100 text-neutral-400'}`}>
                {currentTurn === 1 ? 'SHOOTING' : 'WAITING'}
              </span>
            </div>

            {/* Center Match Status & Mode Toggles */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-neutral-700 truncate max-w-[200px] sm:max-w-xs">{gameMessage}</span>
              <div className="hidden sm:flex items-center gap-1 bg-neutral-100 p-0.5 rounded-lg">
                {(['classic', 'neon', 'spotlight'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setLightingMode(m)}
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${lightingMode === m ? 'bg-emerald-600 text-white' : 'text-neutral-600'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Player 2 summary & Exit Fullscreen */}
            <div className="flex items-center gap-2 min-w-0">
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono uppercase font-bold shrink-0 ${currentTurn === 2 ? 'bg-red-600 text-white animate-pulse' : 'bg-neutral-100 text-neutral-400'}`}>
                {currentTurn === 2 ? (mode === 'AI' ? 'AI THINKING' : 'SHOOTING') : 'WAITING'}
              </span>
              <div className="flex flex-col text-right min-w-0">
                <span className="text-xs font-bold truncate max-w-[100px] sm:max-w-[140px]">{player2.name}</span>
                <span className="text-[10px] text-red-600 font-mono font-bold">Pts: {player2.score} · Left: {p2Stats.remaining}</span>
              </div>
              <span className="text-base">{arenaInfo.opponentFlag || '🇦🇪'}</span>

              <button
                onClick={toggleFullscreenLandscape}
                title="Exit Fullscreen"
                className="p-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 ml-1 transition-colors"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Standard Portrait / Desktop Compact HUD */
          <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
            {/* Player 1 Card */}
            <div className={`p-2 sm:p-3 rounded-2xl border transition-all bg-white shadow-md flex flex-col justify-between space-y-1.5 ${currentTurn === 1 ? 'border-emerald-600 ring-2 ring-emerald-500/20' : 'border-emerald-200 opacity-90'}`}>
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base shrink-0">{arenaInfo.flag || '🇵🇰'}</span>
                  <span className="text-xs sm:text-sm font-serif font-bold text-[#1F1A17] truncate">{player1.name}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono uppercase font-bold shrink-0 ${currentTurn === 1 ? 'bg-emerald-600 text-white shadow-xs animate-pulse' : 'bg-neutral-100 text-neutral-500'}`}>
                  {currentTurn === 1 ? 'YOUR TURN' : 'WAITING'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 border-t border-emerald-100 pt-1 font-mono">
                <div>Score: <strong className="text-emerald-700">{player1.score}</strong></div>
                <div>Group: <strong className="text-red-600">{p1Stats.groupLabel}</strong></div>
                <div>Potted: <strong className="text-emerald-700">{p1Stats.potted} / 7</strong></div>
                <div>Left: <strong className="text-neutral-900">{p1Stats.remaining}</strong></div>
              </div>

              <div className="border-t border-emerald-50 pt-1 flex items-center justify-between">
                <span className="text-[9px] font-mono uppercase text-neutral-400">Balls:</span>
                {renderBallPips(player1.type)}
              </div>
            </div>

            {/* Player 2 Card */}
            <div className={`p-2 sm:p-3 rounded-2xl border transition-all bg-white shadow-md flex flex-col justify-between space-y-1.5 ${currentTurn === 2 ? 'border-emerald-600 ring-2 ring-emerald-500/20' : 'border-emerald-200 opacity-90'}`}>
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base shrink-0">{arenaInfo.opponentFlag || '🇦🇪'}</span>
                  <span className="text-xs sm:text-sm font-serif font-bold text-[#1F1A17] truncate">{player2.name}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono uppercase font-bold shrink-0 ${currentTurn === 2 ? (mode === 'AI' ? 'bg-red-600 text-white shadow-xs animate-pulse' : 'bg-emerald-600 text-white shadow-xs animate-pulse') : 'bg-neutral-100 text-neutral-500'}`}>
                  {currentTurn === 2 ? (mode === 'AI' ? 'AI THINKING...' : 'PLAYER 2') : 'WAITING'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-neutral-600 border-t border-emerald-100 pt-1 font-mono">
                <div>Score: <strong className="text-emerald-700">{player2.score}</strong></div>
                <div>Group: <strong className="text-red-600">{p2Stats.groupLabel}</strong></div>
                <div>Potted: <strong className="text-emerald-700">{p2Stats.potted} / 7</strong></div>
                <div>Left: <strong className="text-neutral-900">{p2Stats.remaining}</strong></div>
              </div>

              <div className="border-t border-emerald-50 pt-1 flex items-center justify-between">
                <span className="text-[9px] font-mono uppercase text-neutral-400">Balls:</span>
                {renderBallPips(player2.type)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Foul Alert Toast */}
      {foulAlert && (
        <div className="absolute top-20 z-50 px-4 py-2 rounded-xl bg-red-100 border border-red-300 text-red-800 text-xs font-semibold tracking-wide animate-bounce flex items-center gap-2 shadow-lg">
          <ShieldAlert className="w-4 h-4 text-red-600" />
          <span>{foulAlert}</span>
          <button onClick={() => setFoulAlert(null)} className="ml-2 text-red-600 hover:text-red-900 font-bold">×</button>
        </div>
      )}

      {/* Shot Callout Toast */}
      {shotCallout && (
        <div className="absolute top-32 z-50 px-5 py-2.5 rounded-2xl bg-emerald-500 text-white text-xs font-bold tracking-wider uppercase animate-bounce flex items-center gap-2 shadow-2xl">
          <Sparkles className="w-4 h-4" />
          <span>{shotCallout}</span>
        </div>
      )}

      {/* 2D High-Definition Pool Table Canvas - Size & Proportions Strictly Preserved */}
      <div className={`w-full ${isFullscreenLandscape ? 'max-w-[96vw] max-h-[76vh]' : 'max-w-[900px]'} aspect-[2/1] shrink-0 my-auto rounded-3xl border-4 border-emerald-900/40 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] overflow-hidden bg-neutral-950 flex items-center justify-center relative transition-all duration-300`}>
        <canvas
          ref={canvasRef}
          width={TABLE_WIDTH}
          height={TABLE_HEIGHT}
          onPointerDown={(e) => {
            if (isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2)) return;
            const canvas = e.currentTarget;
            canvas.setPointerCapture(e.pointerId);
            setIsDragging(true);
            isDraggingRef.current = true;

            const rect = canvas.getBoundingClientRect();
            const scaleX = TABLE_WIDTH / rect.width;
            const scaleY = TABLE_HEIGHT / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;

            const cue = balls.find(b => b.number === 0);
            if (cue) {
              const angle = Math.atan2(y - cue.y, x - cue.x);
              setAimAngle(angle);
              aimAngleRef.current = angle;
            }
          }}
          onPointerMove={(e) => {
            if (isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2)) return;
            const canvas = e.currentTarget;
            const rect = canvas.getBoundingClientRect();
            const scaleX = TABLE_WIDTH / rect.width;
            const scaleY = TABLE_HEIGHT / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;

            const cue = balls.find(b => b.number === 0);
            if (cue) {
              const angle = Math.atan2(y - cue.y, x - cue.x);
              setAimAngle(angle);
              aimAngleRef.current = angle;

              if (isDraggingRef.current) {
                const dx = x - cue.x;
                const dy = y - cue.y;
                const dist = Math.hypot(dx, dy);
                const calculatedPower = Math.min(10, Math.max(1, (dist - 15) / 22));
                setPower(calculatedPower);
                powerRef.current = calculatedPower;
              }
            }
          }}
          onPointerUp={(e) => {
            if (!isDraggingRef.current || (mode === 'AI' && currentTurn === 2)) return;
            setIsDragging(false);
            isDraggingRef.current = false;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {}
            strikeCue();
          }}
          onPointerCancel={() => {
            setIsDragging(false);
            isDraggingRef.current = false;
          }}
          className="w-full h-full object-contain cursor-crosshair touch-none"
        />
      </div>

      {/* Bottom Control Dock & Well-Spaced Controls */}
      <div className={`w-full ${isFullscreenLandscape ? 'max-w-4xl py-1' : 'max-w-2xl'} z-20 flex flex-col items-center gap-2 shrink-0`}>
        <div className="w-full p-2.5 sm:p-3.5 rounded-2xl border border-emerald-200 bg-white/95 backdrop-blur-md shadow-xl flex items-center justify-between gap-3 sm:gap-5">
          {/* Power Bar */}
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-xs text-neutral-600 font-mono">
              <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-500" /> Strike Power</span>
              <span className="text-emerald-700 font-semibold">{power.toFixed(1)} / 10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.1"
              value={power}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setPower(val);
                powerRef.current = val;
              }}
              className="w-full accent-emerald-600 bg-neutral-200 rounded-lg cursor-pointer h-2"
            />
          </div>

          {/* Spin Dial */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="text-xs text-neutral-600 font-mono hidden sm:inline">Spin</span>
            <div 
              title="Click or drag to apply cue ball spin (top, draw, english)"
              onClick={(e) => {
                if (mode === 'AI' && currentTurn === 2) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
                const sx = parseFloat(x.toFixed(2));
                const sy = parseFloat(y.toFixed(2));
                setSpinX(sx);
                setSpinY(sy);
                spinXRef.current = sx;
                spinYRef.current = sy;
              }}
              className="relative w-10 h-10 rounded-full border border-emerald-300 bg-[#F0FDF4] flex items-center justify-center cursor-pointer shadow-inner shrink-0"
            >
              <div 
                className="absolute w-2.5 h-2.5 rounded-full bg-emerald-600 shadow-md transition-all"
                style={{
                  transform: `translate(${spinX * 12}px, ${spinY * 12}px)`
                }}
              />
            </div>
          </div>

          {/* Strike Button */}
          <button
            onClick={strikeCue}
            disabled={isBallMovingRef.current || isStrikingRef.current || (mode === 'AI' && currentTurn === 2)}
            className="px-5 sm:px-6 py-2.5 sm:py-3 text-xs font-semibold tracking-wider uppercase text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-900/20 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Target className="w-4 h-4" />
            <span>Strike</span>
          </button>
        </div>

        {/* Bottom Utility Bar: Lighting Modes + Fullscreen Landscape Toggle */}
        <div className="flex items-center justify-between w-full px-2">
          {/* Lighting Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase text-neutral-500 font-semibold">Lighting:</span>
            <div className="flex items-center gap-1 bg-white px-2 py-0.5 rounded-xl border border-emerald-200 shadow-xs">
              {(['classic', 'neon', 'spotlight'] as const).map((modeKey) => (
                <button
                  key={modeKey}
                  onClick={() => setLightingMode(modeKey)}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider transition-all ${lightingMode === modeKey ? 'bg-emerald-600 text-white shadow-xs' : 'text-neutral-600 hover:text-neutral-900'}`}
                >
                  {modeKey}
                </button>
              ))}
            </div>
          </div>

          {/* Fullscreen Landscape Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleFullscreenLandscape}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-[11px] font-mono font-bold uppercase shadow-xs hover:bg-emerald-50 transition-colors"
            >
              {isFullscreenLandscape ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreenLandscape ? 'Exit Fullscreen' : 'Fullscreen Landscape'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
