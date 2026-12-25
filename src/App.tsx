import { useCallback, useEffect, useRef, useState } from 'react';
import { PanenkaGameCanvas, type GameControllerHandle } from './components/PanenkaGameCanvas';
import { GameHudOverlay } from './components/GameHudOverlay';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { UnityProjectDrawer } from './components/UnityProjectDrawer';
import {
  DEFAULT_GAME_CONFIG,
  DEFAULT_STATS,
  type AppScreen,
  type CareerStats,
  type GameConfig,
  type GameMode,
  type HudSnapshot,
} from './game/types';

const CONFIG_KEY = 'panenka90_v2_config';
const STATS_KEY = 'panenka90_v2_stats';

function loadConfig(): GameConfig {
  if (typeof window === 'undefined') return DEFAULT_GAME_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_GAME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GameConfig>;
    return {
      ...DEFAULT_GAME_CONFIG,
      ...parsed,
      graphics: { ...DEFAULT_GAME_CONFIG.graphics, ...(parsed.graphics ?? {}) },
      customization: { ...DEFAULT_GAME_CONFIG.customization, ...(parsed.customization ?? {}) },
      rules: { ...DEFAULT_GAME_CONFIG.rules, ...(parsed.rules ?? {}) },
    };
  } catch {
    return DEFAULT_GAME_CONFIG;
  }
}

function loadStats(): CareerStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...(JSON.parse(raw) as Partial<CareerStats>) };
  } catch {
    return DEFAULT_STATS;
  }
}

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

const INITIAL_HUD: HudSnapshot = {
  screen: 'menu',
  mode: 'vs_bots',
  matchState: 'kickoff',
  perspective: 'third',
  homeScore: 0,
  awayScore: 0,
  matchSeconds: 0,
  durationSeconds: 180,
  stamina: 100,
  chargeRatio: 0,
  chargeAction: null,
  lastActionColor: null,
  chargeFeedback: 'idle',
  controlDir: 'forward',
  pendingCurve: 0,
  elevationDeg: 5,
  ballCount: 1,
  lastKickSpeedKmh: 0,
  lastGoal: null,
  lastFoul: null,
  restartNotice: null,
  playerYellows: 0,
  playerSentOff: false,
  pointerLocked: false,
  perf: {
    fps: 0,
    frameMs: 0,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    gpuRenderer: 'Inicializando...',
    isSoftwareGl: false,
    activeLights: 3,
    physicsMs: 0,
    grassInstances: 0,
    crowdInstances: 0,
  },
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(() => (shouldAutostart() ? 'playing' : 'menu'));
  const [prevScreen, setPrevScreen] = useState<AppScreen>('menu');
  const [mode, setMode] = useState<GameMode>('vs_bots');
  const [config, setConfig] = useState<GameConfig>(() => loadConfig());
  const [stats, setStats] = useState<CareerStats>(() => loadStats());
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    screen: shouldAutostart() ? 'playing' : 'menu',
  }));
  const [unityDrawerOpen, setUnityDrawerOpen] = useState(false);
  const gameHandleRef = useRef<GameControllerHandle | null>(null);

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota failures
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // Ignore quota failures
    }
  }, [stats]);

  // Trigger initial mode when ?autostart=1
  useEffect(() => {
    if (shouldAutostart()) {
      const t = window.setTimeout(() => gameHandleRef.current?.startMode('vs_bots'), 150);
      return () => window.clearTimeout(t);
    }
  }, []);

  const navigate = useCallback((next: AppScreen) => {
    setPrevScreen((curr) => (curr === 'paused' ? 'paused' : screen));
    setScreen(next);
  }, [screen]);

  const launchMode = useCallback((nextMode: GameMode) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setMode(nextMode);
    gameHandleRef.current?.startMode(nextMode);
    setPrevScreen('menu');
    setScreen('playing');
  }, []);

  const pauseGame = useCallback(() => {
    gameHandleRef.current?.exitPointerLock();
    setScreen('paused');
  }, []);

  const resumeGame = useCallback(() => {
    setScreen('playing');
  }, []);

  const handleToggleMute = useCallback(() => {
    setConfig((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleConfigChange = useCallback((patch: Partial<GameConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleStatIncrement = useCallback((patch: Partial<CareerStats>) => {
    setStats((prev) => ({
      matchesPlayed: prev.matchesPlayed + (patch.matchesPlayed ?? 0),
      goalsScored: prev.goalsScored + (patch.goalsScored ?? 0),
      shotsTaken: prev.shotsTaken + (patch.shotsTaken ?? 0),
      passesCompleted: prev.passesCompleted + (patch.passesCompleted ?? 0),
      foulsCommitted: prev.foulsCommitted + (patch.foulsCommitted ?? 0),
      yellowCards: prev.yellowCards + (patch.yellowCards ?? 0),
      redCards: prev.redCards + (patch.redCards ?? 0),
    }));
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#06110c]">
      <PanenkaGameCanvas
        screen={unityDrawerOpen ? 'paused' : screen}
        mode={mode}
        config={config}
        onHudUpdate={setHud}
        onStatIncrement={handleStatIncrement}
        onPauseRequest={pauseGame}
        onToggleMute={handleToggleMute}
        handleRef={gameHandleRef}
      />

      {!unityDrawerOpen && (
        <>
          <MainMenuOverlay
            screen={screen}
            config={config}
            stats={stats}
            perf={hud.perf}
            onNavigate={(next) => {
              if (next === 'menu' && prevScreen === 'paused' && screen === 'settings') {
                setScreen('paused');
              } else {
                navigate(next);
              }
            }}
            onLaunchMode={launchMode}
            onChangeConfig={handleConfigChange}
            onOpenUnityDrawer={() => {
              gameHandleRef.current?.exitPointerLock();
              setUnityDrawerOpen(true);
            }}
          />
          <GameHudOverlay
            hud={{ ...hud, screen }}
            config={config}
            onResume={resumeGame}
            onPause={pauseGame}
            onOpenSettings={() => {
              setPrevScreen('paused');
              setScreen('settings');
            }}
            onResetBall={() => gameHandleRef.current?.resetBallInFront()}
            onSpawnBall={() => gameHandleRef.current?.spawnExtraBall()}
            onResetMatch={() => gameHandleRef.current?.resetMatch()}
            onReturnMenu={() => {
              gameHandleRef.current?.exitPointerLock();
              setPrevScreen('menu');
              setScreen('menu');
            }}
            onTogglePerspective={() => gameHandleRef.current?.togglePerspective()}
            onToggleMute={handleToggleMute}
            onOpenUnityDrawer={() => {
              gameHandleRef.current?.exitPointerLock();
              setUnityDrawerOpen(true);
            }}
          />
        </>
      )}

      {unityDrawerOpen && <UnityProjectDrawer onClose={() => setUnityDrawerOpen(false)} />}
    </div>
  );
}
