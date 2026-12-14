import { Ball, Pocket } from '../types';

export const TABLE_WIDTH = 900;
export const TABLE_HEIGHT = 450;
export const RAIL_SIZE = 45;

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
  2: '#3B82F6', // Blue (solid)
  3: '#EF4444', // Red (solid)
  4: '#A855F7', // Purple (solid)
  5: '#F97316', // Orange (solid)
  6: '#22C55E', // Green (solid)
  7: '#991B1B', // Maroon (solid)
  8: '#0F172A', // Black (8-ball)
  9: '#EAB308', // Yellow stripe
  10: '#3B82F6', // Blue stripe
  11: '#EF4444', // Red stripe
  12: '#A855F7', // Purple stripe
  13: '#F97316', // Orange stripe
  14: '#22C55E', // Green stripe
  15: '#991B1B', // Maroon stripe
};

export function createInitialRack(): Ball[] {
  const balls: Ball[] = [];
  const radius = 12;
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
    color: BALL_COLORS[0],
    type: 'cue',
    pocketed: false,
    spinX: 0,
    spinY: 0,
  });

  // Rack configuration (standard 15 balls, 8-ball in center of row 3)
  const rackOrder = [
    1, 9, 2, 10,
    3, 8, 4,
    11, 5,
    6
  ];
  // Let's use a standard 5-row triangle setup
  const numbers = [
    [1],
    [9, 2],
    [10, 8, 3],
    [11, 4, 12, 5],
    [13, 6, 14, 7, 15]
  ];

  let ballIdx = 1;
  for (let row = 0; row < numbers.length; row++) {
    const rowBalls = numbers[row];
    const x = startX + row * rowSpacing * 0.95;
    const totalHeight = (rowBalls.length - 1) * (radius * 2 + 2);
    const startYForRow = startY - totalHeight / 2;

    for (let i = 0; i < rowBalls.length; i++) {
      const num = rowBalls[i];
      balls.push({
        id: ballIdx++,
        number: num,
        x,
        y: startYForRow + i * (radius * 2 + 2),
        vx: 0,
        vy: 0,
        radius,
        color: BALL_COLORS[num],
        type: num === 8 ? 'eight' : num <= 7 ? 'solid' : 'stripe',
        pocketed: false,
        spinX: 0,
        spinY: 0,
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

export function updatePhysics(
  balls: Ball[],
  onBallHit: (speed: number) => void,
  onCushionHit: (speed: number) => void,
  onPocket: (ball: Ball) => void
): boolean {
  let isMoving = false;
  const SUB_STEPS = 6;
  const dt = 1 / SUB_STEPS;

  const leftBound = RAIL_SIZE;
  const rightBound = TABLE_WIDTH - RAIL_SIZE;
  const topBound = RAIL_SIZE;
  const bottomBound = TABLE_HEIGHT - RAIL_SIZE;

  // Pocket jaw cutoffs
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
        ball.dropProgress = (ball.dropProgress || 0) + 0.05 * dt * 6;
        if (ball.dropTargetX !== undefined && ball.dropTargetY !== undefined) {
          ball.x += (ball.dropTargetX - ball.x) * 0.15 * dt * 6;
          ball.y += (ball.dropTargetY - ball.y) * 0.15 * dt * 6;
        }
        if ((ball.dropProgress || 0) >= 1) {
          ball.pocketed = true;
          ball.dropping = false;
          ball.vx = 0;
          ball.vy = 0;
          onPocket(ball);
        }
        continue;
      }

      // Check pockets
      let enteringPocket = false;
      for (const p of POCKETS) {
        const dx = ball.x - p.x;
        const dy = ball.y - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist < p.radius) {
          ball.dropping = true;
          ball.dropProgress = 0;
          ball.dropTargetX = p.x;
          ball.dropTargetY = p.y;
          ball.vx *= 0.3;
          ball.vy *= 0.3;
          enteringPocket = true;
          isMoving = true;
          break;
        }
      }
      if (enteringPocket) continue;

      const speed = Math.hypot(ball.vx, ball.vy);

      // Move ball
      if (speed > 0.012) {
        isMoving = true;
        ball.x += (ball.vx * dt);
        ball.y += (ball.vy * dt);

        // Smooth 3D sphere rolling rotation (proportional to distance traveled)
        const rollSpeed = speed * dt / ball.radius;
        const dirX = ball.vx / speed;
        const dirY = ball.vy / speed;
        ball.rotX = ((ball.rotX || 0) + dirY * rollSpeed) % (Math.PI * 2);
        ball.rotY = ((ball.rotY || 0) - dirX * rollSpeed) % (Math.PI * 2);

        // Continuous smooth rolling friction: constant deceleration + minor aerodynamic drag
        const rollingDecel = 0.007 * dt;
        const drag = Math.pow(0.9995, dt);
        const newSpeed = Math.max(0, (speed - rollingDecel) * drag);

        if (newSpeed <= 0.012) {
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

      // Cushion collisions with pocket jaw protection
      const inTopLeftCushion = ball.x >= leftBound + cornerCutoff && ball.x <= halfW - sideCutoff;
      const inTopRightCushion = ball.x >= halfW + sideCutoff && ball.x <= rightBound - cornerCutoff;
      const inBottomLeftCushion = ball.x >= leftBound + cornerCutoff && ball.x <= halfW - sideCutoff;
      const inBottomRightCushion = ball.x >= halfW + sideCutoff && ball.x <= rightBound - cornerCutoff;
      const inLeftCushion = ball.y >= topBound + cornerCutoff && ball.y <= bottomBound - cornerCutoff;
      const inRightCushion = ball.y >= topBound + cornerCutoff && ball.y <= bottomBound - cornerCutoff;

      const restitution = 0.82;
      const cushionDamp = 0.98;

      // Left Rail
      if (ball.x - ball.radius < leftBound) {
        if (inLeftCushion) {
          ball.x = leftBound + ball.radius;
          ball.vx = Math.abs(ball.vx) * restitution;
          ball.vy *= cushionDamp;
          if (speed > 0.6) onCushionHit(speed);
        } else {
          // Near corner pocket jaws: subtle angle deflection towards center or into pocket
          const nearTopCorner = ball.y < topBound + cornerCutoff;
          const nearBottomCorner = ball.y > bottomBound - cornerCutoff;
          if (nearTopCorner && ball.y - topBound > ball.radius) {
            ball.x = leftBound + ball.radius;
            ball.vx = Math.abs(ball.vx) * restitution;
          } else if (nearBottomCorner && bottomBound - ball.y > ball.radius) {
            ball.x = leftBound + ball.radius;
            ball.vx = Math.abs(ball.vx) * restitution;
          }
        }
      }

      // Right Rail
      if (ball.x + ball.radius > rightBound) {
        if (inRightCushion) {
          ball.x = rightBound - ball.radius;
          ball.vx = -Math.abs(ball.vx) * restitution;
          ball.vy *= cushionDamp;
          if (speed > 0.6) onCushionHit(speed);
        } else {
          const nearTopCorner = ball.y < topBound + cornerCutoff;
          const nearBottomCorner = ball.y > bottomBound - cornerCutoff;
          if (nearTopCorner && ball.y - topBound > ball.radius) {
            ball.x = rightBound - ball.radius;
            ball.vx = -Math.abs(ball.vx) * restitution;
          } else if (nearBottomCorner && bottomBound - ball.y > ball.radius) {
            ball.x = rightBound - ball.radius;
            ball.vx = -Math.abs(ball.vx) * restitution;
          }
        }
      }

      // Top Rail
      if (ball.y - ball.radius < topBound) {
        if (inTopLeftCushion || inTopRightCushion) {
          ball.y = topBound + ball.radius;
          ball.vy = Math.abs(ball.vy) * restitution;
          ball.vx *= cushionDamp;
          if (speed > 0.6) onCushionHit(speed);
        }
      }

      // Bottom Rail
      if (ball.y + ball.radius > bottomBound) {
        if (inBottomLeftCushion || inBottomRightCushion) {
          ball.y = bottomBound - ball.radius;
          ball.vy = -Math.abs(ball.vy) * restitution;
          ball.vx *= cushionDamp;
          if (speed > 0.6) onCushionHit(speed);
        }
      }

      // Ball-to-ball collisions
      for (let j = i + 1; j < balls.length; j++) {
        const other = balls[j];
        if (other.pocketed || other.dropping) continue;

        const dx = other.x - ball.x;
        const dy = other.y - ball.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.radius + other.radius;

        if (dist < minDist && dist > 0.001) {
          // Precise overlap resolution
          const overlap = 0.5 * (minDist - dist);
          const nx = dx / dist;
          const ny = dy / dist;

          ball.x -= nx * overlap;
          ball.y -= ny * overlap;
          other.x += nx * overlap;
          other.y += ny * overlap;

          // Elastic collision impulse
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

            // Spin interaction: apply backspin/topspin follow & draw
            if (ball.type === 'cue' && ball.spinY) {
              const spinMag = ball.spinY * 0.45;
              ball.vx += nx * spinMag;
              ball.vy += ny * spinMag;
              ball.spinY *= 0.4; // Spin dissipates on impact
            }

            const impactSpeed = Math.hypot(kx, ky);
            if (impactSpeed > 0.4) {
              onBallHit(impactSpeed);
            }
          }
        }
      }
    }
  }

  return isMoving;
}

/**
 * Calculates high-accuracy ghost ball position, deflection lines, and target direction
 */
export function calculateAimTrajectory(
  cueBall: Ball,
  aimAngle: number,
  balls: Ball[]
): AimTrajectory {
  const cos = Math.cos(aimAngle);
  const sin = Math.sin(aimAngle);
  const maxDistance = 600;

  let closestHitDist = maxDistance;
  let targetBall: Ball | null = null;
  let ghostBallPos: { x: number; y: number } | null = null;

  const leftBound = RAIL_SIZE + cueBall.radius;
  const rightBound = TABLE_WIDTH - RAIL_SIZE - cueBall.radius;
  const topBound = RAIL_SIZE + cueBall.radius;
  const bottomBound = TABLE_HEIGHT - RAIL_SIZE - cueBall.radius;

  // 1. Raycast against all active balls
  for (const b of balls) {
    if (b.number === 0 || b.pocketed || b.dropping) continue;

    const dx = b.x - cueBall.x;
    const dy = b.y - cueBall.y;
    // Project vector onto ray
    const t = dx * cos + dy * sin;
    if (t <= 0) continue; // Behind cue ball

    // Perpendicular distance squared
    const d2 = (dx * dx + dy * dy) - t * t;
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

    // Normal vector from ghost ball to target ball
    const nx = targetBall.x - ghostBallPos.x;
    const ny = targetBall.y - ghostBallPos.y;
    const nDist = Math.hypot(nx, ny) || 1;
    const normX = nx / nDist;
    const normY = ny / nDist;

    // Target ball path length
    const targetLen = 140;
    targetPath = {
      fromX: targetBall.x,
      fromY: targetBall.y,
      toX: targetBall.x + normX * targetLen,
      toY: targetBall.y + normY * targetLen,
    };

    // Cue ball deflection along tangent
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
    // Raycast against cushions for bank guide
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

      // Reflect direction
      const dot = cos * hitNormal.x + sin * hitNormal.y;
      const refX = cos - 2 * dot * hitNormal.x;
      const refY = sin - 2 * dot * hitNormal.y;
      const bounceLen = 90;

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
