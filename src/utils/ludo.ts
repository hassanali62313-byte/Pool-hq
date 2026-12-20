import { AIDifficulty, DiceSkin, LudoBoardTheme, LudoColor, LudoMode } from '../types';

export interface LudoToken {
  id: string;
  color: LudoColor;
  slotIndex: number; // 0..3
  progress: number; // -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished home
}

export interface LudoPlayerState {
  color: LudoColor;
  name: string;
  isAI: boolean;
  flag: string;
  captures: number;
  sixesRolled: number;
  tokensFinished: number;
}

export const OUTER_TRACK_COORDS: [number, number][] = [
  // Red start (bottom arm left col going up)
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // Left arm bottom row going left
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // Left middle edge
  [7, 0],
  // Left arm top row going right (Green start at idx 13)
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // Top arm left col going up
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // Top middle edge
  [0, 7],
  // Top arm right col going down (Yellow start at idx 26)
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // Right arm top row going right
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // Right middle edge
  [7, 14],
  // Right arm bottom row going left (Blue start at idx 39)
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // Bottom arm right col going down
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // Bottom middle edge & corner
  [14, 7], [14, 6],
];

export const START_TRACK_INDEX: Record<LudoColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_SAFE_INDICES = new Set<number>([8, 21, 34, 47]);

export const HOME_STRETCH_COORDS: Record<LudoColor, [number, number][]> = {
  red: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [7.82, 7]],
  green: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6.18]],
  yellow: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6.18, 7]],
  blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 7.82]],
};

export const YARD_SLOT_COORDS: Record<LudoColor, [number, number][]> = {
  red: [[10.7, 1.7], [10.7, 3.3], [12.3, 1.7], [12.3, 3.3]],
  green: [[1.7, 1.7], [1.7, 3.3], [3.3, 1.7], [3.3, 3.3]],
  yellow: [[1.7, 10.7], [1.7, 12.3], [3.3, 10.7], [3.3, 12.3]],
  blue: [[10.7, 10.7], [10.7, 12.3], [12.3, 10.7], [12.3, 12.3]],
};

export interface LudoThemePalette {
  frameBg: string;
  frameBorder: string;
  bevelLeftBg: string;
  bevelRightBg: string;
  bevelHighlight: string;
  boardBg: string;
  cellBg: string;
  cellBorder: string;
  quadrantBg: Record<LudoColor, string>;
  laneBg: Record<LudoColor, string>;
  tokenFill: Record<LudoColor, string>;
  tokenHighlight: Record<LudoColor, string>;
  tokenEdge: Record<LudoColor, string>;
  starColor: string;
  tabletopGradient: string;
  isMarbleGold?: boolean;
  isRoyalCastle?: boolean;
}

export const LUDO_THEME_PALETTES: Record<LudoBoardTheme, LudoThemePalette> = {
  modern_pastel: {
    frameBg: '#171717',
    frameBorder: '#2E2E32',
    bevelLeftBg: '#27272A',
    bevelRightBg: '#0C0C0E',
    bevelHighlight: 'rgba(255, 255, 255, 0.28)',
    boardBg: '#FCFBF8',
    cellBg: '#FFFFFF',
    cellBorder: '#E5DFD5',
    quadrantBg: {
      green: '#A7F3D0', // Mint pastel
      yellow: '#FDE68A', // Cream yellow
      red: '#FECDD3', // Soft coral pink
      blue: '#BFDBFE', // Powder blue
    },
    laneBg: {
      green: '#6EE7B7',
      yellow: '#FCD34D',
      red: '#FDA4AF',
      blue: '#93C5FD',
    },
    tokenFill: {
      green: '#059669',
      yellow: '#D97706',
      red: '#E11D48',
      blue: '#2563EB',
    },
    tokenHighlight: {
      green: '#6EE7B7',
      yellow: '#FDE68A',
      red: '#FDA4AF',
      blue: '#93C5FD',
    },
    tokenEdge: {
      green: '#064E3B',
      yellow: '#78350F',
      red: '#881337',
      blue: '#1E3A8A',
    },
    starColor: '#B45309',
    tabletopGradient: 'radial-gradient(circle at 28% 22%, #68422A 0%, #3E2314 58%, #201008 100%)',
  },
  royal_walnut: {
    frameBg: '#2C1810',
    frameBorder: '#85582F',
    bevelLeftBg: '#4A2B1D',
    bevelRightBg: '#1A0D08',
    bevelHighlight: 'rgba(253, 230, 138, 0.35)',
    boardBg: '#FAF3E6',
    cellBg: '#FFFBF2',
    cellBorder: '#DECBB1',
    quadrantBg: {
      green: '#166534',
      yellow: '#B45309',
      red: '#991B1B',
      blue: '#1E40AF',
    },
    laneBg: {
      green: '#15803D',
      yellow: '#D97706',
      red: '#B91C1C',
      blue: '#1D4ED8',
    },
    tokenFill: {
      green: '#22C55E',
      yellow: '#FBBF24',
      red: '#EF4444',
      blue: '#3B82F6',
    },
    tokenHighlight: {
      green: '#86EFAC',
      yellow: '#FEF08A',
      red: '#FCA5A5',
      blue: '#93C5FD',
    },
    tokenEdge: {
      green: '#052E16',
      yellow: '#713F12',
      red: '#450A0A',
      blue: '#172554',
    },
    starColor: '#D97706',
    tabletopGradient: 'radial-gradient(circle at 28% 22%, #52301C 0%, #2B170B 62%, #130803 100%)',
  },
  midnight_velvet: {
    frameBg: '#09090B',
    frameBorder: '#D4AF37',
    bevelLeftBg: '#27272A',
    bevelRightBg: '#050507',
    bevelHighlight: 'rgba(251, 191, 36, 0.4)',
    boardBg: '#141418',
    cellBg: '#1E1E24',
    cellBorder: '#34343F',
    quadrantBg: {
      green: '#064E3B',
      yellow: '#78350F',
      red: '#7F1D1D',
      blue: '#1E3A8A',
    },
    laneBg: {
      green: '#047857',
      yellow: '#B45309',
      red: '#B91C1C',
      blue: '#1D4ED8',
    },
    tokenFill: {
      green: '#10B981',
      yellow: '#F59E0B',
      red: '#F43F5E',
      blue: '#38BDF8',
    },
    tokenHighlight: {
      green: '#6EE7B7',
      yellow: '#FDE68A',
      red: '#FDA4AF',
      blue: '#BAE6FD',
    },
    tokenEdge: {
      green: '#022C22',
      yellow: '#451A03',
      red: '#4C0519',
      blue: '#082F49',
    },
    starColor: '#FBBF24',
    tabletopGradient: 'radial-gradient(circle at 28% 22%, #2B1E36 0%, #110B17 62%, #07050A 100%)',
  },
  black_marble_gold: {
    frameBg: '#09090B',
    frameBorder: '#C9A24B',
    bevelLeftBg: '#1D1D22',
    bevelRightBg: '#050506',
    bevelHighlight: 'rgba(246, 220, 140, 0.72)',
    boardBg: '#EDEBE6',
    cellBg: '#F4F2EE',
    cellBorder: '#8E8A84',
    quadrantBg: {
      green: '#0B6636',
      yellow: '#C88E12',
      red: '#9C111B',
      blue: '#0D3B8A',
    },
    laneBg: {
      green: '#0E753F',
      yellow: '#D99B16',
      red: '#B01621',
      blue: '#1147A3',
    },
    tokenFill: {
      green: '#0E7A40',
      yellow: '#E0A11B',
      red: '#B51722',
      blue: '#164FB8',
    },
    tokenHighlight: {
      green: '#6EE7A8',
      yellow: '#FCE68D',
      red: '#F87171',
      blue: '#93C5FD',
    },
    tokenEdge: {
      green: '#042A16',
      yellow: '#6B4705',
      red: '#45070B',
      blue: '#071B45',
    },
    starColor: '#78500D',
    tabletopGradient: 'radial-gradient(circle at 18% 12%, #3D3122 0%, #121215 44%, #050507 100%)',
    isMarbleGold: true,
  },
  royal_castle: {
    frameBg: '#C8B899',
    frameBorder: '#A9823A',
    bevelLeftBg: '#7C7263',
    bevelRightBg: '#3D423A',
    bevelHighlight: 'rgba(255, 245, 214, 0.78)',
    boardBg: '#EDE3CF',
    cellBg: '#F4ECDA',
    cellBorder: '#B9A682',
    quadrantBg: {
      green: '#157042',
      yellow: '#C9901A',
      red: '#9B1A1F',
      blue: '#164A8A',
    },
    laneBg: {
      green: '#1D8450',
      yellow: '#DDA325',
      red: '#B62228',
      blue: '#1D5CA8',
    },
    tokenFill: {
      green: '#147A46',
      yellow: '#D99E1E',
      red: '#B01E24',
      blue: '#1A56A6',
    },
    tokenHighlight: {
      green: '#79E4AE',
      yellow: '#FCE68F',
      red: '#FCA5A5',
      blue: '#93C5FD',
    },
    tokenEdge: {
      green: '#07301B',
      yellow: '#6A4707',
      red: '#48090C',
      blue: '#0A2247',
    },
    starColor: '#8B621A',
    tabletopGradient:
      'radial-gradient(circle at 22% 16%, #99A37C 0%, #4E6044 38%, #283626 72%, #161F17 100%)',
    isRoyalCastle: true,
  },
};

export function getTokenCoords(token: LudoToken): [number, number] {
  if (token.progress < 0) {
    return YARD_SLOT_COORDS[token.color][token.slotIndex];
  }
  if (token.progress <= 50) {
    const idx = (START_TRACK_INDEX[token.color] + token.progress) % 52;
    return OUTER_TRACK_COORDS[idx];
  }
  const homeIdx = Math.min(5, token.progress - 51);
  return HOME_STRETCH_COORDS[token.color][homeIdx];
}

export function getGlobalTrackIndex(color: LudoColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_TRACK_INDEX[color] + progress) % 52;
}

export function canTokenMove(token: LudoToken, roll: number): boolean {
  if (token.progress >= 56) return false;
  if (token.progress === -1) return roll === 6;
  return token.progress + roll <= 56;
}

export function getMovableTokenIds(tokens: LudoToken[], color: LudoColor, roll: number): string[] {
  return tokens
    .filter((t) => t.color === color && canTokenMove(t, roll))
    .map((t) => t.id);
}

export function createInitialTokens(mode: LudoMode, activeColors: LudoColor[]): LudoToken[] {
  const tokens: LudoToken[] = [];
  for (const color of activeColors) {
    for (let slot = 0; slot < 4; slot++) {
      tokens.push({
        id: `${color}_${slot}`,
        color,
        slotIndex: slot,
        progress: mode === 'turbo' && slot === 0 ? 0 : -1,
      });
    }
  }
  return tokens;
}

export function chooseBestLudoAIMove(
  tokens: LudoToken[],
  aiColor: LudoColor,
  roll: number,
  difficulty: AIDifficulty
): string | null {
  const valid = tokens.filter((t) => t.color === aiColor && canTokenMove(t, roll));
  if (valid.length === 0) return null;
  if (valid.length === 1 || difficulty === 'casual' && Math.random() < 0.35) {
    return valid[Math.floor(Math.random() * valid.length)].id;
  }

  let bestToken = valid[0];
  let bestScore = -999;

  for (const tok of valid) {
    let score = 0;
    const nextProgress = tok.progress === -1 ? 0 : tok.progress + roll;

    // 1. Exact home finish
    if (nextProgress === 56) score += 120;

    // 2. Capture opponent on non-safe track square
    const targetGlobalIdx = getGlobalTrackIndex(aiColor, nextProgress);
    if (targetGlobalIdx !== null && !SAFE_TRACK_INDICES.has(targetGlobalIdx)) {
      const oppOnTarget = tokens.filter(
        (other) => other.color !== aiColor && getGlobalTrackIndex(other.color, other.progress) === targetGlobalIdx
      );
      if (oppOnTarget.length === 1) score += 110;
    }

    // 3. Landing on safe spot
    if (targetGlobalIdx !== null && SAFE_TRACK_INDICES.has(targetGlobalIdx)) score += 45;

    // 4. Entering protected home lane
    if (tok.progress <= 50 && nextProgress >= 51) score += 65;

    // 5. Deploying from yard on a 6
    if (tok.progress === -1 && roll === 6) score += 55;

    // 6. Advancing lead token while avoiding leaving safe spot needlessly
    const currentGlobal = getGlobalTrackIndex(aiColor, tok.progress);
    if (currentGlobal !== null && SAFE_TRACK_INDICES.has(currentGlobal) && nextProgress < 51) {
      score -= 12;
    }
    score += nextProgress * 0.5;

    if (score > bestScore) {
      bestScore = score;
      bestToken = tok;
    }
  }

  return bestToken.id;
}

export function getDiceSkinClasses(skin: DiceSkin): {
  faceBg: string;
  faceBorder: string;
  pipColor: string;
  pipRing: string;
  glow: string;
} {
  if (skin === 'tri_color_lacquer') {
    return {
      faceBg: 'linear-gradient(145deg, #1E3A8A 0%, #9E1B24 55%, #065F46 100%)',
      faceBorder: '1.5px solid #FDE68A',
      pipColor: '#FEF3C7',
      pipRing: '0 1px 2px rgba(0,0,0,0.65)',
      glow: '0 0 22px rgba(37, 99, 235, 0.5)',
    };
  }
  if (skin === 'pastel_classic') {
    return {
      faceBg: 'linear-gradient(145deg, #FFFDF8 0%, #FDE68A 100%)',
      faceBorder: '1.5px solid #D97706',
      pipColor: '#1F1A17',
      pipRing: 'inset 0 1px 1px rgba(0,0,0,0.25)',
      glow: '0 0 22px rgba(245, 158, 11, 0.4)',
    };
  }
  // Default: royal_obsidian_gold
  return {
    faceBg: 'linear-gradient(145deg, #27272A 0%, #09090B 100%)',
    faceBorder: '1.5px solid #D97706',
    pipColor: '#FBBF24',
    pipRing: '0 0 6px rgba(251, 191, 36, 0.65)',
    glow: '0 0 26px rgba(245, 158, 11, 0.6)',
  };
}
