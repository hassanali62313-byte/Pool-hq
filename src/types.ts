export type GameMode = 'AI' | 'LOCAL_2P' | 'TRICKS' | 'TIMED_PRACTICE';

export type GameState = 'LOBBY' | 'PLAYING' | 'ROUND_OVER';

export type AtmospherePreset = 'HEAVY_RAIN' | 'AMBER_LOUNGE' | 'OBSIDIAN_NIGHT' | 'SMOKY_CLUB';

export type FeltColor = 'obsidian' | 'slate' | 'midnight' | 'emerald' | 'crimson';
export type MetalTrim = 'brass' | 'chrome' | 'rosegold' | 'bronze';
export type CueStyle = 'mahogany' | 'ebony' | 'carbon';

export interface TableConfig {
  felt: FeltColor;
  trim: MetalTrim;
  cue: CueStyle;
  atmosphere: AtmospherePreset;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  number: number;
  type: 'solid' | 'stripe' | 'cue' | 'eight';
  pocketed: boolean;
  spinX: number; // Side spin
  spinY: number; // Top/back spin
  rotX?: number; // 3D sphere rolling rotation
  rotY?: number;
  dropping?: boolean; // Smooth pocket falling animation
  dropProgress?: number;
  dropTargetX?: number;
  dropTargetY?: number;
}

export interface Pocket {
  x: number;
  y: number;
  radius: number;
}

export interface Player {
  name: string;
  type: 'solid' | 'stripe' | 'unassigned';
  score: number;
}

export interface TrickShot {
  id: string;
  title: string;
  description: string;
  balls: { number: number; x: number; y: number }[];
  cueBall: { x: number; y: number };
}
