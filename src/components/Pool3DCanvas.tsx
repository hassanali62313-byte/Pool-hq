import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameMode, TableConfig, Ball, Player, TrickShot } from '../types';
import { POCKETS, BALL_COLORS, createInitialRack, updatePhysics, TABLE_WIDTH, TABLE_HEIGHT, RAIL_SIZE } from '../utils/physics';
import { soundSystem } from '../utils/audio';
import { RotateCcw, ArrowLeft, Target, Award, Timer as TimerIcon, Eye, Volume2, VolumeX } from 'lucide-react';

interface Pool3DCanvasProps {
  mode: GameMode;
  config: TableConfig;
  onReturnToLobby: () => void;
  onGameOver: (title: string, message: string) => void;
  selectedTrick?: TrickShot | null;
}

export const Pool3DCanvas: React.FC<Pool3DCanvasProps> = ({
  mode,
  config,
  onReturnToLobby,
  onGameOver,
  selectedTrick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [player1, setPlayer1] = useState<Player>({ name: 'Executive Player', type: 'unassigned', score: 0 });
  const [player2, setPlayer2] = useState<Player>({ name: mode === 'AI' ? 'Noir AI Opponent' : 'Rival Player', type: 'unassigned', score: 0 });
  const [currentTurn, setCurrentTurn] = useState<1 | 2>(1);
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [power, setPower] = useState<number>(5);
  const [spinX, setSpinX] = useState<number>(0);
  const [spinY, setSpinY] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string>('Break the rack to begin');
  const [cameraMode, setCameraMode] = useState<'aim' | 'tactical' | 'tracking'>('aim');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [score, setScore] = useState<number>(0);

  const isBallMovingRef = useRef<boolean>(false);
  const turnCommittedRef = useRef<boolean>(false);
  const aimActiveRef = useRef<boolean>(false);
  const mousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Initialize balls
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

  // Three.js scene initialization and render loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0f);
    scene.fog = new THREE.FogExp2(0x090a0f, 0.015);

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000);
    
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Environment Lighting
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const keyLight = new THREE.SpotLight(0xfff5e6, 4.0);
    keyLight.position.set(0, 18, 0);
    keyLight.angle = Math.PI / 3;
    keyLight.penumbra = 0.8;
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0001;
    scene.add(keyLight);

    // Procedural Table Construction (Three.js 3D Group)
    const tableGroup = new THREE.Group();

    // Felt surface
    const feltColors: Record<string, number> = {
      obsidian: 0x111827,
      slate: 0x334155,
      midnight: 0x0c1a30,
      emerald: 0x064e3b,
    };
    const feltColor = feltColors[config.felt] || 0x111827;
    const feltGeo = new THREE.PlaneGeometry(TABLE_WIDTH / 30, TABLE_HEIGHT / 30);
    const feltMat = new THREE.MeshStandardMaterial({ color: feltColor, roughness: 0.9, metalness: 0.1 });
    const feltMesh = new THREE.Mesh(feltGeo, feltMat);
    feltMesh.rotation.x = -Math.PI / 2;
    feltMesh.receiveShadow = true;
    tableGroup.add(feltMesh);

    // Wooden Rails & Trim
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1f140f, roughness: 0.4, metalness: 0.2 });
    const trimColors: Record<string, number> = {
      brass: 0xd4af37,
      chrome: 0xe2e8f0,
      rosegold: 0xb76e79,
      bronze: 0xcd7f32,
    };
    const trimColor = trimColors[config.trim] || 0xd4af37;
    const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.2, metalness: 0.8 });

    // Table frame box
    const frameGeo = new THREE.BoxGeometry((TABLE_WIDTH + 40) / 30, 0.8, (TABLE_HEIGHT + 40) / 30);
    const frameMesh = new THREE.Mesh(frameGeo, railMat);
    frameMesh.position.y = -0.4;
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    tableGroup.add(frameMesh);

    scene.add(tableGroup);

    // Create 3D Ball Meshes
    const ballMeshes: THREE.Mesh[] = [];
    const sphereGeo = new THREE.SphereGeometry(12 / 30, 32, 32);

    balls.forEach((ball) => {
      // Generate canvas texture for ball number/color
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = ball.color;
        ctx.fillRect(0, 0, 128, 128);
        if (ball.type === 'stripe') {
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 32, 128, 64);
        }
        if (ball.number > 0) {
          ctx.beginPath();
          ctx.arc(64, 64, 28, 0, Math.PI * 2);
          ctx.fillStyle = ball.type === 'stripe' ? '#0F172A' : '#F8FAFC';
          ctx.fill();
          ctx.fillStyle = ball.type === 'stripe' ? '#F8FAFC' : '#0F172A';
          ctx.font = 'bold 32px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ball.number.toString(), 64, 64);
        }
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;

      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.1,
        metalness: 0.1,
      });

      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      scene.add(mesh);
      ballMeshes.push(mesh);
    });

    // 3D Cue Stick
    const cueGeo = new THREE.CylinderGeometry(0.04, 0.08, 12, 16);
    cueGeo.rotateX(Math.PI / 2);
    const cueMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.3, metalness: 0.2 });
    const cueMesh = new THREE.Mesh(cueGeo, cueMat);
    cueMesh.castShadow = true;
    scene.add(cueMesh);

    // Mouse interaction for aiming
    const handleMouseDown = () => {
      if (currentTurn !== 1 || isBallMovingRef.current) return;
      aimActiveRef.current = true;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mousePosRef.current = {
        x: ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
        y: -((e.clientY - rect.top) / container.clientHeight) * 2 + 1,
      };

      if (aimActiveRef.current) {
        const cue = balls[0];
        if (cue) {
          // Convert mouse position to table plane angle
          const cueScreenX = TABLE_WIDTH / 2; // Approximate center mapping
          const cueScreenY = TABLE_HEIGHT / 2;
          const angle = Math.atan2(e.clientY - cueScreenY, e.clientX - cueScreenX);
          setAimAngle(angle);
        }
      }
    };

    const handleMouseUp = () => {
      aimActiveRef.current = false;
    };

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // Animation Loop
    let frameId = 0;
    const clock = new THREE.Clock();

    function tick() {
      const delta = clock.getDelta();

      // Physics update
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

      // Sync 3D ball positions with physics state
      balls.forEach((ball, idx) => {
        const mesh = ballMeshes[idx];
        if (!mesh) return;
        if (ball.pocketed) {
          mesh.visible = false;
        } else {
          mesh.visible = true;
          // Map 2D table coordinates to 3D Three.js coordinates centered at 0,0
          const x3d = (ball.x - TABLE_WIDTH / 2) / 30;
          const z3d = (ball.y - TABLE_HEIGHT / 2) / 30;
          mesh.position.set(x3d, 0.4, z3d);
        }
      });

      // Update 3D Cue Stick position relative to cue ball
      const cueBall = balls[0];
      if (cueBall && !cueBall.pocketed && !isBallMovingRef.current && currentTurn === 1) {
        cueMesh.visible = true;
        const cx = (cueBall.x - TABLE_WIDTH / 2) / 30;
        const cz = (cueBall.y - TABLE_HEIGHT / 2) / 30;
        const distance = 1.5 + power * 0.15; // Pull back distance based on power
        cueMesh.position.set(
          cx - Math.cos(aimAngle) * distance,
          0.6,
          cz - Math.sin(aimAngle) * distance
        );
        cueMesh.rotation.y = -aimAngle;
      } else {
        cueMesh.visible = false;
      }

      // Camera positioning based on mode
      const cueX = cueBall ? (cueBall.x - TABLE_WIDTH / 2) / 30 : 0;
      const cueZ = cueBall ? (cueBall.y - TABLE_HEIGHT / 2) / 30 : 0;

      if (cameraMode === 'tactical') {
        camera.position.set(0, 16, 0.1);
        camera.lookAt(0, 0, 0);
      } else if (cameraMode === 'tracking' || isBallMovingRef.current) {
        camera.position.set(0, 13, 11);
        camera.lookAt(0, 0, 0);
      } else {
        // Full table angled overview (50 degree tilt) showing all 6 pockets and all balls
        camera.position.set(0, 13.5, 11);
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        // Paced loop for software WebGL
        setTimeout(tick, 50);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [balls, aimAngle, cameraMode, config, currentTurn, handlePocket, power]);

  // Strike action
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
  };

  return (
    <div className="relative w-full h-[calc(100vh-73px)] flex flex-col justify-between items-center p-3 md:p-4 bg-neutral-950 overflow-hidden select-none">
      {/* Top Header HUD */}
      <div className="w-full max-w-4xl z-20 flex items-center justify-between p-3 rounded-xl border border-neutral-800/80 bg-neutral-900/80 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button
            onClick={onReturnToLobby}
            className="p-2 rounded-lg border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-sm font-serif font-medium text-amber-400">
              {mode === 'AI' ? '3D Executive Match vs AI' : mode === 'LOCAL_2P' ? '3D Pass & Play' : mode === 'TRICKS' ? '3D Trick Shot' : '3D Timed Practice'}
            </h2>
            <p className="text-xs text-neutral-400">{gameMessage}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setBalls(createInitialRack());
              setCurrentTurn(1);
              setScore(0);
              setTimeLeft(60);
              setGameMessage('Rack reset. Player 1 to strike.');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-800 bg-neutral-950 text-neutral-300 hover:text-amber-400 text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Rack</span>
          </button>

          {/* Camera View Switcher */}
          <div className="hidden sm:flex items-center gap-1 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
            {[
              { id: 'aim', label: 'Aiming' },
              { id: 'tracking', label: 'Cinematic' },
              { id: 'tactical', label: 'Tactical' },
            ].map((cam) => (
              <button
                key={cam.id}
                onClick={() => setCameraMode(cam.id as 'aim' | 'tactical' | 'tracking')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${cameraMode === cam.id ? 'bg-amber-400 text-neutral-950' : 'text-neutral-400 hover:text-neutral-100'}`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-lg border border-neutral-800 bg-neutral-950 hover:bg-neutral-800 text-neutral-300"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-neutral-500" />}
          </button>
        </div>
      </div>

      {/* 3D WebGL Viewport Container (Centered, 2:1 aspect ratio, sits between header & controls) */}
      <div ref={mountRef} className="w-full max-w-[850px] aspect-[2/1] my-auto rounded-2xl border border-neutral-800 shadow-2xl overflow-hidden" />

      {/* Bottom Control Dock */}
      <div className="w-full max-w-2xl z-20 p-3 rounded-2xl border border-neutral-800/80 bg-neutral-900/80 backdrop-blur-md shadow-2xl flex items-center justify-between gap-4">
        {/* Power Slider */}
        <div className="flex-1 space-y-1">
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

        {/* Spin Control (English) */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-400 font-mono">Spin</span>
          <div 
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
              const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
              setSpinX(parseFloat(x.toFixed(2)));
              setSpinY(parseFloat(y.toFixed(2)));
            }}
            className="relative w-10 h-10 rounded-full border border-neutral-700 bg-neutral-950 flex items-center justify-center cursor-pointer shadow-inner"
          >
            <div 
              className="absolute w-2 h-2 rounded-full bg-amber-400 shadow-lg shadow-amber-400/50 transition-all"
              style={{
                transform: `translate(${spinX * 12}px, ${spinY * 12}px)`
              }}
            />
          </div>
        </div>

        {/* Strike Button */}
        <button
          onClick={strikeCue}
          disabled={isBallMovingRef.current || currentTurn !== 1}
          className="px-6 py-3 text-xs font-medium tracking-wider uppercase text-neutral-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-amber-400/10 flex items-center gap-2 whitespace-nowrap"
        >
          <Target className="w-4 h-4" />
          <span>Strike</span>
        </button>
      </div>
    </div>
  );
};
