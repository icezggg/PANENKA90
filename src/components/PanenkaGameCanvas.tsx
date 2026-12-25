import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MatchAudioEngine } from '../game/audio';
import {
  applyManualKickToBall,
  cancelMouseAction,
  computeBotIntent,
  createActionMachine,
  createBall,
  createDefaultPlayer,
  createPlayerEntity,
  releaseMouseAction,
  resolvePlayerBallTouch,
  resolvePlayerPlayerCollision,
  startMouseAction,
  stepBallPhysics,
  stepPlayerPhysics,
  updateMouseActionCharge,
} from '../game/physics';
import { createPlayerRig, type PlayerRig } from '../game/playerRig';
import { buildNightMatchStadium, createMatchBallTexture } from '../game/stadiumScene';
import {
  ACTION_COLORS,
  PITCH,
  type AppScreen,
  type BallState,
  type CameraPerspective,
  type CareerStats,
  type ControlDirection,
  type FoulEvent,
  type GameConfig,
  type GameMode,
  type GoalEvent,
  type HudSnapshot,
  type MatchState,
  type MouseActionType,
  type PerfMetrics,
  type PlayerCustomization,
  type PlayerState,
} from '../game/types';

export interface GameControllerHandle {
  startMode: (mode: GameMode) => void;
  resetBallInFront: () => void;
  spawnExtraBall: () => void;
  resetMatch: () => void;
  togglePerspective: () => void;
  exitPointerLock: () => void;
}

interface PanenkaGameCanvasProps {
  screen: AppScreen;
  mode: GameMode;
  config: GameConfig;
  onHudUpdate: (snap: HudSnapshot) => void;
  onStatIncrement: (patch: Partial<CareerStats>) => void;
  onPauseRequest: () => void;
  onToggleMute: () => void;
  handleRef: React.MutableRefObject<GameControllerHandle | null>;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _shakeVec = new THREE.Vector3();
const _rotQuat = new THREE.Quaternion();
const _spinAxis = new THREE.Vector3();
const _contactShadowTex = (() => {
  if (typeof document === 'undefined') return null;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return c;
})();

const MAX_BALLS = 5;
const MAX_PARTICLES = 64;

interface Particle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

function createBotCustom(team: 'home' | 'away', num: number): PlayerCustomization {
  return {
    visualHeightCm: 178 + (num % 7),
    visualBuild: 0.98 + (num % 3) * 0.04,
    hairStyle: (['short', 'fade', 'buzz', 'slick'] as const)[num % 4],
    hairColor: ['#231b17', '#3a2b1f', '#19191c', '#5e4229'][num % 4],
    skinColor: ['#d4a37e', '#b68158', '#e5be9e', '#8c5a3c'][num % 4],
    kitPalette: team === 'home' ? 'emerald_lime' : 'ivory_emerald',
    bootColor: team === 'home' ? '#f8faf8' : '#172026',
    jerseyNumber: num,
  };
}

export function PanenkaGameCanvas({
  screen,
  mode,
  config,
  onHudUpdate,
  onStatIncrement,
  onPauseRequest,
  onToggleMute,
  handleRef,
}: PanenkaGameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<AppScreen>(screen);
  const modeRef = useRef<GameMode>(mode);
  const configRef = useRef<GameConfig>(config);
  const onHudRef = useRef(onHudUpdate);
  const onStatRef = useRef(onStatIncrement);
  const onPauseRef = useRef(onPauseRequest);
  const onToggleMuteRef = useRef(onToggleMute);
  const audioRef = useRef<MatchAudioEngine | null>(null);
  const applyVisualRef = useRef<{
    custom?: (c: PlayerCustomization) => void;
    graphics?: (g: GameConfig['graphics']) => void;
  }>({});

  useEffect(() => {
    screenRef.current = screen;
    if (screen !== 'playing') {
      document.exitPointerLock?.();
    }
  }, [screen]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    configRef.current = config;
    if (audioRef.current) {
      audioRef.current.muted = config.muted;
      audioRef.current.volume = config.masterVolume;
    }
    applyVisualRef.current.custom?.(config.customization);
    applyVisualRef.current.graphics?.(config.graphics);
  }, [config]);

  useEffect(() => {
    onHudRef.current = onHudUpdate;
  }, [onHudUpdate]);
  useEffect(() => {
    onStatRef.current = onStatIncrement;
  }, [onStatIncrement]);
  useEffect(() => {
    onPauseRef.current = onPauseRequest;
  }, [onPauseRequest]);
  useEffect(() => {
    onToggleMuteRef.current = onToggleMute;
  }, [onToggleMute]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const audio = new MatchAudioEngine();
    audio.muted = configRef.current.muted;
    audio.volume = configRef.current.masterVolume;
    audioRef.current = audio;

    let gpuRenderer = 'Unknown';
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      gpuRenderer = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuRenderer);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2) * configRef.current.graphics.renderScale);
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && configRef.current.graphics.shadowQuality !== 'off';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'panenka-game-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.2;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(configRef.current.fovThirdPerson, width / height, 0.12, 230);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const stadium = buildNightMatchStadium(scene, maxAniso, isSoftwareGl, configRef.current.graphics);
    const localPlayerRig = createPlayerRig(maxAniso, !isSoftwareGl, configRef.current.customization);
    scene.add(localPlayerRig.root);

    applyVisualRef.current.custom = (c) => localPlayerRig.applyCustomization(c);
    applyVisualRef.current.graphics = (g) => {
      stadium.applyGraphics(g);
      camera.far = g.drawDistance + 45;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2) * g.renderScale);
      renderer.shadowMap.enabled = !isSoftwareGl && g.shadowQuality !== 'off';
    };

    const shadowTex = _contactShadowTex ? new THREE.CanvasTexture(_contactShadowTex) : null;
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex ?? undefined,
      color: shadowTex ? 0xffffff : 0x000000,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const playerShadowGeo = new THREE.CircleGeometry(0.62, 18);
    const localShadow = new THREE.Mesh(playerShadowGeo, shadowMat);
    localShadow.rotation.x = -Math.PI / 2;
    localShadow.position.y = 0.015;
    scene.add(localShadow);

    // Ball pool
    const ballTex = createMatchBallTexture(maxAniso);
    const ballGeo = new THREE.SphereGeometry(0.115, 22, 18);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ballTex,
      roughness: 0.36,
      metalness: 0.04,
    });
    const ballShadowGeo = new THREE.CircleGeometry(0.24, 16);
    const ballMeshes: { mesh: THREE.Mesh; shadow: THREE.Mesh }[] = [];
    for (let i = 0; i < MAX_BALLS; i++) {
      const m = new THREE.Mesh(ballGeo, ballMat);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
      m.visible = false;
      scene.add(m);
      const s = new THREE.Mesh(ballShadowGeo, shadowMat);
      s.rotation.x = -Math.PI / 2;
      s.position.y = 0.012;
      s.visible = false;
      scene.add(s);
      ballMeshes.push({ mesh: m, shadow: s });
    }

    // Dynamic bot pool (rebuilt on mode start)
    let bots: { state: PlayerState; rig: PlayerRig; shadow: THREE.Mesh }[] = [];
    const clearBots = () => {
      for (const b of bots) {
        scene.remove(b.rig.root);
        scene.remove(b.shadow);
        b.rig.dispose();
      }
      bots = [];
    };

    const spawnBotsForMode = (activeMode: GameMode) => {
      clearBots();
      const useBots = activeMode === 'vs_bots' || activeMode === 'free_match' || activeMode === 'arcade';
      if (!useBots) return;
      const perTeam = Math.max(0, Math.min(3, configRef.current.rules.botsPerTeam));
      const defs: { id: string; team: 'home' | 'away'; role: PlayerState['role']; x: number; z: number; num: number }[] = [];

      if (perTeam >= 1) {
        defs.push({ id: 'away-gk', team: 'away', role: 'keeper', x: 0, z: -PITCH.halfLength + 1.4, num: 1 });
        defs.push({ id: 'away-st', team: 'away', role: 'striker', x: -1.5, z: -5.5, num: 9 });
      }
      if (perTeam >= 2) {
        defs.push({ id: 'home-gk', team: 'home', role: 'keeper', x: 0, z: PITCH.halfLength - 1.4, num: 1 });
        defs.push({ id: 'away-df', team: 'away', role: 'defender', x: 6.5, z: -15.5, num: 4 });
      }
      if (perTeam >= 3) {
        defs.push({ id: 'home-st', team: 'home', role: 'striker', x: 7.2, z: 3.5, num: 10 });
        defs.push({ id: 'away-mid', team: 'away', role: 'defender', x: -7.5, z: -14.5, num: 6 });
      }

      for (const d of defs) {
        const st = createPlayerEntity(d.id, d.team, true, d.role, d.x, d.z, d.team === 'home' ? 0 : Math.PI);
        const rig = createPlayerRig(maxAniso, !isSoftwareGl, createBotCustom(d.team, d.num));
        const sh = new THREE.Mesh(playerShadowGeo, shadowMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.015;
        scene.add(rig.root);
        scene.add(sh);
        bots.push({ state: st, rig, shadow: sh });
      }
    };

    // Pooled turf spray & goal celebration sparks
    const particleGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const particleMat = new THREE.MeshBasicMaterial({ color: '#c8ff2e' });
    const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
    particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    particleInst.frustumCulled = false;
    scene.add(particleInst);
    const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      life: 0,
      maxLife: 0.5,
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
    }));
    const dummy = new THREE.Object3D();
    let particleCursor = 0;

    const spawnBurst = (x: number, y: number, z: number, count: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const p = particles[particleCursor];
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;
        p.active = true;
        p.life = 0.35 + Math.random() * 0.45;
        p.maxLife = p.life;
        p.x = x;
        p.y = y + 0.05;
        p.z = z;
        const a = Math.random() * Math.PI * 2;
        const sp = (1.5 + Math.random() * 4.5) * power;
        p.vx = Math.cos(a) * sp;
        p.vy = 1.6 + Math.random() * 4.2 * power;
        p.vz = Math.sin(a) * sp;
      }
    };

    // Aim trajectory ribbon colored dynamically to match Red Shot / Blue Control / Orange Lift!
    const aimPoints = Array.from({ length: 12 }, () => new THREE.Vector3());
    const aimGeo = new THREE.BufferGeometry().setFromPoints(aimPoints);
    const aimMat = new THREE.LineBasicMaterial({ color: ACTION_COLORS.shot, transparent: true, opacity: 0.85 });
    const aimLine = new THREE.Line(aimGeo, aimMat);
    aimLine.visible = false;
    scene.add(aimLine);

    // Core simulation state
    const player = createDefaultPlayer();
    const balls: BallState[] = [createBall(1, 0, 2.0)];
    let nextBallId = 2;
    let perspective: CameraPerspective = 'third';
    let matchState: MatchState = 'kickoff';
    let stateTimer = 0;
    let homeScore = 0;
    let awayScore = 0;
    let matchSeconds = 0;
    let launcherTimer = 2.0;
    let lastKickSpeedKmh = 0;
    let lastGoal: GoalEvent | null = null;
    let lastFoul: FoulEvent | null = null;
    let restartNotice: string | null = null;
    let cameraTrauma = 0;
    let hitstopTimer = 0;
    let pointerLocked = false;
    let draggingLook = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let mouseDeltaXAccum = 0;
    let mouseDeltaYAccum = 0;
    let controlDir: ControlDirection = 'forward';

    // Vestuario orbit camera
    let lockerYaw = 0.45;
    let lockerDist = 3.2;
    let lockerDragging = false;

    const actionMachine = createActionMachine();
    const keys = new Set<string>();
    let jumpJustPressed = false;
    let slideJustPressed = false;
    let camCurrentDist = configRef.current.cameraDistance;

    const resetPositionsForKickoff = () => {
      player.pos = { x: 0, y: 0, z: 5.2 };
      player.vel = { x: 0, y: 0, z: 0 };
      player.yaw = 0;
      player.pitch = -0.08;
      player.isSliding = false;
      player.stumbleTimer = 0;
      player.stamina = Math.max(player.stamina, 60);
      for (const b of bots) {
        b.state.pos = { ...b.state.homeAnchor };
        b.state.vel = { x: 0, y: 0, z: 0 };
        b.state.isSliding = false;
        b.state.stumbleTimer = 0;
      }
      balls.length = 1;
      balls[0] = createBall(1, 0, modeRef.current === 'training_shooting' ? -15 : 1.8);
      if (modeRef.current === 'training_shooting') {
        player.pos.z = -12.5;
      }
      cancelMouseAction(actionMachine);
    };

    const resetBallInFront = () => {
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const b = balls[0];
      b.pos.x = Math.max(-PITCH.halfWidth + 2, Math.min(PITCH.halfWidth - 2, player.pos.x + fx * 1.45));
      b.pos.y = b.radius;
      b.pos.z = Math.max(-PITCH.halfLength + 2, Math.min(PITCH.halfLength - 2, player.pos.z + fz * 1.45));
      b.vel = { x: 0, y: 0, z: 0 };
      b.spin = { x: 0, y: 0, z: 0 };
      b.inNet = false;
      b.scoredCooldown = 0;
    };

    const spawnExtraBall = () => {
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const bx = Math.max(-PITCH.halfWidth + 2, Math.min(PITCH.halfWidth - 2, player.pos.x + fx * 1.8));
      const bz = Math.max(-PITCH.halfLength + 2, Math.min(PITCH.halfLength - 2, player.pos.z + fz * 1.8));
      if (balls.length < MAX_BALLS) {
        balls.push(createBall(nextBallId++, bx, bz));
      } else {
        const oldest = balls[1];
        oldest.pos = { x: bx, y: oldest.radius + 0.25, z: bz };
        oldest.vel = { x: 0, y: 0, z: 0 };
        oldest.spin = { x: 0, y: 0, z: 0 };
        oldest.inNet = false;
      }
    };

    const startMode = (nextMode: GameMode) => {
      modeRef.current = nextMode;
      homeScore = 0;
      awayScore = 0;
      matchSeconds = 0;
      lastGoal = null;
      lastFoul = null;
      restartNotice = null;
      lastKickSpeedKmh = 0;
      player.yellowCards = 0;
      player.sentOff = false;
      player.stamina = 100;
      spawnBotsForMode(nextMode);
      resetPositionsForKickoff();
      matchState = nextMode.startsWith('training') ? 'playing' : 'kickoff';
      stateTimer = nextMode.startsWith('training') ? 0 : 1.0;
      if (!nextMode.startsWith('training')) {
        restartNotice = 'SAQUE INICIAL';
        audio.playWhistle(false);
        onStatRef.current({ matchesPlayed: 1 });
      }
    };

    const resetMatch = () => startMode(modeRef.current);

    const togglePerspective = () => {
      perspective = perspective === 'third' ? 'first' : 'third';
    };

    const fireAction = (action: MouseActionType) => {
      const { fire, ratio } = releaseMouseAction(actionMachine, action);
      if (!fire) return;

      let bestBall: BallState | null = null;
      let bestDist = Infinity;
      for (const b of balls) {
        const d = Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z);
        if (d < bestDist) {
          bestDist = d;
          bestBall = b;
        }
      }
      if (bestBall) {
        const res = applyManualKickToBall(
          player,
          bestBall,
          ratio,
          action,
          mouseDeltaXAccum,
          controlDir,
          configRef.current,
        );
        if (res.kicked) {
          lastKickSpeedKmh = res.speedKmh;
          audio.playKick(ratio, action);
          spawnBurst(bestBall.pos.x, 0.08, bestBall.pos.z, action === 'shot' ? 12 : 6, 0.5 + ratio * 0.65);
          if (action === 'shot') onStatRef.current({ shotsTaken: 1 });
          else onStatRef.current({ passesCompleted: 1 });

          if (action === 'shot' && ratio > 0.65) {
            cameraTrauma = Math.min(1, cameraTrauma + 0.25 * ratio);
            hitstopTimer = 0.032;
          }
          if (matchState === 'kickoff' || matchState === 'throw_in' || matchState === 'corner' || matchState === 'goal_kick' || matchState === 'free_kick' || matchState === 'penalty') {
            matchState = 'playing';
            restartNotice = null;
          }
        }
      }
      mouseDeltaXAccum = 0;
      mouseDeltaYAccum = 0;
      controlDir = 'forward';
    };

    handleRef.current = {
      startMode,
      resetBallInFront,
      spawnExtraBall,
      resetMatch,
      togglePerspective,
      exitPointerLock: () => document.exitPointerLock?.(),
    };

    // Event listeners
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (screenRef.current !== 'playing') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        onPauseRef.current();
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
        togglePerspective();
        return;
      }
      if (e.code === 'KeyR' && !e.repeat) {
        resetBallInFront();
        return;
      }
      if (e.code === 'KeyB' && !e.repeat) {
        spawnExtraBall();
        return;
      }
      if (e.code === 'KeyM' && !e.repeat) {
        onToggleMuteRef.current();
        return;
      }
      // Trackpad-friendly alias for Orange Elevation (MMB)
      if (e.code === 'KeyF' && !e.repeat) {
        mouseDeltaXAccum = 0;
        mouseDeltaYAccum = 0;
        startMouseAction(actionMachine, 'lift', performance.now());
      }
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        jumpJustPressed = true;
      }
      if ((e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') && !e.repeat) {
        slideJustPressed = true;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyF' && screenRef.current === 'playing') {
        fireAction('lift');
      }
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (screenRef.current === 'locker' && lockerDragging) {
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        lockerYaw -= dx * 0.01;
        return;
      }
      if (screenRef.current !== 'playing') return;

      const sens = 0.0024 * configRef.current.mouseSensitivity;
      let dx = 0;
      let dy = 0;
      if (pointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (draggingLook) {
        dx = e.clientX - lastDragX;
        dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
      } else {
        return;
      }

      if (actionMachine.active === 'control') {
        // Use mouse sweep to orient Blue Control direction WITHOUT rotating camera wildly
        mouseDeltaXAccum = Math.max(-1, Math.min(1, mouseDeltaXAccum + dx * 0.025));
        mouseDeltaYAccum = Math.max(-1, Math.min(1, mouseDeltaYAccum + dy * 0.025));
        if (Math.abs(mouseDeltaXAccum) > Math.abs(mouseDeltaYAccum)) {
          controlDir = mouseDeltaXAccum > 0.12 ? 'right' : mouseDeltaXAccum < -0.12 ? 'left' : 'forward';
        } else {
          controlDir = mouseDeltaYAccum > 0.15 ? 'back' : 'forward';
        }
        return;
      }

      player.yaw -= dx * sens;
      player.pitch = Math.max(-0.55, Math.min(0.62, player.pitch - dy * sens));
      if (actionMachine.active === 'shot' || actionMachine.active === 'lift') {
        mouseDeltaXAccum = Math.max(-1, Math.min(1, mouseDeltaXAccum + dx * 0.014));
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (screenRef.current === 'locker' && e.button === 0) {
        lockerDragging = true;
        lastDragX = e.clientX;
        return;
      }
      if (screenRef.current !== 'playing') return;
      audio.unlock();

      if (e.button === 0) {
        if (!pointerLocked && !isSoftwareGl) renderer.domElement.requestPointerLock?.();
        draggingLook = true;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        mouseDeltaXAccum = 0;
        mouseDeltaYAccum = 0;
        startMouseAction(actionMachine, 'shot', performance.now());
      } else if (e.button === 2) {
        draggingLook = true;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        mouseDeltaXAccum = 0;
        mouseDeltaYAccum = 0;
        controlDir = 'forward';
        startMouseAction(actionMachine, 'control', performance.now());
      } else if (e.button === 1) {
        e.preventDefault();
        mouseDeltaXAccum = 0;
        mouseDeltaYAccum = 0;
        startMouseAction(actionMachine, 'lift', performance.now());
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      lockerDragging = false;
      if (e.button === 0 || e.button === 2) draggingLook = false;
      if (screenRef.current !== 'playing') {
        cancelMouseAction(actionMachine);
        return;
      }
      if (e.button === 0) fireAction('shot');
      else if (e.button === 2) fireAction('control');
      else if (e.button === 1) fireAction('lift');
    };

    const onWheel = (e: WheelEvent) => {
      if (screenRef.current === 'locker') {
        lockerDist = Math.max(2.1, Math.min(4.8, lockerDist + e.deltaY * 0.002));
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (screenRef.current === 'playing' || screenRef.current === 'locker') e.preventDefault();
    };

    const onBlur = () => {
      keys.clear();
      draggingLook = false;
      lockerDragging = false;
      cancelMouseAction(actionMachine);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onBlur);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Loop & profiling trackers
    let frameId = 0;
    let lastTime = performance.now();
    let totalTime = 0;
    let lastHudEmit = 0;
    let fpsFrames = 0;
    let fpsTimer = 0;
    let measuredFps = 60;
    let measuredFrameMs = 16.6;
    let measuredPhysicsMs = 0.2;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const tickStart = performance.now();
      const rawDt = Math.min((tickStart - lastTime) / 1000, 0.05);
      lastTime = tickStart;
      totalTime += rawDt;

      fpsFrames++;
      fpsTimer += rawDt;
      if (fpsTimer >= 0.5) {
        measuredFps = Math.round(fpsFrames / fpsTimer);
        measuredFrameMs = Number(((fpsTimer / fpsFrames) * 1000).toFixed(1));
        fpsFrames = 0;
        fpsTimer = 0;
      }

      const currentScreen = screenRef.current;
      const activeMode = modeRef.current;
      const isTraining = activeMode.startsWith('training');
      const durationSec = (activeMode === 'arcade' ? 2 : configRef.current.rules.durationMinutes) * 60;

      if (currentScreen === 'playing') {
        const pStart = performance.now();
        updateMouseActionCharge(actionMachine, tickStart, rawDt);

        if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - rawDt);
        } else if (matchState !== 'full_time') {
          if (!isTraining && matchState === 'playing') {
            matchSeconds += rawDt;
            if (matchSeconds >= durationSec) {
              matchState = 'full_time';
              restartNotice = 'FINAL DEL PARTIDO';
              audio.playWhistle(true);
            }
          }

          if (stateTimer > 0) {
            stateTimer = Math.max(0, stateTimer - rawDt);
            if (stateTimer <= 0) {
              if (matchState === 'goal') {
                lastGoal = null;
                resetPositionsForKickoff();
                matchState = isTraining ? 'playing' : 'kickoff';
                restartNotice = isTraining ? null : 'SAQUE INICIAL';
                if (!isTraining) audio.playWhistle(false);
              } else if (matchState === 'foul') {
                lastFoul = null;
                matchState = 'free_kick';
              } else if (matchState === 'kickoff') {
                matchState = 'playing';
                restartNotice = null;
              }
            }
          }

          // Training Ball Launcher drill!
          if (activeMode === 'training_launcher') {
            launcherTimer -= rawDt;
            if (launcherTimer <= 0) {
              launcherTimer = 3.6;
              const b = balls[0];
              b.pos = { x: (Math.random() - 0.5) * 12, y: 0.4, z: -16 };
              b.vel = { x: (player.pos.x - b.pos.x) * 0.9, y: 3.4 + Math.random() * 2.2, z: (player.pos.z - b.pos.z) * 0.9 };
              b.spin = { x: 0, y: (Math.random() - 0.5) * 12, z: 0 };
              audio.playKick(0.55, 'control');
            }
          }

          // Human player physics
          const forward =
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
          const right =
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

          const pRes = stepPlayerPhysics(
            player,
            {
              forward,
              right,
              sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
              jumpJustPressed,
              jumpHeld: keys.has('Space'),
              slideJustPressed,
            },
            rawDt,
          );
          jumpJustPressed = false;
          slideJustPressed = false;

          if (pRes.slid) {
            audio.playSlide();
            spawnBurst(player.pos.x, 0.05, player.pos.z, 12, 0.85);
          } else if (pRes.landed) {
            spawnBurst(player.pos.x, 0.04, player.pos.z, 6, 0.4);
          }

          // Bot physics & AI
          const allActors = [player, ...bots.map((b) => b.state)];
          for (const b of bots) {
            const sameTeam = allActors.filter((a) => a.team === b.state.team);
            computeBotIntent(b.state, balls[0], sameTeam, configRef.current, rawDt);
          }

          // Solid player-to-player capsule collisions & foul/card evaluation
          for (let i = 0; i < allActors.length; i++) {
            for (let j = i + 1; j < allActors.length; j++) {
              const col = resolvePlayerPlayerCollision(allActors[i], allActors[j], configRef.current.rules);
              if (col.foul && !isTraining && matchState === 'playing') {
                lastFoul = col.foul;
                matchState = 'foul';
                stateTimer = 2.0;
                audio.playWhistle(false);
                if (col.foul.offenderId === player.id) {
                  onStatRef.current({
                    foulsCommitted: 1,
                    yellowCards: col.foul.card === 'yellow' || col.foul.card === 'second_yellow' ? 1 : 0,
                    redCards: col.foul.card === 'red' || col.foul.card === 'second_yellow' ? 1 : 0,
                  });
                }
                const spot = col.foul.isPenalty
                  ? { x: 0, y: 0, z: col.foul.offenderTeam === 'away' ? -PITCH.halfLength + 9 : PITCH.halfLength - 9 }
                  : col.foul.spot;
                balls[0].pos = { x: spot.x, y: balls[0].radius, z: spot.z };
                balls[0].vel = { x: 0, y: 0, z: 0 };
                restartNotice = col.foul.isPenalty ? 'PENAL' : 'TIRO LIBRE';
              }
            }
          }

          // Ball physics, bidirectional nets, posts, single-count goals, & out-of-bounds restarts
          const detectRules = !isTraining && matchState === 'playing';
          for (const ball of balls) {
            for (const actor of allActors) {
              const touch = resolvePlayerBallTouch(actor, ball);
              if (touch.touched && touch.impactSpeed > 1.8) {
                audio.playBounce(Math.min(0.35, touch.impactSpeed * 0.05));
              }
            }
            const bRes = stepBallPhysics(ball, rawDt, PITCH, detectRules);
            if (bRes.hitPost) {
              audio.playGoalPost();
              cameraTrauma = Math.min(1, cameraTrauma + 0.35);
            } else if (bRes.bounced) {
              audio.playBounce(Math.min(0.45, Math.abs(ball.vel.y) * 0.045));
            }
            if (bRes.netImpact) {
              stadium.triggerNetImpact(bRes.netImpact);
              if (bRes.netImpact.strength > 0.35) audio.playNetSwish(bRes.netImpact.strength);
            }
            if (bRes.goal && matchState !== 'goal') {
              if (bRes.goal.scoringTeam === 'home') {
                homeScore += 1;
                onStatRef.current({ goalsScored: 1 });
              } else {
                awayScore += 1;
              }
              lastGoal = bRes.goal;
              matchState = 'goal';
              stateTimer = isTraining ? 2.4 : 2.8;
              cameraTrauma = Math.min(1, cameraTrauma + 0.45);
              stadium.triggerCrowdCheer();
              audio.playGoalHorn();
              spawnBurst(ball.pos.x, ball.pos.y, ball.pos.z, 28, 1.35);
            } else if (bRes.restart && detectRules) {
              matchState = bRes.restart.type;
              restartNotice = bRes.restart.label;
              audio.playWhistle(false);
              ball.pos = { x: bRes.restart.spot.x, y: ball.radius, z: bRes.restart.spot.z };
              ball.vel = { x: 0, y: 0, z: 0 };
              ball.spin = { x: 0, y: 0, z: 0 };
            }
          }
        }
        measuredPhysicsMs = Number((performance.now() - pStart).toFixed(2));
      }

      stadium.update(rawDt, totalTime);

      // Update player rigs
      const isMenuShowcase = currentScreen !== 'playing' && currentScreen !== 'paused';
      if (isMenuShowcase) {
        player.pos = { x: 0, y: 0, z: 5.2 };
        player.vel = { x: 0, y: 0, z: 0 };
        player.yaw = currentScreen === 'locker' ? lockerYaw : 0.25 + Math.sin(totalTime * 0.35) * 0.12;
        player.stumbleTimer = 0;
        player.isSliding = false;
      }

      localPlayerRig.update(player, totalTime, currentScreen === 'playing' && perspective === 'first');
      localShadow.position.set(player.pos.x, 0.015, player.pos.z);
      localShadow.scale.setScalar(Math.max(0.4, 1 - player.pos.y * 0.25));
      localShadow.visible = !player.sentOff;

      for (const b of bots) {
        b.rig.update(b.state, totalTime, false);
        b.shadow.position.set(b.state.pos.x, 0.015, b.state.pos.z);
        b.shadow.visible = !b.state.sentOff;
      }

      // Update balls
      for (let i = 0; i < MAX_BALLS; i++) {
        const pair = ballMeshes[i];
        const b = balls[i];
        if (!b) {
          pair.mesh.visible = false;
          pair.shadow.visible = false;
          continue;
        }
        pair.mesh.visible = true;
        pair.shadow.visible = true;
        pair.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
        const speed = Math.hypot(b.vel.x, b.vel.z);
        if (speed > 0.05) {
          _spinAxis.set(b.vel.z, 0, -b.vel.x).normalize();
          _rotQuat.setFromAxisAngle(_spinAxis, (speed * rawDt) / b.radius);
          pair.mesh.quaternion.premultiply(_rotQuat);
        }
        if (Math.abs(b.spin.y) > 0.1) {
          _spinAxis.set(0, 1, 0);
          _rotQuat.setFromAxisAngle(_spinAxis, b.spin.y * rawDt);
          pair.mesh.quaternion.premultiply(_rotQuat);
        }
        pair.shadow.position.set(b.pos.x, 0.012, b.pos.z);
        pair.shadow.scale.setScalar(Math.max(0.35, 1.0 - (b.pos.y - b.radius) * 0.12));
      }

      // Trajectory aim guide colored to active Red / Blue / Orange action!
      if (currentScreen === 'playing' && actionMachine.active) {
        const b0 = balls[0];
        const d0 = Math.hypot(b0.pos.x - player.pos.x, b0.pos.z - player.pos.z);
        if (d0 <= 2.4) {
          aimLine.visible = true;
          aimMat.color.set(ACTION_COLORS[actionMachine.active]);
          const fx = -Math.sin(player.yaw);
          const fz = -Math.cos(player.yaw);
          const rx = Math.cos(player.yaw);
          const rz = -Math.sin(player.yaw);
          const attr = aimGeo.getAttribute('position') as THREE.BufferAttribute;
          const reach = actionMachine.active === 'shot' ? 3.5 + actionMachine.chargeRatio * 5.8 : 2.8 + actionMachine.chargeRatio * 3.0;
          for (let i = 0; i < 12; i++) {
            const t = i / 11;
            const dist = t * reach;
            let ox = fx * dist;
            let oz = fz * dist;
            let oy = 0.1;
            if (actionMachine.active === 'control') {
              if (controlDir === 'back') { ox = -fx * dist; oz = -fz * dist; }
              else if (controlDir === 'right') { ox = rx * dist; oz = rz * dist; }
              else if (controlDir === 'left') { ox = -rx * dist; oz = -rz * dist; }
            } else if (actionMachine.active === 'lift') {
              oy = Math.sin(t * Math.PI) * (1.2 + actionMachine.chargeRatio * 0.85);
            } else {
              const bend = t * t * mouseDeltaXAccum * 1.45 * configRef.current.kickCurveSensitivity;
              ox += rx * bend;
              oz += rz * bend;
              oy = Math.max(0.08, Math.sin(t * Math.PI * 0.72) * Math.max(0.15, (player.pitch + 0.16) * 2.2 * configRef.current.kickHeightSensitivity));
            }
            attr.setXYZ(i, b0.pos.x + ox, oy, b0.pos.z + oz);
          }
          attr.needsUpdate = true;
        } else {
          aimLine.visible = false;
        }
      } else {
        aimLine.visible = false;
      }

      // Pooled particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.001);
        } else {
          p.life -= rawDt;
          if (p.life <= 0) {
            p.active = false;
            dummy.position.set(0, -20, 0);
            dummy.scale.setScalar(0.001);
          } else {
            p.vy -= 9.81 * rawDt;
            p.x += p.vx * rawDt;
            p.y = Math.max(0.02, p.y + p.vy * rawDt);
            p.z += p.vz * rawDt;
            dummy.position.set(p.x, p.y, p.z);
            dummy.scale.setScalar((p.life / p.maxLife) * 0.9);
            dummy.rotation.set(p.life * 6, p.life * 4, 0);
          }
        }
        dummy.updateMatrix();
        particleInst.setMatrixAt(i, dummy.matrix);
      }
      particleInst.instanceMatrix.needsUpdate = true;

      // Camera choreography across Menu 3/4 Hero, Vestuario Orbit, 1P & 3P Match!
      cameraTrauma = Math.max(0, cameraTrauma - rawDt * 2.2);
      const shakeAmp = cameraTrauma * cameraTrauma * 0.22;
      _shakeVec.set((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);

      if (currentScreen === 'locker') {
        // Close-up orbitable 3D footballer preview on pitch
        _camPos.set(0.55, 1.24, 5.2 - lockerDist * 1.05);
        _camTarget.set(0.48, 0.94, 5.2);
        camera.fov = THREE.MathUtils.damp(camera.fov, 44, 6, rawDt);
        camera.updateProjectionMatrix();
        camera.position.lerp(_camPos, Math.min(1, 1 - Math.exp(-10 * rawDt)));
        camera.lookAt(_camTarget);
      } else if (isMenuShowcase) {
        // Dramatic asymmetric Main Menu 3/4 hero shot keeping top-left sky completely clear of Jumbotron
        const sway = Math.sin(totalTime * 0.22) * 0.22;
        _camPos.set(-2.25 + sway, 1.56, 1.5);
        _camTarget.set(0.15, 1.05, 5.9);
        camera.fov = THREE.MathUtils.damp(camera.fov, 48, 4, rawDt);
        camera.updateProjectionMatrix();
        camera.position.lerp(_camPos, Math.min(1, 1 - Math.exp(-8 * rawDt)));
        camera.lookAt(_camTarget);
      } else if (perspective === 'first') {
        const eyeY = player.pos.y + (player.isSliding ? 0.65 : player.stumbleTimer > 0 ? 1.25 : 1.66);
        _camPos.set(player.pos.x, eyeY, player.pos.z).add(_shakeVec);
        const fx = -Math.sin(player.yaw) * Math.cos(player.pitch);
        const fy = Math.sin(player.pitch);
        const fz = -Math.cos(player.yaw) * Math.cos(player.pitch);
        _camTarget.set(_camPos.x + fx * 10, _camPos.y + fy * 10, _camPos.z + fz * 10);
        camera.fov = THREE.MathUtils.damp(camera.fov, configRef.current.fovFirstPerson, 8, rawDt);
        camera.updateProjectionMatrix();
        camera.position.copy(_camPos);
        camera.lookAt(_camTarget);
      } else {
        const desiredDist = configRef.current.cameraDistance;
        camCurrentDist = THREE.MathUtils.damp(camCurrentDist, desiredDist, 9, rawDt);
        const sinY = Math.sin(player.yaw);
        const cosY = Math.cos(player.yaw);
        const rightX = cosY;
        const rightZ = -sinY;
        const shoulderOffset = 0.56;
        const lookLift = Math.max(0.95, configRef.current.cameraHeight - player.pitch * 2.2);
        const cx = player.pos.x + sinY * camCurrentDist * Math.cos(player.pitch * 0.45) + rightX * shoulderOffset;
        const cz = player.pos.z + cosY * camCurrentDist * Math.cos(player.pitch * 0.45) + rightZ * shoulderOffset;
        const cy = Math.max(1.0, player.pos.y + lookLift + Math.max(0, -player.pitch * 2.6));
        const maxCamX = PITCH.halfWidth + PITCH.wallMargin - 0.6;
        const maxCamZ = PITCH.halfLength + PITCH.wallMargin - 0.6;
        _camPos.set(Math.max(-maxCamX, Math.min(maxCamX, cx)), cy, Math.max(-maxCamZ, Math.min(maxCamZ, cz))).add(_shakeVec);
        _camTarget.set(player.pos.x - sinY * 7.2, player.pos.y + 0.92 + Math.sin(player.pitch) * 5.2, player.pos.z - cosY * 7.2);
        camera.fov = THREE.MathUtils.damp(camera.fov, configRef.current.fovThirdPerson + (player.isSprinting ? 4 : 0), 6, rawDt);
        camera.updateProjectionMatrix();
        camera.position.lerp(_camPos, Math.min(1, 1 - Math.exp(-configRef.current.cameraSmoothing * rawDt)));
        camera.lookAt(_camTarget);
      }

      renderer.render(scene, camera);

      if (tickStart - lastHudEmit > 80) {
        lastHudEmit = tickStart;
        const counts = stadium.getCounts();
        const perf: PerfMetrics = {
          fps: measuredFps,
          frameMs: measuredFrameMs,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          gpuRenderer,
          isSoftwareGl,
          activeLights: counts.activeLights,
          physicsMs: measuredPhysicsMs,
          grassInstances: counts.grassInstances,
          crowdInstances: counts.crowdInstances,
        };
        const elevDeg = Math.round(Math.max(0, Math.min(58, 5 + (player.pitch + 0.12) * 68 * configRef.current.kickHeightSensitivity)));
        onHudRef.current({
          screen: currentScreen,
          mode: activeMode,
          matchState,
          perspective,
          homeScore,
          awayScore,
          matchSeconds,
          durationSeconds: durationSec,
          stamina: Math.round(player.stamina),
          chargeRatio: actionMachine.chargeRatio,
          chargeAction: actionMachine.active,
          lastActionColor: actionMachine.lastAction,
          chargeFeedback: actionMachine.feedback,
          controlDir,
          pendingCurve: mouseDeltaXAccum,
          elevationDeg: elevDeg,
          ballCount: balls.length,
          lastKickSpeedKmh,
          lastGoal,
          lastFoul,
          restartNotice,
          playerYellows: player.yellowCards,
          playerSentOff: player.sentOff,
          pointerLocked,
          perf,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      clearBots();
      stadium.dispose();
      localPlayerRig.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      ballTex.dispose();
      ballShadowGeo.dispose();
      playerShadowGeo.dispose();
      shadowMat.dispose();
      shadowTex?.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      aimGeo.dispose();
      aimMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [handleRef]);

  return <div ref={mountRef} className="fixed inset-0 h-full w-full bg-[#06110c]" />;
}
