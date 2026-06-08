export interface CrosshairSettings {
  color: string;
  size: number;
  gap: number;
  thickness: number;
  dot: boolean;
  outline: boolean;
}

export type GameMode = 'STATIC' | 'MOVING' | 'FLICK' | 'TIME_ATTACK';

export interface Weapon {
  name: string;
  damageHead: number;
  damageBody: number;
  damageLeg: number;
  fireRate: number; // Shots per second
  capacity: number;
  recoilForce: number;
  recoilResetTime: number; // Ms
  soundPitch: number;
  type: 'rifle' | 'pistol' | 'sniper';
}

export interface GameSettings {
  sensitivity: number;
  fov: number;
  soundVolume: number;
  weapon: string; // 'Vandal' | 'Sheriff' | 'Operator'
  mode: GameMode;
}

export interface GameStats {
  score: number;
  hits: number;
  shots: number;
  headshots: number;
  accuracy: number;
  streak: number;
  highScore: number;
  timeRemaining: number; // for time attack
  isTimerRunning: boolean;
}
