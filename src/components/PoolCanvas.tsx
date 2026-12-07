import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameMode, TableConfig, Ball, Player, TrickShot } from '../types';
import { TABLE_WIDTH, TABLE_HEIGHT, RAIL_SIZE, POCKETS, createInitialRack, updatePhysics } from '../utils/physics';
import { TRICK_SHOTS } from './TrickShotSelector';
import { soundSystem } from '../utils/audio';
import { RotateCcw, ArrowLeft, Target, Award, Timer as TimerIcon } from 'lucide-react';

interface PoolCanvasProps {
  mode: GameMode;
  config: TableConfig;
  onReturnToLobby: () => void;
  onGameOver: (title: string, message: string) => void;
  selectedTrick?: TrickShot | null;
}

export const PoolCanvas: React.FC<PoolCanvasProps> = ({
  mode,
  config,
  onReturnToLobby,
  onGameOver,
  selectedTrick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [player1, setPlayer1] = useState<Player>({ name: 'Executive Player', type: 'unassigned', score: 0 });
  const [player2, setPlayer2] = useState<Player>({ name: mode === 'AI' ? 'Noir AI Opponent' : 'Rival Player', type: 'unassigned', score: 0 });
  const [currentTurn, setCurrentTurn] = useState<1 | 2>(1);
  const [isAiming, setIsAiming] = useState<boolean>(false);
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [power, setPower] = useState<number>(5);
  const [spinX, setSpinX] = useState<number>(0);
  const [spinY, setSpinY] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string>('Break the rack to begin');
  const [timeLeft,setTimeLeft] = useState<number>(60);
  const [score, setScore] = useState<number>(0);

  const isBallMovingRef = useRef<boolean>(false);
  const turnCommittedRef = useRef<boolean>(false);

  // Initialize balls based on mode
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
        }))
      ];
      setBalls(b);
      setGameMessage(selectedTrick.title);
    } else {
      setBalls(createInitialRack());
      setGameMessage('Break the rack. Player 1 to strike.');
    }

    if (mode === 'TIMED_PRACTICE') {
      setTimeLeft(60);
      setScore(0);
    }
  }, [mode, selectedTrick]);

  // Timed practice countdown
  useEffect(() => {
    if (mode !== 'TIMED_PRACTICE') return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onGameOver('Time Expired', `Practice session ended with a final score of ${score} points.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, score, onGameOver]);

  const handlePocket = useCallback((ball: Ball) => {
    soundSystem.playPocketDrop();
    if (ball.type === 'cue') {
      // Scratch
      setTimeout(() => {
        const cue = balls.find(b => b.number === 0);
        if (cue) {
          cue.x = TABLE_WIDTH * 0.28;
          cue.y = TABLE_HEIGHT / 2;
          cue.vx = 0;
          cue.vy = 0;
          cue.pocketed = false;
        }
      }, 500);
      setGameMessage('Scratched! Cue ball repositioned.');
    } else if (ball.type === 'eight') {
      if (mode === 'TRICKS') {
        onGameOver('Puzzle Solved!', 'You successfully completed the trick shot challenge.');
      } else {
        const p = currentTurn === 1 ? player1 : player2;
        onGameOver('Game Over', `${p.name} potted the 8-ball.`);
      }
    } else {
      if (mode === 'TIMED_PRACTICE') {
        setScore(s => s + 100);
      }
    }
  }, [balls, currentTurn, mode, onGameOver, player1, player2]);

  // AI Turn handler
  useEffect(() => {
    if (mode === 'AI' && currentTurn === 2 && !isBallMovingRef.current) {
      const timer = setTimeout(() => {
        const cue = balls.find(b => b.number === 0);
        const target = balls.find(b => !b.pocketed && b.number !== 0);
        if (cue && target) {
          const dx = target.x - cue.x;
          const dy = target.y - cue.y;
          const angle = Math.atan2(dy, dx);
          const hitPower = 8;
          cue.vx = Math.cos(angle) * hitPower;
          cue.vy = Math.sin(angle) * hitPower;
          soundSystem.playCueStrike(hitPower);
          isBallMovingRef.current = true;
          turnCommittedRef.current = true;
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [mode, currentTurn, balls]);

  // Main Physics and Render loop
  useEffect(() => {
    let animationFrameId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Update physics
      const moving = updatePhysics(
        balls,
        (spd) => soundSystem.playBallHit(spd),
        (spd) => soundSystem.playCushionHit(spd),
        handlePocket
      );

      isBallMovingRef.current = moving;

      if (turnCommittedRef.current && !moving) {
        turnCommittedRef.current = false;
        setCurrentTurn(t => (t === 1 ? 2 : 1));
        setGameMessage(`Player ${currentTurn === 1 ? 2 : 1}'s turn`);
      }

      // Clear canvas
      ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

      // Draw Table Felt
      const feltColors: Record<string, string> = {
        obsidian: '#111827',
        slate: '#334155',
        midnight: '#0c1a30',
        emerald: '#064e3b',
      };
      ctx.fillStyle = feltColors[config.felt] || '#111827';
      ctx.fillRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Draw Wooden Rails & Metal Trim
      const trimColors: Record<string, string> = {
        brass: '#D4AF37',
        chrome: '#E2E8F0',
        rosegold: '#B76E79',
        bronze: '#CD7F32',
      };
      const trimColor = trimColors[config.trim] || '#D4AF37';

      ctx.fillStyle = '#1e1b18'; // Dark walnut wood
      ctx.fillRect(0, 0, TABLE_WIDTH, RAIL_SIZE); // Top rail
      ctx.fillRect(0, TABLE_HEIGHT - RAIL_SIZE, TABLE_WIDTH, RAIL_SIZE); // Bottom rail
      ctx.fillRect(0, 0, RAIL_SIZE, TABLE_HEIGHT); // Left rail
      ctx.fillRect(TABLE_WIDTH - RAIL_SIZE, 0, RAIL_SIZE, TABLE_HEIGHT); // Right rail

      // Metal trim outline
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(RAIL_SIZE, RAIL_SIZE, TABLE_WIDTH - 2 * RAIL_SIZE, TABLE_HEIGHT - 2 * RAIL_SIZE);

      // Draw Pockets
      POCKETS.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#030712';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = trimColor;
        ctx.stroke();
      });

      // Draw Balls
      balls.forEach(ball => {
        if (ball.pocketed) return;

        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ball.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#00000040';
        ctx.stroke();

        // Number label or stripe
        if (ball.number > 0) {
          if (ball.type === 'stripe') {
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius * 0.6, 0, Math.PI * 2);
            ctx.fillStyle = '#F8FAFC';
            ctx.fill();
          }
          ctx.fillStyle = ball.number === 8 || ball.type === 'stripe' ? '#0F172A' : '#F8FAFC';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ball.number.toString(), ball.x, ball.y);
        }
      });

      // Draw Aiming Line & Ghost Ball if aiming
      const cue = balls.find(b => b.number === 0);
      if (cue && !cue.pocketed && isAiming && !isBallMovingRef.current && currentTurn === 1) {
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        const aimLength = 200;
        const endX = cue.x + Math.cos(aimAngle) * aimLength;
        const endY = cue.y + Math.sin(aimAngle) * aimLength;
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Ghost ball preview
        ctx.beginPath();
        ctx.arc(endX, endY, cue.radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#F59E0B80';
        ctx.stroke();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [balls, isAiming, aimAngle, config, currentTurn, handlePocket]);

  // Cue strike action
  const strikeCue = () => {
    const cue = balls.find(b => b.number === 0);
    if (!cue || cue.pocketed || isBallMovingRef.current) return;

    soundSystem.playCueStrike(power);
    cue.vx = -Math.cos(aimAngle) * (power * 1.8);
    cue.vy = -Math.sin(aimAngle) * (power * 1.8);
    cue.spinX = spinX;
    cue.spinY = spinY;

    isBallMovingRef.current = true;
    turnCommittedRef.current = true;
    setIsAiming(false);
  };

  return (
    <div className="relative min-h-[calc(100vh-73px)] flex flex-col items-center justify-center p-6 bg-neutral-950 text-neutral-100 select-none overflow-hidden">
      {/* Ambient Rain / Noir Lighting background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(217,119,6,0.12)_0%,transparent_70%)] pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl space-y-6">
        {/* Top Header HUD */}
        <div className="flex items-center justify-between p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 backdrop-blur">
          <div className="flex items-center gap-4">
            <button
              onClick={onReturnToLobby}
              className="p-2 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-sm font-serif font-medium text-amber-400">
                {mode === 'AI' ? 'Executive Match vs AI' : mode === 'LOCAL_2P' ? 'Pass & Play Lounge' : mode === 'TRICKS' ? 'Trick Shot Puzzle' : 'Timed Practice'}
              </h2>
              <p className="text-xs text-neutral-400">{gameMessage}</p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs">
            {mode === 'TIMED_PRACTICE' ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-950">
                <TimerIcon className="w-4 h-4 text-amber-400" />
                <span className="font-mono text-amber-400">{timeLeft}s</span>
                <span className="text-neutral-600">·</span>
                <span>Score: {score}</span>
              </div>
            ) : (
              <div className="flex items-center gap-4 font-medium">
                <span className={currentTurn === 1 ? 'text-amber-400 underline underline-offset-4' : 'text-neutral-400'}>
                  {player1.name} (Turn 1)
                </span>
                <span className="text-neutral-700">VS</span>
                <span className={currentTurn === 2 ? 'text-amber-400 underline underline-offset-4' : 'text-neutral-400'}>
                  {player2.name} (Turn 2)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Pool Table Canvas */}
        <div className="relative flex justify-center p-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur shadow-2xl">
          <canvas
            ref={canvasRef}
            width={TABLE_WIDTH}
            height={TABLE_HEIGHT}
            onMouseDown={(e) => {
              if (currentTurn !== 1 || isBallMovingRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              const cue = balls.find(b => b.number === 0);
              if (cue) {
                const angle = Math.atan2(y - cue.y, x - cue.x);
                setAimAngle(angle);
                setIsAiming(true);
              }
            }}
            onMouseMove={(e) => {
              if (!isAiming) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              const cue = balls.find(b => b.number === 0);
              if (cue) {
                const angle = Math.atan2(y - cue.y, x - cue.x);
                setAimAngle(angle);
              }
            }}
            onMouseUp={() => {
              if (isAiming) setIsAiming(false);
            }}
            className="rounded-lg shadow-2xl cursor-crosshair max-w-full h-auto"
          />
        </div>

        {/* Watch-Inspired Minimalist Controls & Power / Spin HUD */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-neutral-800 bg-neutral-900/60 backdrop-blur items-center">
          {/* Power Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-neutral-400 font-mono">
              <span>Strike Power</span>
              <span className="text-amber-400">{power.toFixed(1)} / 10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.1"
              value={power}
              onChange={(e) => setPower(parseFloat(e.target.value))}
              className="w-full accent-amber-400 bg-neutral-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Cue Spin Control (English) */}
          <div className="flex items-center justify-center gap-4">
            <div className="text-xs text-neutral-400 font-mono">Cue Spin (English)</div>
            <div 
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
                setSpinX(parseFloat(x.toFixed(2)));
                setSpinY(parseFloat(y.toFixed(2)));
              }}
              className="relative w-12 h-12 rounded-full border border-neutral-700 bg-neutral-950 flex items-center justify-center cursor-pointer shadow-inner"
            >
              <div 
                className="absolute w-2 h-2 rounded-full bg-amber-400 shadow-lg shadow-amber-400/50 transition-all"
                style={{
                  transform: `translate(${spinX * 16}px, ${spinY * 16}px)`
                }}
              />
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-end">
            <button
              onClick={strikeCue}
              disabled={isBallMovingRef.current || currentTurn !== 1}
              className="w-full md:w-auto px-6 py-3 text-xs font-medium tracking-wider uppercase text-neutral-900 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-amber-400/10 flex items-center justify-center gap-2"
            >
              <Target className="w-4 h-4" />
              <span>Strike Cue Ball</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
