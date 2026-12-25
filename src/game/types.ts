export type AppScreen =
  | 'menu'
  | 'play_hub'
  | 'locker'
  | 'settings'
  | 'profile'
  | 'stats'
  | 'shop'
  | 'pass'
  | 'playing'
  | 'paused';

export type GameMode =
  | 'training_free'
  | 'training_launcher'
  | 'training_shooting'
  | 'training_passing'
  | 'training_control'
  | 'free_match'
  | 'vs_bots'
  | 'arcade';

export type CameraPerspective = 'third' | 'first';
export type QualityProfile = 'low' | 'medium' | 'high' | 'ultra';
export type TeamId = 'home' | 'away';
export type HairStyleId = 'short' | 'fade' | 'slick' | 'buzz';
export type KitPaletteId = 'emerald_lime' | 'obsidian_gold' | 'ivory_emerald' | 'slate_cyan';

/** Strictly exclusive mouse action machine: Red=Shot, Blue=Oriented Control, Orange=Elevation. */
export type MouseActionType = 'shot' | 'control' | 'lift';
export type ControlDirection = 'forward' | 'back' | 'left' | 'right';
export type ChargeFeedback = 'idle' | 'charging' | 'executed' | 'cancelled';

export type MatchState =
  | 'prep'
  | 'kickoff'
  | 'playing'
  | 'ball_out'
  | 'foul'
  | 'free_kick'
  | 'penalty'
  | 'corner'
  | 'goal_kick'
  | 'throw_in'
  | 'goal'
  | 'reset'
  | 'full_time';

export type CardType = 'yellow' | 'second_yellow' | 'red';

export type PlayerAnimAction =
  | 'none'
  | 'tap'
  | 'shot_power'
  | 'control_forward'
  | 'control_back'
  | 'control_left'
  | 'control_right'
  | 'lift'
  | 'stumble';

export interface PlayerCustomization {
  visualHeightCm: number; // 168..195 (VISUAL ONLY — hitbox stays identical!)
  visualBuild: number; // 0.88..1.14 (VISUAL ONLY)
  hairStyle: HairStyleId;
  hairColor: string;
  skinColor: string;
  kitPalette: KitPaletteId;
  bootColor: string;
  jerseyNumber: number; // 1..99
}

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  visualHeightCm: 180,
  visualBuild: 1.0,
  hairStyle: 'fade',
  hairColor: '#231b17',
  skinColor: '#d4a37e',
  kitPalette: 'emerald_lime',
  bootColor: '#f8faf8',
  jerseyNumber: 90,
};

export interface MatchRulesConfig {
  durationMinutes: number; // 2, 3, 5, 10
  offsideEnabled: boolean;
  foulsEnabled: boolean;
  penaltiesEnabled: boolean;
  cardsEnabled: boolean;
  botsPerTeam: number; // 0..3 (for free_match / vs_bots / arcade)
}

export const DEFAULT_MATCH_RULES: MatchRulesConfig = {
  durationMinutes: 3,
  offsideEnabled: false,
  foulsEnabled: true,
  penaltiesEnabled: true,
  cardsEnabled: true,
  botsPerTeam: 2,
};

export interface GraphicsConfig {
  profile: QualityProfile;
  shadowQuality: 'off' | 'low' | 'high';
  grassDensity: number; // 0..1
  crowdDensity: number; // 0..1
  renderScale: number; // 0.7..1.0
  drawDistance: number; // 110..210
  postFx: boolean;
  vsync: boolean;
  fpsLimit: number;
}

export const QUALITY_PRESETS: Record<QualityProfile, GraphicsConfig> = {
  low: {
    profile: 'low',
    shadowQuality: 'off',
    grassDensity: 0,
    crowdDensity: 0.25,
    renderScale: 0.85,
    drawDistance: 120,
    postFx: false,
    vsync: true,
    fpsLimit: 60,
  },
  medium: {
    profile: 'medium',
    shadowQuality: 'low',
    grassDensity: 0.45,
    crowdDensity: 0.55,
    renderScale: 1.0,
    drawDistance: 155,
    postFx: false,
    vsync: true,
    fpsLimit: 60,
  },
  high: {
    profile: 'high',
    shadowQuality: 'high',
    grassDensity: 0.8,
    crowdDensity: 0.85,
    renderScale: 1.0,
    drawDistance: 185,
    postFx: true,
    vsync: true,
    fpsLimit: 120,
  },
  ultra: {
    profile: 'ultra',
    shadowQuality: 'high',
    grassDensity: 1.0,
    crowdDensity: 1.0,
    renderScale: 1.0,
    drawDistance: 210,
    postFx: true,
    vsync: false,
    fpsLimit: 0,
  },
};

export interface GameConfig {
  mouseSensitivity: number;
  kickHeightSensitivity: number;
  kickCurveSensitivity: number;
  cameraDistance: number;
  cameraHeight: number;
  fovThirdPerson: number;
  fovFirstPerson: number;
  cameraSmoothing: number;
  masterVolume: number; // 0..1
  muted: boolean;
  graphics: GraphicsConfig;
  customization: PlayerCustomization;
  rules: MatchRulesConfig;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  mouseSensitivity: 1.0,
  kickHeightSensitivity: 1.0,
  kickCurveSensitivity: 1.0,
  cameraDistance: 5.4,
  cameraHeight: 2.2,
  fovThirdPerson: 62,
  fovFirstPerson: 78,
  cameraSmoothing: 14,
  masterVolume: 0.8,
  muted: false,
  graphics: { ...QUALITY_PRESETS.high },
  customization: { ...DEFAULT_CUSTOMIZATION },
  rules: { ...DEFAULT_MATCH_RULES },
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BallState {
  id: number;
  pos: Vec3;
  vel: Vec3;
  spin: Vec3; // rad/s (y = sidespin curve, x = topspin/backspin)
  radius: number;
  lastTouchTeam: TeamId;
  lastTouchPlayerId: string;
  lastTouchSpeedKmh: number;
  lastTouchSpinRpm: number;
  lastTouchDistanceM: number;
  scoredCooldown: number;
  inNet: boolean;
}

export interface PlayerState {
  id: string;
  team: TeamId;
  isBot: boolean;
  role: 'player' | 'striker' | 'defender' | 'keeper';
  homeAnchor: Vec3;
  pos: Vec3;
  vel: Vec3;
  yaw: number; // radians, 0 faces -Z (toward North goal)
  pitch: number; // camera vertical pitch radians (positive = looking up)
  grounded: boolean;
  stamina: number; // 0..100
  isSprinting: boolean;
  isSliding: boolean;
  slideTimer: number;
  slideCooldown: number;
  slideDir: Vec3;
  jumpBufferTimer: number;
  coyoteTimer: number;
  gaitPhase: number;
  kickAnimTimer: number;
  kickAnimDuration: number;
  kickAnimAction: PlayerAnimAction;
  stumbleTimer: number;
  yellowCards: number;
  sentOff: boolean;
  landingSquash: number;
  takeoffStretch: number;
}

export interface PitchDimensions {
  halfLength: number; // Z: North goal at -halfLength, South goal at +halfLength
  halfWidth: number; // X
  goalHalfWidth: number;
  goalHeight: number;
  goalDepth: number;
  wallMargin: number;
}

export const PITCH: PitchDimensions = {
  halfLength: 34,
  halfWidth: 22,
  goalHalfWidth: 3.66, // Regulation 7.32m wide
  goalHeight: 2.44, // Regulation 2.44m tall
  goalDepth: 2.4,
  wallMargin: 5.5,
};

export interface GoalEvent {
  side: 'north' | 'south';
  scoringTeam: TeamId;
  speedKmh: number;
  spinRpm: number;
  distanceM: number;
}

export interface FoulEvent {
  offenderId: string;
  offenderTeam: TeamId;
  victimId: string;
  card: CardType | 'none';
  isPenalty: boolean;
  spot: Vec3;
}

export interface RestartEvent {
  type: 'kickoff' | 'throw_in' | 'corner' | 'goal_kick' | 'free_kick' | 'penalty';
  team: TeamId;
  spot: Vec3;
  label: string;
}

export interface NetImpact {
  side: 'north' | 'south';
  x: number;
  y: number;
  z: number;
  strength: number;
}

export interface PerfMetrics {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  gpuRenderer: string;
  isSoftwareGl: boolean;
  activeLights: number;
  physicsMs: number;
  grassInstances: number;
  crowdInstances: number;
}

export interface CareerStats {
  matchesPlayed: number;
  goalsScored: number;
  shotsTaken: number;
  passesCompleted: number;
  foulsCommitted: number;
  yellowCards: number;
  redCards: number;
}

export const DEFAULT_STATS: CareerStats = {
  matchesPlayed: 0,
  goalsScored: 0,
  shotsTaken: 0,
  passesCompleted: 0,
  foulsCommitted: 0,
  yellowCards: 0,
  redCards: 0,
};

export interface HudSnapshot {
  screen: AppScreen;
  mode: GameMode;
  matchState: MatchState;
  perspective: CameraPerspective;
  homeScore: number;
  awayScore: number;
  matchSeconds: number;
  durationSeconds: number;
  stamina: number;
  chargeRatio: number;
  chargeAction: MouseActionType | null;
  lastActionColor: MouseActionType | null;
  chargeFeedback: ChargeFeedback;
  controlDir: ControlDirection;
  pendingCurve: number; // -1..1
  elevationDeg: number;
  ballCount: number;
  lastKickSpeedKmh: number;
  lastGoal: GoalEvent | null;
  lastFoul: FoulEvent | null;
  restartNotice: string | null;
  playerYellows: number;
  playerSentOff: boolean;
  pointerLocked: boolean;
  perf: PerfMetrics;
}

export const ACTION_COLORS: Record<MouseActionType, string> = {
  shot: '#FF6475', // Red — Tiro
  control: '#65CDE2', // Blue — Control orientado
  lift: '#E9B95A', // Orange — Elevación
};

export const ACTION_LABELS: Record<MouseActionType, string> = {
  shot: 'TIRO',
  control: 'CONTROL',
  lift: 'ELEVAR',
};

export const KIT_PALETTES: Record<KitPaletteId, { name: string; primary: string; secondary: string; accent: string; shorts: string }> = {
  emerald_lime: { name: 'Electric Pitch', primary: '#0d442b', secondary: '#092f1e', accent: '#c8ff2e', shorts: '#08140f' },
  obsidian_gold: { name: 'Noche Dorada', primary: '#131716', secondary: '#0b0e0d', accent: '#eab308', shorts: '#111614' },
  ivory_emerald: { name: 'Visitante Marfil', primary: '#eef2ee', secondary: '#d8e0d8', accent: '#0f5c3a', shorts: '#0f3b26' },
  slate_cyan: { name: 'Acero Nocturno', primary: '#192b36', secondary: '#111e26', accent: '#65cde2', shorts: '#0d151a' },
};

export const MODE_LABELS: Record<GameMode, string> = {
  training_free: 'Entrenamiento libre',
  training_launcher: 'Lanzador de balones',
  training_shooting: 'Práctica de tiros',
  training_passing: 'Práctica de pases',
  training_control: 'Control orientado',
  free_match: 'Partido libre',
  vs_bots: 'Partido contra bots',
  arcade: 'Modo Arcade',
};
