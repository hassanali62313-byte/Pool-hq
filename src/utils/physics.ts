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

export function updatePhysics(
  balls: Ball[],
  onBallHit: (speed: number) => void,
  onCushionHit: (speed: number) => void,
  onPocket: (ball: Ball) => void
): boolean {
  let isMoving = false;
  const friction = 0.985;
  const minSpeed = 0.02;
  const minCushionSpeed = 0.5;

  const leftBound = RAIL_SIZE;
  const rightBound = TABLE_WIDTH - RAIL_SIZE;
  const topBound = RAIL_SIZE;
  const bottomBound = TABLE_HEIGHT - RAIL_SIZE;

  for (let i = 0; i < balls.length; i++) {
    const ball = balls[i];
    if (ball.pocketed) continue;

    // Check pockets
    let pocketed = false;
    for (const p of POCKETS) {
      const dx = ball.x - p.x;
      const dy = ball.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < p.radius) {
        ball.pocketed = true;
        ball.vx = 0;
        ball.vy = 0;
        pocketed = true;
        onPocket(ball);
        break;
      }
    }
    if (pocketed) continue;

    // Move ball
    if (Math.abs(ball.vx) > minSpeed || Math.abs(ball.vy) > minSpeed) {
      isMoving = true;
      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.vx *= friction;
      ball.vy *= friction;

      if (Math.abs(ball.vx) < minSpeed) ball.vx = 0;
      if (Math.abs(ball.vy) < minSpeed) ball.vy = 0;
    }

    // Cushion collisions (accounting for pocket openings where rails don't block)
    const isNearPocketX = POCKETS.some((p: Pocket) => Math.abs(ball.x - p.x) < p.radius + 10);
    const isNearPocketY = POCKETS.some((p: Pocket) => Math.abs(ball.y - p.y) < p.radius + 10);

    // Left rail
    if (ball.x - ball.radius < leftBound && !isNearPocketY) {
      ball.x = leftBound + ball.radius;
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = -ball.vx * 0.8;
      if (speed > minCushionSpeed) onCushionHit(speed);
    }
    // Right rail
    else if (ball.x + ball.radius > rightBound && !isNearPocketY) {
      ball.x = rightBound - ball.radius;
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = -ball.vx * 0.8;
      if (speed > minCushionSpeed) onCushionHit(speed);
    }

    // Top rail
    if (ball.y - ball.radius < topBound && !isNearPocketX) {
      ball.y = topBound + ball.radius;
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vy = -ball.vy * 0.8;
      if (speed > minCushionSpeed) onCushionHit(speed);
    }
    // Bottom rail
    else if (ball.y + ball.radius > bottomBound && !isNearPocketX) {
      ball.y = bottomBound - ball.radius;
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vy = -ball.vy * 0.8;
      if (speed > minCushionSpeed) onCushionHit(speed);
    }

    // Ball-to-ball collisions
    for (let j = i + 1; j < balls.length; j++) {
      const other = balls[j];
      if (other.pocketed) continue;

      const dx = other.x - ball.x;
      const dy = other.y - ball.y;
      const dist = Math.hypot(dx, dy);
      const minDist = ball.radius + other.radius;

      if (dist < minDist) {
        // Overlap resolution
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
        const p = 2 * (nx * kx + ny * ky) / 2;

        ball.vx -= p * nx * 0.95;
        ball.vy -= p * ny * 0.95;
        other.vx += p * nx * 0.95;
        other.vy += p * ny * 0.95;

        const impactSpeed = Math.hypot(kx, ky);
        if (impactSpeed > 0.5) {
          onBallHit(impactSpeed);
        }
      }
    }
  }

  return isMoving;
}
