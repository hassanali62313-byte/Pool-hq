import { AIDifficulty, Ball, SnookerBallKind, SnookerPhase } from '../types';
import { POCKETS, RAIL_SIZE, TABLE_HEIGHT, TABLE_WIDTH } from './physics';

export const SNOOKER_BALL_RADIUS = 9.5;
export const SNOOKER_PLAYFIELD_W = TABLE_WIDTH - 2 * RAIL_SIZE; // 810
export const SNOOKER_CENTER_Y = TABLE_HEIGHT / 2; // 225
export const SNOOKER_BAULK_X = RAIL_SIZE + SNOOKER_PLAYFIELD_W * 0.21; // ~215.1
export const SNOOKER_D_RADIUS = 56;

export interface SnookerSpot {
  kind: Exclude<SnookerBallKind, 'cue' | 'red'>;
  number: number;
  value: number;
  label: string;
  color: string;
  x: number;
  y: number;
}

export const SNOOKER_SPOTS: SnookerSpot[] = [
  {
    kind: 'yellow',
    number: 20,
    value: 2,
    label: 'Yellow',
    color: '#FACC15',
    x: SNOOKER_BAULK_X,
    y: SNOOKER_CENTER_Y + SNOOKER_D_RADIUS,
  },
  {
    kind: 'green',
    number: 21,
    value: 3,
    label: 'Green',
    color: '#16A34A',
    x: SNOOKER_BAULK_X,
    y: SNOOKER_CENTER_Y - SNOOKER_D_RADIUS,
  },
  {
    kind: 'brown',
    number: 22,
    value: 4,
    label: 'Brown',
    color: '#A16207',
    x: SNOOKER_BAULK_X,
    y: SNOOKER_CENTER_Y,
  },
  {
    kind: 'blue',
    number: 23,
    value: 5,
    label: 'Blue',
    color: '#2563EB',
    x: TABLE_WIDTH / 2,
    y: SNOOKER_CENTER_Y,
  },
  {
    kind: 'pink',
    number: 24,
    value: 6,
    label: 'Pink',
    color: '#F472B6',
    x: RAIL_SIZE + SNOOKER_PLAYFIELD_W * 0.72,
    y: SNOOKER_CENTER_Y,
  },
  {
    kind: 'black',
    number: 25,
    value: 7,
    label: 'Black',
    color: '#111827',
    x: TABLE_WIDTH - RAIL_SIZE - 62,
    y: SNOOKER_CENTER_Y,
  },
];

export const SNOOKER_COLORS_ASC = [...SNOOKER_SPOTS].sort((a, b) => a.value - b.value);
export const SNOOKER_COLORS_DESC = [...SNOOKER_SPOTS].sort((a, b) => b.value - a.value);

export function getSnookerBallLabel(ball: Ball): string {
  if (ball.number === 0) return 'Cue Ball';
  if (ball.snookerKind === 'red' || ball.type === 'snooker_red') return 'Red (1)';
  const spot = SNOOKER_SPOTS.find(s => s.number === ball.number);
  return spot ? `${spot.label} (${spot.value})` : `Ball (${ball.snookerValue || 1})`;
}

export function getPhaseLabel(phase: SnookerPhase, finalColorValue: number): string {
  if (phase === 'RED') return 'RED (1 pt)';
  if (phase === 'COLOR') return 'ANY COLOR (2–7)';
  if (phase === 'RESPOTTED_BLACK') return 'BLACK (7) · Tie-Break';
  const spot = SNOOKER_SPOTS.find(s => s.value === finalColorValue);
  return spot ? `${spot.label.toUpperCase()} (${spot.value})` : 'CLEARANCE';
}

export function createInitialSnookerRack(): Ball[] {
  const balls: Ball[] = [];
  const r = SNOOKER_BALL_RADIUS;

  // Cue ball starts inside the D
  balls.push({
    id: 0,
    number: 0,
    x: SNOOKER_BAULK_X - 24,
    y: SNOOKER_CENTER_Y + 14,
    vx: 0,
    vy: 0,
    radius: r,
    color: '#F8FAFC',
    type: 'cue',
    snookerKind: 'cue',
    snookerValue: 0,
    pocketed: false,
    spinX: 0,
    spinY: 0,
    rotX: 0,
    rotY: 0,
    trail: [],
  });

  // 6 Color Balls on their official WPBSA spots
  for (const spot of SNOOKER_SPOTS) {
    balls.push({
      id: spot.number,
      number: spot.number,
      x: spot.x,
      y: spot.y,
      vx: 0,
      vy: 0,
      radius: r,
      color: spot.color,
      type: 'snooker_color',
      snookerKind: spot.kind,
      snookerValue: spot.value,
      pocketed: false,
      spinX: 0,
      spinY: 0,
      rotX: 0,
      rotY: 0,
      trail: [],
    });
  }

  // 15 Red Balls (1 pt each) in 5-row triangle behind Pink spot
  const pinkSpot = SNOOKER_SPOTS.find(s => s.kind === 'pink')!;
  const apexX = pinkSpot.x + r * 2 + 3.5;
  const rowSpacing = r * Math.sqrt(3) + 0.5;
  const ballSpacing = r * 2 + 1.1;

  let redNum = 101;
  for (let row = 0; row < 5; row++) {
    const count = row + 1;
    const x = apexX + row * rowSpacing;
    const totalH = (count - 1) * ballSpacing;
    const startY = SNOOKER_CENTER_Y - totalH / 2;

    for (let i = 0; i < count; i++) {
      const n = redNum++;
      balls.push({
        id: n,
        number: n,
        x,
        y: startY + i * ballSpacing,
        vx: 0,
        vy: 0,
        radius: r,
        color: '#D61F26',
        type: 'snooker_red',
        snookerKind: 'red',
        snookerValue: 1,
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

/**
 * Clamp Cue Ball strictly inside the official Baulk "D" semicircle without overlapping other balls.
 */
export function clampSnookerCueBallInD(
  x: number,
  y: number,
  balls: Ball[],
  radius = SNOOKER_BALL_RADIUS
): { x: number; y: number; valid: boolean } {
  const maxX = SNOOKER_BAULK_X;
  const cxClamped = Math.min(maxX, Math.max(SNOOKER_BAULK_X - SNOOKER_D_RADIUS, x));
  const dx = cxClamped - SNOOKER_BAULK_X;
  const dy = y - SNOOKER_CENTER_Y;
  const dist = Math.hypot(dx, dy);

  let fx = cxClamped;
  let fy = y;
  if (dist > SNOOKER_D_RADIUS) {
    const scale = SNOOKER_D_RADIUS / dist;
    fx = SNOOKER_BAULK_X + dx * scale;
    fy = SNOOKER_CENTER_Y + dy * scale;
  }

  // Ensure inside table rails just in case
  fx = Math.max(RAIL_SIZE + radius + 2, Math.min(SNOOKER_BAULK_X, fx));
  fy = Math.max(RAIL_SIZE + radius + 2, Math.min(TABLE_HEIGHT - RAIL_SIZE - radius - 2, fy));

  const overlaps = balls.some(b => {
    if (b.number === 0 || b.pocketed || b.dropping) return false;
    return Math.hypot(b.x - fx, b.y - fy) < b.radius + radius + 1.5;
  });

  return { x: fx, y: fy, valid: !overlaps };
}

export function findSafeSnookerDSpot(balls: Ball[]): { x: number; y: number } {
  const candidates = [
    { x: SNOOKER_BAULK_X - 24, y: SNOOKER_CENTER_Y + 14 },
    { x: SNOOKER_BAULK_X - 24, y: SNOOKER_CENTER_Y - 14 },
    { x: SNOOKER_BAULK_X - 36, y: SNOOKER_CENTER_Y },
    { x: SNOOKER_BAULK_X - 18, y: SNOOKER_CENTER_Y + 32 },
    { x: SNOOKER_BAULK_X - 18, y: SNOOKER_CENTER_Y - 32 },
  ];
  for (const pt of candidates) {
    const res = clampSnookerCueBallInD(pt.x, pt.y, balls);
    if (res.valid) return { x: res.x, y: res.y };
  }
  for (let r = 8; r <= SNOOKER_D_RADIUS - 4; r += 8) {
    for (let a = Math.PI * 0.55; a <= Math.PI * 1.45; a += Math.PI / 10) {
      const res = clampSnookerCueBallInD(SNOOKER_BAULK_X + Math.cos(a) * r, SNOOKER_CENTER_Y + Math.sin(a) * r, balls);
      if (res.valid) return { x: res.x, y: res.y };
    }
  }
  return { x: SNOOKER_BAULK_X - 24, y: SNOOKER_CENTER_Y };
}

function isSpotClear(x: number, y: number, balls: Ball[], radius: number, ignoreId: number): boolean {
  if (
    x < RAIL_SIZE + radius + 2 ||
    x > TABLE_WIDTH - RAIL_SIZE - radius - 2 ||
    y < RAIL_SIZE + radius + 2 ||
    y > TABLE_HEIGHT - RAIL_SIZE - radius - 2
  ) {
    return false;
  }
  return !balls.some(b => {
    if (b.number === ignoreId || b.pocketed || b.dropping) return false;
    return Math.hypot(b.x - x, b.y - y) < b.radius + radius + 1.5;
  });
}

/**
 * Official WPBSA Re-spotting Rule:
 * 1. Own spot
 * 2. Highest available color spot (Black -> Pink -> Blue -> Brown -> Green -> Yellow)
 * 3. Closest clear position along center line behind own spot toward top cushion (or forward fallback)
 */
export function findSnookerRespotPosition(ball: Ball, balls: Ball[]): { x: number; y: number } {
  const r = ball.radius || SNOOKER_BALL_RADIUS;
  const ownSpot = SNOOKER_SPOTS.find(s => s.number === ball.number);
  if (ownSpot && isSpotClear(ownSpot.x, ownSpot.y, balls, r, ball.number)) {
    return { x: ownSpot.x, y: ownSpot.y };
  }

  for (const spot of SNOOKER_COLORS_DESC) {
    if (isSpotClear(spot.x, spot.y, balls, r, ball.number)) {
      return { x: spot.x, y: spot.y };
    }
  }

  const startX = ownSpot ? ownSpot.x : TABLE_WIDTH / 2;
  for (let step = 4; step <= 400; step += 4) {
    if (isSpotClear(startX + step, SNOOKER_CENTER_Y, balls, r, ball.number)) {
      return { x: startX + step, y: SNOOKER_CENTER_Y };
    }
  }
  for (let step = 4; step <= 400; step += 4) {
    if (isSpotClear(startX - step, SNOOKER_CENTER_Y, balls, r, ball.number)) {
      return { x: startX - step, y: SNOOKER_CENTER_Y };
    }
  }
  return { x: startX, y: SNOOKER_CENTER_Y };
}

/**
 * Compute remaining potential points on the table (Red + Black = 8 per red + remaining colors)
 */
export function computeSnookerPointsRemaining(
  balls: Ball[],
  phase: SnookerPhase,
  finalColorValue: number
): number {
  const redsLeft = balls.filter(b => b.type === 'snooker_red' && !b.pocketed).length;
  const redPoints = redsLeft * 8; // 1 + 7 (black) max per red
  const freeColorBonus = phase === 'COLOR' ? 7 : 0;

  let colorPoints = 0;
  for (const spot of SNOOKER_COLORS_ASC) {
    const onTable = balls.some(b => b.number === spot.number && !b.pocketed);
    if (redsLeft > 0) {
      if (onTable) colorPoints += spot.value;
    } else if (phase === 'RESPOTTED_BLACK') {
      if (spot.value === 7) colorPoints += 7;
    } else if (onTable && spot.value >= finalColorValue) {
      colorPoints += spot.value;
    }
  }

  return redPoints + freeColorBonus + colorPoints;
}

export function getLowestFinalColorValue(balls: Ball[]): number {
  for (const spot of SNOOKER_COLORS_ASC) {
    const active = balls.find(b => b.number === spot.number && !b.pocketed);
    if (active) return spot.value;
  }
  return 7;
}

export interface SnookerTurnResolution {
  foul: boolean;
  foulReason: string | null;
  foulPenaltyPoints: number;
  pointsScored: number;
  continueBreak: boolean;
  nextTurn: 1 | 2;
  nextPhase: SnookerPhase;
  nextFinalColorValue: number;
  respotBallNumbers: number[];
  ballInHandInDFor: 1 | 2 | null;
  foulChoiceFor: 1 | 2 | null;
  frameOver: boolean;
  winnerTurn: 1 | 2 | null;
  triggerRespottedBlack: boolean;
}

/**
 * Evaluate a completed Snooker shot according to official WPBSA rules.
 */
export function evaluateSnookerTurn(params: {
  phase: SnookerPhase;
  finalColorValue: number;
  shooterTurn: 1 | 2;
  p1Score: number;
  p2Score: number;
  balls: Ball[]; // current state after pockets set pocketed=true
  firstHit: Ball | null;
  pocketedBalls: Ball[];
  scratched: boolean;
  isPractice: boolean;
}): SnookerTurnResolution {
  const {
    phase,
    finalColorValue,
    shooterTurn,
    p1Score,
    p2Score,
    balls,
    firstHit,
    pocketedBalls,
    scratched,
    isPractice,
  } = params;

  const otherTurn: 1 | 2 = shooterTurn === 1 ? 2 : 1;
  const nonCuePotted = pocketedBalls.filter(b => b.number > 0);
  const redsRemaining = balls.filter(b => b.type === 'snooker_red' && !b.pocketed).length;

  const ballOnValue =
    phase === 'RED' ? 1 : phase === 'COLOR' ? 4 : phase === 'RESPOTTED_BLACK' ? 7 : finalColorValue;

  const firstHitVal = firstHit ? firstHit.snookerValue || 1 : 0;
  const maxPottedVal = nonCuePotted.reduce((m, b) => Math.max(m, b.snookerValue || 1), 0);

  // Determine legality of first ball hit
  let hitLegalFirst = false;
  if (firstHit) {
    if (phase === 'RED') hitLegalFirst = firstHit.type === 'snooker_red';
    else if (phase === 'COLOR') hitLegalFirst = firstHit.type === 'snooker_color';
    else if (phase === 'FINAL_COLORS') hitLegalFirst = (firstHit.snookerValue || 0) === finalColorValue;
    else if (phase === 'RESPOTTED_BLACK') hitLegalFirst = (firstHit.snookerValue || 0) === 7;
  }

  // Determine legality of all potted balls
  let foulReason: string | null = null;
  if (scratched) {
    foulReason = 'In-off! Cue ball pocketed.';
  } else if (!firstHit) {
    foulReason = 'Foul & a Miss! Cue ball failed to hit a ball.';
  } else if (!hitLegalFirst) {
    foulReason = `Foul! Struck ${getSnookerBallLabel(firstHit)} instead of ${getPhaseLabel(phase, finalColorValue)}.`;
  } else if (nonCuePotted.length > 0) {
    if (phase === 'RED') {
      const badBall = nonCuePotted.find(b => b.type !== 'snooker_red');
      if (badBall) {
        foulReason = `Foul! Potted ${getSnookerBallLabel(badBall)} when on Red.`;
      }
    } else if (phase === 'COLOR') {
      const badRed = nonCuePotted.find(b => b.type === 'snooker_red');
      if (badRed) {
        foulReason = 'Foul! Potted a Red when on a Color.';
      } else {
        // Potting a different color or multiple colors on Color shot is a foul
        const wrongColor = nonCuePotted.find(b => b.number !== firstHit.number);
        if (wrongColor || nonCuePotted.length > 1) {
          foulReason = `Foul! Potted ${getSnookerBallLabel(wrongColor || nonCuePotted[0])} illegally.`;
        }
      }
    } else if (phase === 'FINAL_COLORS') {
      const wrong = nonCuePotted.find(b => (b.snookerValue || 0) !== finalColorValue);
      if (wrong) {
        foulReason = `Foul! Potted ${getSnookerBallLabel(wrong)} instead of ${getPhaseLabel(phase, finalColorValue)}.`;
      }
    } else if (phase === 'RESPOTTED_BLACK') {
      const wrong = nonCuePotted.find(b => (b.snookerValue || 0) !== 7);
      if (wrong) {
        foulReason = 'Foul on Re-spotted Black!';
      }
    }
  }

  // --- HANDLE FOUL ---
  if (foulReason) {
    const penalty = Math.max(4, ballOnValue, firstHitVal, maxPottedVal);
    // All colors potted on a foul are always re-spotted; reds stay pocketed
    const colorsToRespot = nonCuePotted.filter(b => b.type === 'snooker_color').map(b => b.number);

    const newP1 = shooterTurn === 1 ? p1Score : p1Score + penalty;
    const newP2 = shooterTurn === 2 ? p2Score : p2Score + penalty;

    // Official WPBSA Rule: If only Black remains (FINAL_COLORS on Black 7 or RESPOTTED_BLACK), a foul ends the frame unless scores become tied!
    const onlyBlackLeft =
      phase === 'RESPOTTED_BLACK' ||
      (phase === 'FINAL_COLORS' && finalColorValue === 7);

    if (onlyBlackLeft && !isPractice) {
      if (newP1 === newP2) {
        return {
          foul: true,
          foulReason: `${foulReason} Scores tied ${newP1}–${newP2} -> Re-spotted Black!`,
          foulPenaltyPoints: penalty,
          pointsScored: 0,
          continueBreak: false,
          nextTurn: otherTurn,
          nextPhase: 'RESPOTTED_BLACK',
          nextFinalColorValue: 7,
          respotBallNumbers: [25],
          ballInHandInDFor: otherTurn,
          foulChoiceFor: null,
          frameOver: false,
          winnerTurn: null,
          triggerRespottedBlack: true,
        };
      }
      return {
        foul: true,
        foulReason,
        foulPenaltyPoints: penalty,
        pointsScored: 0,
        continueBreak: false,
        nextTurn: otherTurn,
        nextPhase: phase,
        nextFinalColorValue: 7,
        respotBallNumbers: [],
        ballInHandInDFor: null,
        foulChoiceFor: null,
        frameOver: true,
        winnerTurn: newP1 > newP2 ? 1 : 2,
        triggerRespottedBlack: false,
      };
    }

    // Standard frame foul -> advance phase if last red was incidentally potted on foul
    const nextPhase: SnookerPhase = redsRemaining > 0 ? 'RED' : 'FINAL_COLORS';
    const nextFinalVal =
      redsRemaining > 0
        ? 2
        : getLowestFinalColorValue(
            balls.map(b => (colorsToRespot.includes(b.number) ? { ...b, pocketed: false } : b))
          );

    return {
      foul: true,
      foulReason,
      foulPenaltyPoints: penalty,
      pointsScored: 0,
      continueBreak: false,
      nextTurn: isPractice ? 1 : otherTurn,
      nextPhase,
      nextFinalColorValue: nextFinalVal,
      respotBallNumbers: colorsToRespot,
      ballInHandInDFor: scratched ? (isPractice ? 1 : otherTurn) : null,
      foulChoiceFor: isPractice ? null : otherTurn,
      frameOver: false,
      winnerTurn: null,
      triggerRespottedBlack: false,
    };
  }

  // --- HANDLE LEGAL SHOT ---
  if (nonCuePotted.length === 0) {
    // Legal safety / miss pot -> switch turn
    const nextPhase: SnookerPhase =
      phase === 'RESPOTTED_BLACK'
        ? 'RESPOTTED_BLACK'
        : redsRemaining > 0
        ? 'RED'
        : 'FINAL_COLORS';
    const nextFinalVal =
      phase === 'RESPOTTED_BLACK'
        ? 7
        : redsRemaining > 0
        ? 2
        : Math.max(finalColorValue, getLowestFinalColorValue(balls));

    return {
      foul: false,
      foulReason: null,
      foulPenaltyPoints: 0,
      pointsScored: 0,
      continueBreak: false,
      nextTurn: isPractice ? 1 : otherTurn,
      nextPhase,
      nextFinalColorValue: nextFinalVal,
      respotBallNumbers: [],
      ballInHandInDFor: null,
      foulChoiceFor: null,
      frameOver: false,
      winnerTurn: null,
      triggerRespottedBlack: false,
    };
  }

  // Legal pot(s) scored!
  const pointsScored = nonCuePotted.reduce((sum, b) => sum + (b.snookerValue || 1), 0);
  const newP1 = shooterTurn === 1 ? p1Score + pointsScored : p1Score;
  const newP2 = shooterTurn === 2 ? p2Score + pointsScored : p2Score;

  if (phase === 'RED') {
    return {
      foul: false,
      foulReason: null,
      foulPenaltyPoints: 0,
      pointsScored,
      continueBreak: true,
      nextTurn: shooterTurn,
      nextPhase: 'COLOR',
      nextFinalColorValue: 2,
      respotBallNumbers: [],
      ballInHandInDFor: null,
      foulChoiceFor: null,
      frameOver: false,
      winnerTurn: null,
      triggerRespottedBlack: false,
    };
  }

  if (phase === 'COLOR') {
    const respotIds = nonCuePotted.map(b => b.number);
    const nextPhase: SnookerPhase = redsRemaining > 0 ? 'RED' : 'FINAL_COLORS';
    return {
      foul: false,
      foulReason: null,
      foulPenaltyPoints: 0,
      pointsScored,
      continueBreak: true,
      nextTurn: shooterTurn,
      nextPhase,
      nextFinalColorValue: 2,
      respotBallNumbers: respotIds,
      ballInHandInDFor: null,
      foulChoiceFor: null,
      frameOver: false,
      winnerTurn: null,
      triggerRespottedBlack: false,
    };
  }

  // FINAL_COLORS or RESPOTTED_BLACK
  if (phase === 'RESPOTTED_BLACK' || finalColorValue >= 7) {
    if (newP1 === newP2 && !isPractice) {
      return {
        foul: false,
        foulReason: null,
        foulPenaltyPoints: 0,
        pointsScored,
        continueBreak: false,
        nextTurn: otherTurn,
        nextPhase: 'RESPOTTED_BLACK',
        nextFinalColorValue: 7,
        respotBallNumbers: [25],
        ballInHandInDFor: otherTurn,
        foulChoiceFor: null,
        frameOver: false,
        winnerTurn: null,
        triggerRespottedBlack: true,
      };
    }

    return {
      foul: false,
      foulReason: null,
      foulPenaltyPoints: 0,
      pointsScored,
      continueBreak: false,
      nextTurn: shooterTurn,
      nextPhase: phase,
      nextFinalColorValue: 7,
      respotBallNumbers: [],
      ballInHandInDFor: null,
      foulChoiceFor: null,
      frameOver: true,
      winnerTurn: isPractice ? 1 : newP1 > newP2 ? 1 : 2,
      triggerRespottedBlack: false,
    };
  }

  // Continue through Yellow(2) -> Green(3) -> Brown(4) -> Blue(5) -> Pink(6) -> Black(7)
  return {
    foul: false,
    foulReason: null,
    foulPenaltyPoints: 0,
    pointsScored,
    continueBreak: true,
    nextTurn: shooterTurn,
    nextPhase: 'FINAL_COLORS',
    nextFinalColorValue: finalColorValue + 1,
    respotBallNumbers: [],
    ballInHandInDFor: null,
    foulChoiceFor: null,
    frameOver: false,
    winnerTurn: null,
    triggerRespottedBlack: false,
  };
}

function isSnookerPathBlocked(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  balls: Ball[],
  ignoreIds: number[],
  clearanceRadius = SNOOKER_BALL_RADIUS * 1.92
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
 * Smart Snooker AI Shot Calculator:
 * Evaluates legal Ball On targets, favoring high-value colors (Black/Pink/Blue) during Color phase.
 */
export function computeSnookerAIShot(
  cueBall: Ball,
  balls: Ball[],
  phase: SnookerPhase,
  finalColorValue: number,
  difficulty: AIDifficulty
): { angle: number; powerPercent: number; targetNumber: number | null; hasDirectPot: boolean } {
  const activeBalls = balls.filter(b => b.number > 0 && !b.pocketed && !b.dropping);

  const legalTargets = activeBalls.filter(b => {
    if (phase === 'RED') return b.type === 'snooker_red';
    if (phase === 'COLOR') return b.type === 'snooker_color';
    if (phase === 'RESPOTTED_BLACK') return (b.snookerValue || 0) === 7;
    return (b.snookerValue || 0) === finalColorValue;
  });

  let bestScore = -Infinity;
  let bestAngle = 0;
  let bestPower = 54;
  let bestTargetNum: number | null = legalTargets[0]?.number ?? null;

  for (const target of legalTargets) {
    for (const pocket of POCKETS) {
      const toPocketX = pocket.x - target.x;
      const toPocketY = pocket.y - target.y;
      const distToPocket = Math.hypot(toPocketX, toPocketY);
      if (distToPocket < 1) continue;

      const pDirX = toPocketX / distToPocket;
      const pDirY = toPocketY / distToPocket;

      const contactDist = cueBall.radius + target.radius;
      const ghostX = target.x - pDirX * contactDist;
      const ghostY = target.y - pDirY * contactDist;

      if (
        ghostX < RAIL_SIZE + 5 ||
        ghostX > TABLE_WIDTH - RAIL_SIZE - 5 ||
        ghostY < RAIL_SIZE + 5 ||
        ghostY > TABLE_HEIGHT - RAIL_SIZE - 5
      ) {
        continue;
      }

      const toGhostX = ghostX - cueBall.x;
      const toGhostY = ghostY - cueBall.y;
      const distToGhost = Math.hypot(toGhostX, toGhostY);
      if (distToGhost < 1) continue;

      const cDirX = toGhostX / distToGhost;
      const cDirY = toGhostY / distToGhost;

      const alignment = cDirX * pDirX + cDirY * pDirY;
      if (alignment < 0.24) continue;

      const cueBlocked = isSnookerPathBlocked(cueBall.x, cueBall.y, ghostX, ghostY, balls, [0, target.number]);
      const targetBlocked = isSnookerPathBlocked(target.x, target.y, pocket.x, pocket.y, balls, [0, target.number]);
      if (cueBlocked || targetBlocked) continue;

      const valueBonus = phase === 'COLOR' ? (target.snookerValue || 2) * 8 : 0;
      const score = alignment * 120 + valueBonus - distToPocket * 0.14 - distToGhost * 0.1;
      if (score > bestScore) {
        bestScore = score;
        bestAngle = Math.atan2(toGhostY, toGhostX);
        bestPower = Math.min(82, Math.max(36, Math.round(35 + (distToGhost + distToPocket) * 0.08)));
        bestTargetNum = target.number;
      }
    }
  }

  const hasDirectPot = bestScore > -Infinity;

  // Fallback: hit closest unobstructed legal target softly (safety shot)
  if (!hasDirectPot && legalTargets.length > 0) {
    let minD = Infinity;
    for (const target of legalTargets) {
      const blocked = isSnookerPathBlocked(cueBall.x, cueBall.y, target.x, target.y, balls, [0, target.number], SNOOKER_BALL_RADIUS * 1.8);
      const d = Math.hypot(target.x - cueBall.x, target.y - cueBall.y) + (blocked ? 450 : 0);
      if (d < minD) {
        minD = d;
        bestAngle = Math.atan2(target.y - cueBall.y, target.x - cueBall.x);
        bestPower = 44;
        bestTargetNum = target.number;
      }
    }
  }

  const spread =
    difficulty === 'casual'
      ? (Math.random() - 0.5) * 0.15
      : difficulty === 'pro'
      ? (Math.random() - 0.5) * 0.05
      : (Math.random() - 0.5) * 0.014;

  return {
    angle: bestAngle + spread,
    powerPercent: bestPower,
    targetNumber: bestTargetNum,
    hasDirectPot,
  };
}
