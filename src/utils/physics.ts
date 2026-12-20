import { Ball, BallSetStyle, Pocket } from '../types';

export const TABLE_WIDTH = 900;
export const TABLE_HEIGHT = 450;
export const RAIL_SIZE = 45;
export const BALL_RADIUS = 12;

export const POCKETS: Pocket[] = [
  { x: RAIL_SIZE, y: RAIL_SIZE, radius: 22 },
  { x: TABLE_WIDTH / 2, y: RAIL_SIZE - 5, radius: 20 },
  { x: TABLE_WIDTH - RAIL_SIZE, y: RAIL_SIZE, radius: 22 },
  { x: RAIL_SIZE, y: TABLE_HEIGHT - RAIL_SIZE, radius: 22 },
  { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT - RAIL_SIZE + 5, radius: 20 },
  { x: TABLE_WIDTH - RAIL_SIZE, y: TABLE_HEIGHT - RAIL_SIZE, radius: 22 },
];

export const BALL_COLORS: { [key: number]: string } = {
  0: '#F8FAFC', // Cue
  1: '#EAB308', // Yellow (solid)
  2: '#2563EB', // Blue (solid)
  3: '#DC2626', // Red (solid)
  4: '#7C3AED', // Purple (solid)
  5: '#EA580C', // Orange (solid)
  6: '#16A34A', // Green (solid)
  7: '#881337', // Maroon (solid)
  8: '#0F172A', // Black (8-ball)
  9: '#EAB308', // Yellow stripe
  10: '#2563EB', // Blue stripe
  11: '#DC2626', // Red stripe
  12: '#7C3AED', // Purple stripe
  13: '#EA580C', // Orange stripe
  14: '#16A34A', // Green stripe
  15: '#881337', // Maroon stripe
};

export const VIBRANT_BALL_COLORS: { [key: number]: string } = {
  0: '#FFFFFF',
  1: '#FACC15',
  2: '#38BDF8',
  3: '#FB7185',
  4: '#C084FC',
  5: '#FB923C',
  6: '#4ADE80',
  7: '#F43F5E',
  8: '#18181B',
  9: '#FACC15',
  10: '#38BDF8',
  11: '#FB7185',
  12: '#C084FC',
  13: '#FB923C',
  14: '#4ADE80',
  15: '#F43F5E',
};

export function getBallColor(num: number, ballSet: BallSetStyle = 'classic'): string {
  if (num === 0) return ballSet === 'ivory' ? '#FDF6E3' : '#F8FAFC';
  if (num >= 101 && num <= 115) return '#D61F26'; // 15 Snooker Reds (1)
  if (num === 20) return '#FACC15'; // Snooker Yellow (2)
  if (num === 21) return '#16A34A'; // Snooker Green (3)
  if (num === 22) return '#A16207'; // Snooker Brown (4)
  if (num === 23) return '#2563EB'; // Snooker Blue (5)
  if (num === 24) return '#F472B6'; // Snooker Pink (6)
  if (num === 25) return '#111827'; // Snooker Black (7)
  if (ballSet === 'vibrant') return VIBRANT_BALL_COLORS[num] || BALL_COLORS[num];
  return BALL_COLORS[num] || '#9E1B24';
}

export function createInitialRack(ballSet: BallSetStyle = 'classic'): Ball[] {
  const balls: Ball[] = [];
  const radius = BALL_RADIUS;
  const startX = TABLE_WIDTH * 0.70;
  const startY = TABLE_HEIGHT / 2;
  const rowSpacing = radius * Math.sqrt(3);

  // Cue ball
  balls.push({
    id: 0,
    number: 0,
    x: TABLE_WIDTH * 0.28,
    y: startY,
    vx: 0,
    vy: 0,
    radius,
    color: getBallColor(0, ballSet),
    type: 'cue',
    pocketed: false,
    spinX: 0,
    spinY: 0,
    rotX: 0,
    rotY: 0,
    trail: [],
  });

  // Official 8-ball triangle rack: 8-ball in center, alternating solids/stripes on back corners
  const numbers = [
    [1],
    [9, 2],
    [10, 8, 3],
    [11, 4, 12, 5],
    [13, 6, 14, 7, 15],
  ];

  let ballIdx = 1;
  for (let row = 0; row < numbers.length; row++) {
    const rowBalls = numbers[row];
    const x = startX + row * rowSpacing * 0.96;
    const totalHeight = (rowBalls.length - 1) * (radius * 2 + 1.5);
    const startYForRow = startY - totalHeight / 2;

    for (let i = 0; i < rowBalls.length; i++) {
      const num = rowBalls[i];
      balls.push({
        id: ballIdx++,
        number: num,
        x,
        y: startYForRow + i * (radius * 2 + 1.5),
        vx: 0,
        vy: 0,
        radius,
        color: getBallColor(num, ballSet),
        type: num === 8 ? 'eight' : num <= 7 ? 'solid' : 'stripe',
        pocketed: false,
        spinX: 0,
        spinY: 0,
        rotX: 0,
        rotY: 0,
        trail: [],
      });
    }
  }

  return balls;
}

export interface AimTrajectory {
  aimLineEnd: { x: number; y: number };
  ghostBall: { x: number; y: number } | null;
  targetBall: Ball | null;
  targetPath: { fromX: number; fromY: number; toX: number; toY: number } | null;
  cueDeflection: { fromX: number; fromY: number; toX: number; toY: number } | null;
  cushionBounce: { x: number; y: number; endX: number; endY: number } | null;
}

export interface PhysicsCallbacks {
  onBallHit: (speed: number, ballA: Ball, ballB: Ball) => void;
  onCushionHit: (speed: number, ball: Ball) => void;
  onPocketEnter: (ball: Ball, pocketIndex: number) => void;
  onPocket: (ball: Ball) => void;
}

export function clampCueBallPosition(x: number, y: number, balls: Ball[], radius = BALL_RADIUS): { x: number; y: number; valid: boolean } {
  const minX = RAIL_SIZE + radius + 2;
  const maxX = TABLE_WIDTH - RAIL_SIZE - radius - 2;
  const minY = RAIL_SIZE + radius + 2;
  const maxY = TABLE_HEIGHT - RAIL_SIZE - radius - 2;

  const cx = Math.max(minX, Math.min(maxX, x));
  const cy = Math.max(minY, Math.min(maxY, y));

  const overlapsBall = balls.some(b => {
    if (b.number === 0 || b.pocketed || b.dropping) return false;
    return Math.hypot(b.x - cx, b.y - cy) < b.radius + radius + 2;
  });

  const overlapsPocket = POCKETS.some(p => Math.hypot(p.x - cx, p.y - cy) < p.radius + 3);
  return { x: cx, y: cy, valid: !overlapsBall && !overlapsPocket };
}

export function findSafeCueBallSpot(balls: Ball[], preferredX = TABLE_WIDTH * 0.28, preferredY = TABLE_HEIGHT / 2): { x: number; y: number } {
  const preferred = clampCueBallPosition(preferredX, preferredY, balls);
  if (preferred.valid) return { x: preferred.x, y: preferred.y };

  for (let r = 18; r <= 320; r += 18) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      const candidate = clampCueBallPosition(preferredX + Math.cos(a) * r, preferredY + Math.sin(a) * r, balls);
      if (candidate.valid) return { x: candidate.x, y: candidate.y };
    }
  }
  return { x: TABLE_WIDTH * 0.28, y: TABLE_HEIGHT / 2 };
}

export function updatePhysics(
  balls: Ball[],
  callbacks: PhysicsCallbacks
): { isMoving: boolean; maxSpeed: number } {
  let isMoving = false;
  let maxSpeed = 0;
  const SUB_STEPS = 6;
  const dt = 1 / SUB_STEPS;

  const leftBound = RAIL_SIZE;
  const rightBound = TABLE_WIDTH - RAIL_SIZE;
  const topBound = RAIL_SIZE;
  const bottomBound = TABLE_HEIGHT - RAIL_SIZE;

  const cornerCutoff = 38;
  const sideCutoff = 34;
  const halfW = TABLE_WIDTH / 2;

  for (let step = 0; step < SUB_STEPS; step++) {
    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i];
      if (ball.pocketed) continue;

      // Handle pocket dropping animation
      if (ball.dropping) {
        isMoving = true;
        ball.dropProgress = (ball.dropProgress || 0) + 0.065 * dt * 6;
        if (ball.dropTargetX !== undefined && ball.dropTargetY !== undefined) {
          ball.x += (ball.dropTargetX - ball.x) * 0.18 * dt * 6;
          ball.y += (ball.dropTargetY - ball.y) * 0.18 * dt * 6;
        }
        if ((ball.dropProgress || 0) >= 1) {
          ball.pocketed = true;
          ball.dropping = false;
          ball.vx = 0;
          ball.vy = 0;
          ball.trail = [];
          callbacks.onPocket(ball);
        }
        continue;
      }

      // Check pockets
      let enteringPocket = false;
      for (let pIdx = 0; pIdx < POCKETS.length; pIdx++) {
        const p = POCKETS[pIdx];
        const dx = ball.x - p.x;
        const dy = ball.y - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < p.radius) {
          ball.dropping = true;
          ball.dropProgress = 0;
          ball.dropTargetX = p.x;
          ball.dropTargetY = p.y;
          ball.vx *= 0.28;
          ball.vy *= 0.28;
          enteringPocket = true;
          isMoving = true;
          callbacks.onPocketEnter(ball, pIdx);
          break;
        }
      }
      if (enteringPocket) continue;

      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > maxSpeed) maxSpeed = speed;

      // Move ball
      if (speed > 0.025) {
        isMoving = true;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Smooth 3D sphere rolling rotation
        const rollSpeed = (speed * dt) / ball.radius;
        const dirX = ball.vx / speed;
        const dirY = ball.vy / speed;
        ball.rotX = ((ball.rotX || 0) + dirY * rollSpeed) % (Math.PI * 2);
        ball.rotY = ((ball.rotY || 0) - dirX * rollSpeed) % (Math.PI * 2);

        // Continuous smooth rolling friction + low-speed settle cutoff
        const rollingDecel = 0.0085 * dt;
        const drag = Math.pow(0.9994, dt);
        const newSpeed = Math.max(0, (speed - rollingDecel) * drag);

        if (newSpeed <= 0.025) {
          ball.vx = 0;
          ball.vy = 0;
        } else {
          const ratio = newSpeed / speed;
          ball.vx *= ratio;
          ball.vy *= ratio;
        }
      } else {
        ball.vx = 0;
        ball.vy = 0;
      }

      // Cushion collisions with pocket jaw protection & english bounce
      const inTopLeftCushion = ball.x >= leftBound + cornerCutoff && ball.x <= halfW - sideCutoff;
      const inTopRightCushion = ball.x >= halfW + sideCutoff && ball.x <= rightBound - cornerCutoff;
      const inBottomLeftCushion = ball.x >= leftBound + cornerCutoff && ball.x <= halfW - sideCutoff;
      const inBottomRightCushion = ball.x >= halfW + sideCutoff && ball.x <= rightBound - cornerCutoff;
      const inLeftCushion = ball.y >= topBound + cornerCutoff && ball.y <= bottomBound - cornerCutoff;
      const inRightCushion = ball.y >= topBound + cornerCutoff && ball.y <= bottomBound - cornerCutoff;

      const restitution = 0.83;
      const cushionDamp = 0.98;
      const englishShift = ball.type === 'cue' ? (ball.spinX || 0) * 0.45 : 0;

      // Left Rail
      if (ball.x - ball.radius < leftBound) {
        if (inLeftCushion) {
          ball.x = leftBound + ball.radius;
          ball.vx = Math.abs(ball.vx) * restitution;
          ball.vy = ball.vy * cushionDamp + englishShift;
          if (ball.type === 'cue') ball.spinX *= 0.4;
          if (speed > 0.5) callbacks.onCushionHit(speed, ball);
        } else {
          const nearTopCorner = ball.y < topBound + cornerCutoff;
          const nearBottomCorner = ball.y > bottomBound - cornerCutoff;
          if ((nearTopCorner && ball.y - topBound > ball.radius) || (nearBottomCorner && bottomBound - ball.y > ball.radius)) {
            ball.x = leftBound + ball.radius;
            ball.vx = Math.abs(ball.vx) * restitution;
            if (speed > 0.5) callbacks.onCushionHit(speed, ball);
          }
        }
      }

      // Right Rail
      if (ball.x + ball.radius > rightBound) {
        if (inRightCushion) {
          ball.x = rightBound - ball.radius;
          ball.vx = -Math.abs(ball.vx) * restitution;
          ball.vy = ball.vy * cushionDamp - englishShift;
          if (ball.type === 'cue') ball.spinX *= 0.4;
          if (speed > 0.5) callbacks.onCushionHit(speed, ball);
        } else {
          const nearTopCorner = ball.y < topBound + cornerCutoff;
          const nearBottomCorner = ball.y > bottomBound - cornerCutoff;
          if ((nearTopCorner && ball.y - topBound > ball.radius) || (nearBottomCorner && bottomBound - ball.y > ball.radius)) {
            ball.x = rightBound - ball.radius;
            ball.vx = -Math.abs(ball.vx) * restitution;
            if (speed > 0.5) callbacks.onCushionHit(speed, ball);
          }
        }
      }

      // Top Rail
      if (ball.y - ball.radius < topBound) {
        if (inTopLeftCushion || inTopRightCushion) {
          ball.y = topBound + ball.radius;
          ball.vy = Math.abs(ball.vy) * restitution;
          ball.vx = ball.vx * cushionDamp + englishShift;
          if (ball.type === 'cue') ball.spinX *= 0.4;
          if (speed > 0.5) callbacks.onCushionHit(speed, ball);
        }
      }

      // Bottom Rail
      if (ball.y + ball.radius > bottomBound) {
        if (inBottomLeftCushion || inBottomRightCushion) {
          ball.y = bottomBound - ball.radius;
          ball.vy = -Math.abs(ball.vy) * restitution;
          ball.vx = ball.vx * cushionDamp - englishShift;
          if (ball.type === 'cue') ball.spinX *= 0.4;
          if (speed > 0.5) callbacks.onCushionHit(speed, ball);
        }
      }

      // Safety table bounds clamp (prevents out-of-bounds glitch outside pockets)
      if (!ball.dropping) {
        if (ball.x < leftBound - 6 || ball.x > rightBound + 6 || ball.y < topBound - 6 || ball.y > bottomBound + 6) {
          ball.x = Math.max(leftBound + ball.radius, Math.min(rightBound - ball.radius, ball.x));
          ball.y = Math.max(topBound + ball.radius, Math.min(bottomBound - ball.radius, ball.y));
        }
      }

      // Ball-to-ball elastic collisions
      for (let j = i + 1; j < balls.length; j++) {
        const other = balls[j];
        if (other.pocketed || other.dropping) continue;

        const dx = other.x - ball.x;
        const dy = other.y - ball.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.radius + other.radius;

        if (dist < minDist && dist > 0.001) {
          const overlap = 0.5 * (minDist - dist);
          const nx = dx / dist;
          const ny = dy / dist;

          ball.x -= nx * overlap;
          ball.y -= ny * overlap;
          other.x += nx * overlap;
          other.y += ny * overlap;

          const kx = ball.vx - other.vx;
          const ky = ball.vy - other.vy;
          const normalVel = nx * kx + ny * ky;

          if (normalVel > 0) {
            const ballRestitution = 0.96;
            const p = (1 + ballRestitution) * normalVel * 0.5;

            ball.vx -= p * nx;
            ball.vy -= p * ny;
            other.vx += p * nx;
            other.vy += p * ny;

            // Topspin / Backspin follow & draw physics
            if (ball.type === 'cue' && ball.spinY) {
              // spinY < 0 = topspin (follow forward), spinY > 0 = backspin (draw backward)
              const followForce = -ball.spinY * 1.8;
              ball.vx += nx * followForce;
              ball.vy += ny * followForce;
              ball.spinY *= 0.25;
            }
            if (other.type === 'cue' && other.spinY) {
              const followForce = -other.spinY * 1.8;
              other.vx -= nx * followForce;
              other.vy -= ny * followForce;
              other.spinY *= 0.25;
            }

            const impactSpeed = Math.hypot(kx, ky);
            if (impactSpeed > 0.35) {
              callbacks.onBallHit(impactSpeed, ball, other);
            }
          }
        }
      }
    }
  }

  // Record smooth velocity trail points once per frame for fast-moving balls
  for (const ball of balls) {
    if (ball.pocketed || ball.dropping) {
      ball.trail = [];
      continue;
    }
    const spd = Math.hypot(ball.vx, ball.vy);
    if (!ball.trail) ball.trail = [];
    if (spd > 3.2) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 7) ball.trail.shift();
    } else if (ball.trail.length > 0) {
      ball.trail.shift();
    }
  }

  return { isMoving, maxSpeed };
}

/**
 * Raycast trajectory for ghost ball, deflection lines, and cushion bank guide
 */
export function calculateAimTrajectory(
  cueBall: Ball,
  aimAngle: number,
  balls: Ball[]
): AimTrajectory {
  const cos = Math.cos(aimAngle);
  const sin = Math.sin(aimAngle);
  const maxDistance = 680;

  let closestHitDist = maxDistance;
  let targetBall: Ball | null = null;
  let ghostBallPos: { x: number; y: number } | null = null;

  const leftBound = RAIL_SIZE + cueBall.radius;
  const rightBound = TABLE_WIDTH - RAIL_SIZE - cueBall.radius;
  const topBound = RAIL_SIZE + cueBall.radius;
  const bottomBound = TABLE_HEIGHT - RAIL_SIZE - cueBall.radius;

  for (const b of balls) {
    if (b.number === 0 || b.pocketed || b.dropping) continue;

    const dx = b.x - cueBall.x;
    const dy = b.y - cueBall.y;
    const t = dx * cos + dy * sin;
    if (t <= 0) continue;

    const d2 = dx * dx + dy * dy - t * t;
    const collisionDist = cueBall.radius + b.radius;
    const collisionDist2 = collisionDist * collisionDist;

    if (d2 < collisionDist2) {
      const halfChord = Math.sqrt(collisionDist2 - d2);
      const hitDist = t - halfChord;

      if (hitDist > 0 && hitDist < closestHitDist) {
        closestHitDist = hitDist;
        targetBall = b;
      }
    }
  }

  let aimLineEnd = {
    x: cueBall.x + cos * closestHitDist,
    y: cueBall.y + sin * closestHitDist,
  };

  let targetPath: { fromX: number; fromY: number; toX: number; toY: number } | null = null;
  let cueDeflection: { fromX: number; fromY: number; toX: number; toY: number } | null = null;
  let cushionBounce: { x: number; y: number; endX: number; endY: number } | null = null;

  if (targetBall) {
    ghostBallPos = {
      x: cueBall.x + cos * closestHitDist,
      y: cueBall.y + sin * closestHitDist,
    };
    aimLineEnd = ghostBallPos;

    const nx = targetBall.x - ghostBallPos.x;
    const ny = targetBall.y - ghostBallPos.y;
    const nDist = Math.hypot(nx, ny) || 1;
    const normX = nx / nDist;
    const normY = ny / nDist;

    const targetLen = 145;
    targetPath = {
      fromX: targetBall.x,
      fromY: targetBall.y,
      toX: targetBall.x + normX * targetLen,
      toY: targetBall.y + normY * targetLen,
    };

    const tangentX = -normY;
    const tangentY = normX;
    const cueDotTan = cos * tangentX + sin * tangentY;
    const cueTanDirX = tangentX * (cueDotTan >= 0 ? 1 : -1);
    const cueTanDirY = tangentY * (cueDotTan >= 0 ? 1 : -1);
    const defLen = 70 * Math.abs(cueDotTan);

    cueDeflection = {
      fromX: ghostBallPos.x,
      fromY: ghostBallPos.y,
      toX: ghostBallPos.x + cueTanDirX * defLen,
      toY: ghostBallPos.y + cueTanDirY * defLen,
    };
  } else {
    let minCushionT = maxDistance;
    let hitNormal = { x: 0, y: 0 };

    if (cos > 0.001) {
      const t = (rightBound - cueBall.x) / cos;
      if (t > 0 && t < minCushionT) {
        minCushionT = t;
        hitNormal = { x: -1, y: 0 };
      }
    } else if (cos < -0.001) {
      const t = (leftBound - cueBall.x) / cos;
      if (t > 0 && t < minCushionT) {
        minCushionT = t;
        hitNormal = { x: 1, y: 0 };
      }
    }

    if (sin > 0.001) {
      const t = (bottomBound - cueBall.y) / sin;
      if (t > 0 && t < minCushionT) {
        minCushionT = t;
        hitNormal = { x: 0, y: -1 };
      }
    } else if (sin < -0.001) {
      const t = (topBound - cueBall.y) / sin;
      if (t > 0 && t < minCushionT) {
        minCushionT = t;
        hitNormal = { x: 0, y: 1 };
      }
    }

    if (minCushionT < maxDistance) {
      const hitX = cueBall.x + cos * minCushionT;
      const hitY = cueBall.y + sin * minCushionT;
      aimLineEnd = { x: hitX, y: hitY };

      const dot = cos * hitNormal.x + sin * hitNormal.y;
      const refX = cos - 2 * dot * hitNormal.x;
      const refY = sin - 2 * dot * hitNormal.y;
      const bounceLen = 95;

      cushionBounce = {
        x: hitX,
        y: hitY,
        endX: hitX + refX * bounceLen,
        endY: hitY + refY * bounceLen,
      };
    }
  }

  return {
    aimLineEnd,
    ghostBall: ghostBallPos,
    targetBall,
    targetPath,
    cueDeflection,
    cushionBounce,
  };
}

/**
 * Check if line segment (ax, ay) -> (bx, by) is blocked by another ball
 */
function isPathBlocked(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  balls: Ball[],
  ignoreIds: number[],
  clearanceRadius = BALL_RADIUS * 1.95
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1) return false;
  const len = Math.sqrt(len2);
  const ux = dx / len;
  const uy = dy / len;

  for (const b of balls) {
    if (b.pocketed || b.dropping || ignoreIds.includes(b.number)) continue;
    const vx = b.x - ax;
    const vy = b.y - ay;
    const proj = vx * ux + vy * uy;
    if (proj <= 4 || proj >= len - 4) continue;
    const perp2 = vx * vx + vy * vy - proj * proj;
    if (perp2 < clearanceRadius * clearanceRadius) return true;
  }
  return false;
}

/**
 * Smart AI Shot Calculator:
 * Evaluates legal targets against all 6 pockets using ghost-ball alignment & line-of-sight.
 */
export function computeSmartAIShot(
  cueBall: Ball,
  balls: Ball[],
  aiGroup: 'solid' | 'stripe' | 'unassigned',
  difficulty: 'casual' | 'pro' | 'master'
): { angle: number; powerPercent: number; targetNumber: number | null } {
  const activeBalls = balls.filter(b => b.number > 0 && !b.pocketed && !b.dropping);

  let legalTargets = activeBalls.filter(b => {
    if (aiGroup === 'solid') return b.type === 'solid';
    if (aiGroup === 'stripe') return b.type === 'stripe';
    return b.type === 'solid' || b.type === 'stripe';
  });

  if (legalTargets.length === 0) {
    const eight = activeBalls.find(b => b.number === 8);
    legalTargets = eight ? [eight] : activeBalls;
  }

  let bestScore = -Infinity;
  let bestAngle = 0;
  let bestPower = 62;
  let bestTargetNum: number | null = legalTargets[0]?.number ?? null;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const toPocketX = pocket.x - target.x;
      const toPocketY = pocket.y - target.y;
      const distToPocket = Math.hypot(toPocketX, toPocketY);
      if (distToPocket < 1) continue;

      const pDirX = toPocketX / distToPocket;
      const pDirY = toPocketY / distToPocket;

      // Ghost ball contact point behind target ball
      const contactDist = cueBall.radius + target.radius;
      const ghostX = target.x - pDirX * contactDist;
      const ghostY = target.y - pDirY * contactDist;

      // Skip ghost positions outside playable rails
      if (
        ghostX < RAIL_SIZE + 6 ||
        ghostX > TABLE_WIDTH - RAIL_SIZE - 6 ||
        ghostY < RAIL_SIZE + 6 ||
        ghostY > TABLE_HEIGHT - RAIL_SIZE - 6
      ) {
        continue;
      }

      const toGhostX = ghostX - cueBall.x;
      const toGhostY = ghostY - cueBall.y;
      const distToGhost = Math.hypot(toGhostX, toGhostY);
      if (distToGhost < 1) continue;

      const cDirX = toGhostX / distToGhost;
      const cDirY = toGhostY / distToGhost;

      // Cut angle alignment (dot = 1.0 straight shot, < 0.15 impossible thin cut)
      const alignment = cDirX * pDirX + cDirY * pDirY;
      if (alignment < 0.22) continue;

      const cueBlocked = isPathBlocked(cueBall.x, cueBall.y, ghostX, ghostY, balls, [0, target.number]);
      const targetBlocked = isPathBlocked(target.x, target.y, pocket.x, pocket.y, balls, [0, target.number]);
      if (cueBlocked || targetBlocked) continue;

      const score = alignment * 120 - distToPocket * 0.14 - distToGhost * 0.1;
      if (score > bestScore) {
        bestScore = score;
        bestAngle = Math.atan2(toGhostY, toGhostX);
        bestPower = Math.min(88, Math.max(42, Math.round(40 + (distToGhost + distToPocket) * 0.085)));
        bestTargetNum = target.number;
      }
    }
  }

  // Fallback: hit closest unobstructed legal ball safely if no direct pocket shot is open
  if (bestScore === -Infinity && legalTargets.length > 0) {
    let minD = Infinity;
    for (const target of legalTargets) {
      const blocked = isPathBlocked(cueBall.x, cueBall.y, target.x, target.y, balls, [0, target.number], BALL_RADIUS * 1.8);
      const d = Math.hypot(target.x - cueBall.x, target.y - cueBall.y) + (blocked ? 400 : 0);
      if (d < minD) {
        minD = d;
        bestAngle = Math.atan2(target.y - cueBall.y, target.x - cueBall.x);
        bestPower = 54;
        bestTargetNum = target.number;
      }
    }
  }

  // Natural human-like aim variance by difficulty
  const spread =
    difficulty === 'casual'
      ? (Math.random() - 0.5) * 0.16
      : difficulty === 'pro'
      ? (Math.random() - 0.5) * 0.055
      : (Math.random() - 0.5) * 0.015;

  return {
    angle: bestAngle + spread,
    powerPercent: bestPower,
    targetNumber: bestTargetNum,
  };
}
