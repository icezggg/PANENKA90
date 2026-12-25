import {
  PITCH,
  type BallState,
  type CardType,
  type ControlDirection,
  type FoulEvent,
  type GameConfig,
  type GoalEvent,
  type MatchRulesConfig,
  type MouseActionType,
  type NetImpact,
  type PitchDimensions,
  type PlayerAnimAction,
  type PlayerState,
  type RestartEvent,
  type TeamId,
  type Vec3,
} from './types';

export const GRAVITY = -9.81;
export const BALL_RADIUS = 0.115;
export const BALL_GROUND_RESTITUTION = 0.64;
export const BALL_GROUND_FRICTION = 0.982;
export const BALL_AIR_DRAG = 0.16;
export const BALL_SPIN_DECAY = 0.42;
export const MAGNUS_COEFFICIENT = 0.0155;
export const POST_RADIUS = 0.068;
export const NET_THICKNESS = 0.06;

/** Standardized competitive hitbox — NEVER modified by visual height/build customization! */
export const PLAYER_RADIUS = 0.38;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_WALK_SPEED = 6.2;
export const PLAYER_SPRINT_SPEED = 9.4;
/** Acceleration reaches target speed in ~0.5s from rest uniformly for every player/bot. */
export const PLAYER_ACCEL_TIME = 0.5;
export const PLAYER_ACCEL_GROUND = PLAYER_SPRINT_SPEED / PLAYER_ACCEL_TIME; // 18.8 m/s²
export const PLAYER_ACCEL_AIR = 7.5;
export const PLAYER_FRICTION = 14.5;
export const PLAYER_JUMP_VELOCITY = 6.6;
export const SLIDE_SPEED = 11.4;
export const SLIDE_DURATION = 0.5;
export const SLIDE_COOLDOWN = 0.85;
export const KICK_RANGE = 1.7;

export interface ActionMachineState {
  active: MouseActionType | null;
  startedAtMs: number;
  chargeRatio: number;
  lastAction: MouseActionType | null;
  feedback: 'idle' | 'charging' | 'executed' | 'cancelled';
  feedbackTimer: number;
}

export function createActionMachine(): ActionMachineState {
  return {
    active: null,
    startedAtMs: 0,
    chargeRatio: 0,
    lastAction: null,
    feedback: 'idle',
    feedbackTimer: 0,
  };
}

/**
 * Strictly exclusive 3-button mouse state machine:
 * Starting a new action while one is already charging cancels the previous action without firing it.
 */
export function startMouseAction(machine: ActionMachineState, action: MouseActionType, nowMs: number): { cancelledPrevious: boolean } {
  let cancelledPrevious = false;
  if (machine.active !== null && machine.active !== action) {
    cancelledPrevious = true;
    machine.feedback = 'cancelled';
    machine.feedbackTimer = 0.45;
  }
  machine.active = action;
  machine.startedAtMs = nowMs;
  machine.chargeRatio = 0.14;
  machine.lastAction = action;
  if (!cancelledPrevious) {
    machine.feedback = 'charging';
  }
  return { cancelledPrevious };
}

export function updateMouseActionCharge(machine: ActionMachineState, nowMs: number, dt: number): void {
  if (machine.active) {
    const heldSec = Math.max(0, (nowMs - machine.startedAtMs) / 1000);
    const maxSec = machine.active === 'shot' ? 0.72 : machine.active === 'control' ? 0.5 : 0.45;
    machine.chargeRatio = Math.min(1, 0.14 + (heldSec / maxSec) * 0.86);
    if (machine.feedbackTimer > 0) {
      machine.feedbackTimer = Math.max(0, machine.feedbackTimer - dt);
      if (machine.feedbackTimer <= 0) machine.feedback = 'charging';
    }
  } else if (machine.feedbackTimer > 0) {
    machine.feedbackTimer = Math.max(0, machine.feedbackTimer - dt);
    if (machine.feedbackTimer <= 0) machine.feedback = 'idle';
  }
}

export function releaseMouseAction(
  machine: ActionMachineState,
  action: MouseActionType,
): { fire: boolean; ratio: number } {
  if (machine.active !== action) {
    return { fire: false, ratio: 0 };
  }
  const ratio = Math.max(0.14, machine.chargeRatio);
  machine.active = null;
  machine.chargeRatio = 0;
  machine.lastAction = action;
  machine.feedback = 'executed';
  machine.feedbackTimer = 0.35;
  return { fire: true, ratio };
}

export function cancelMouseAction(machine: ActionMachineState): void {
  if (machine.active !== null) {
    machine.active = null;
    machine.chargeRatio = 0;
    machine.feedback = 'cancelled';
    machine.feedbackTimer = 0.45;
  }
}

export function createPlayerEntity(
  id: string,
  team: TeamId,
  isBot: boolean,
  role: PlayerState['role'],
  x: number,
  z: number,
  yaw = team === 'home' ? 0 : Math.PI,
): PlayerState {
  return {
    id,
    team,
    isBot,
    role,
    homeAnchor: { x, y: 0, z },
    pos: { x, y: 0, z },
    vel: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: -0.08,
    grounded: true,
    stamina: 100,
    isSprinting: false,
    isSliding: false,
    slideTimer: 0,
    slideCooldown: 0,
    slideDir: { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) },
    jumpBufferTimer: 0,
    coyoteTimer: 0.1,
    gaitPhase: 0,
    kickAnimTimer: 0,
    kickAnimDuration: 0.28,
    kickAnimAction: 'none',
    stumbleTimer: 0,
    yellowCards: 0,
    sentOff: false,
    landingSquash: 0,
    takeoffStretch: 0,
  };
}

export function createDefaultPlayer(): PlayerState {
  return createPlayerEntity('local-player', 'home', false, 'player', 0, 5.2, 0);
}

export function createBall(id: number, x = 0, z = 0): BallState {
  return {
    id,
    pos: { x, y: BALL_RADIUS, z },
    vel: { x: 0, y: 0, z: 0 },
    spin: { x: 0, y: 0, z: 0 },
    radius: BALL_RADIUS,
    lastTouchTeam: 'home',
    lastTouchPlayerId: 'local-player',
    lastTouchSpeedKmh: 0,
    lastTouchSpinRpm: 0,
    lastTouchDistanceM: 0,
    scoredCooldown: 0,
    inNet: false,
  };
}

export interface PlayerInputIntent {
  forward: number;
  right: number;
  sprint: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  slideJustPressed: boolean;
}

/**
 * Resolves a sphere/circle in XZ against an axis-aligned 2D wall slab `[minX,maxX] x [minZ,maxZ]`.
 * Works symmetrically from BOTH inside and outside the goal net — prevents passing through from ANY side!
 */
function collideBoxXZ(
  pos: Vec3,
  vel: Vec3,
  radius: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  restitution: number,
  dampTangent = 1,
): boolean {
  const closestX = Math.max(minX, Math.min(maxX, pos.x));
  const closestZ = Math.max(minZ, Math.min(maxZ, pos.z));
  const dx = pos.x - closestX;
  const dz = pos.z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) return false;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    pos.x = closestX + nx * radius;
    pos.z = closestZ + nz * radius;
    const vn = vel.x * nx + vel.z * nz;
    if (vn < 0) {
      vel.x -= (1 + restitution) * vn * nx;
      vel.z -= (1 + restitution) * vn * nz;
      vel.x *= dampTangent;
      vel.z *= dampTangent;
    }
    return true;
  }

  // Center is deeply inside slab: push out along minimum penetration axis
  const leftPen = pos.x - minX;
  const rightPen = maxX - pos.x;
  const backPen = pos.z - minZ;
  const frontPen = maxZ - pos.z;
  const m = Math.min(leftPen, rightPen, backPen, frontPen);
  if (m === leftPen) {
    pos.x = minX - radius;
    vel.x = Math.min(0, -Math.abs(vel.x) * restitution);
  } else if (m === rightPen) {
    pos.x = maxX + radius;
    vel.x = Math.max(0, Math.abs(vel.x) * restitution);
  } else if (m === backPen) {
    pos.z = minZ - radius;
    vel.z = Math.min(0, -Math.abs(vel.z) * restitution);
  } else {
    pos.z = maxZ + radius;
    vel.z = Math.max(0, Math.abs(vel.z) * restitution);
  }
  return true;
}

function collideCylinderPostEntity(
  pos: Vec3,
  vel: Vec3,
  entityRadius: number,
  px: number,
  pz: number,
  maxH: number,
  restitution: number,
): boolean {
  if (pos.y > maxH + entityRadius) return false;
  const dx = pos.x - px;
  const dz = pos.z - pz;
  const dist = Math.hypot(dx, dz);
  const minD = entityRadius + POST_RADIUS;
  if (dist < minD && dist > 1e-5) {
    const nx = dx / dist;
    const nz = dz / dist;
    pos.x = px + nx * minD;
    pos.z = pz + nz * minD;
    const vn = vel.x * nx + vel.z * nz;
    if (vn < 0) {
      vel.x -= (1 + restitution) * vn * nx;
      vel.z -= (1 + restitution) * vn * nz;
    }
    return true;
  }
  return false;
}

/**
 * Resolves solid physical collisions for ANY actor (player or bot) against both goals'
 * posts, side nets, back nets, and top nets from INSIDE and OUTSIDE.
 */
export function resolveEntityGoalCollisions(
  pos: Vec3,
  vel: Vec3,
  radius: number,
  height: number,
  pitch: PitchDimensions = PITCH,
): boolean {
  let hit = false;
  const sides: ('north' | 'south')[] = ['north', 'south'];
  const gw = pitch.goalHalfWidth;
  const gh = pitch.goalHeight;
  const gd = pitch.goalDepth;
  const halfT = NET_THICKNESS * 0.5;

  for (const side of sides) {
    const dir = side === 'north' ? -1 : 1;
    const gz = dir * pitch.halfLength;
    const backZ = gz + dir * gd;
    const minZ = Math.min(gz, backZ);
    const maxZ = Math.max(gz, backZ);

    // Left & right cylindrical posts
    if (collideCylinderPostEntity(pos, vel, radius, -gw, gz, gh, 0.0)) hit = true;
    if (collideCylinderPostEntity(pos, vel, radius, gw, gz, gh, 0.0)) hit = true;

    // Only collide vertical net panels if actor overlaps goal height
    if (pos.y < gh) {
      // Back net slab
      if (collideBoxXZ(pos, vel, radius, -gw - halfT, gw + halfT, backZ - halfT, backZ + halfT, 0.0)) {
        hit = true;
      }
      // Left & right side net slabs
      if (collideBoxXZ(pos, vel, radius, -gw - halfT, -gw + halfT, minZ, maxZ, 0.0)) {
        hit = true;
      }
      if (collideBoxXZ(pos, vel, radius, gw - halfT, gw + halfT, minZ, maxZ, 0.0)) {
        hit = true;
      }
    }

    // Prevent jumping straight through roof net when inside footprint
    if (pos.x > -gw && pos.x < gw && pos.z > minZ && pos.z < maxZ) {
      if (pos.y + height > gh && pos.y < gh + 0.3 && vel.y > 0) {
        pos.y = gh - height;
        vel.y = 0;
        hit = true;
      }
    }
  }
  return hit;
}

/**
 * Solid capsule-to-capsule collision between two footballers.
 * Acts like a physical barrier: zero pass-through, zero launch/explosion, zero permanent stat change.
 */
export function resolvePlayerPlayerCollision(
  a: PlayerState,
  b: PlayerState,
  rules: MatchRulesConfig,
): { collided: boolean; foul: FoulEvent | null } {
  if (a.sentOff || b.sentOff) return { collided: false, foul: null };
  const vertOverlap = Math.abs(a.pos.y - b.pos.y) < PLAYER_HEIGHT;
  if (!vertOverlap) return { collided: false, foul: null };

  const dx = b.pos.x - a.pos.x;
  const dz = b.pos.z - a.pos.z;
  const dist = Math.hypot(dx, dz);
  const minDist = PLAYER_RADIUS * 2;
  if (dist >= minDist) return { collided: false, foul: null };

  const nx = dist > 1e-4 ? dx / dist : 1;
  const nz = dist > 1e-4 ? dz / dist : 0;
  const overlap = minDist - dist;

  // Separate evenly (solid barrier, no launch!)
  a.pos.x -= nx * (overlap * 0.5);
  a.pos.z -= nz * (overlap * 0.5);
  b.pos.x += nx * (overlap * 0.5);
  b.pos.z += nz * (overlap * 0.5);

  // Stop only the approaching velocity component along contact normal (no bounce/explosion!)
  const vaN = a.vel.x * nx + a.vel.z * nz;
  const vbN = b.vel.x * nx + b.vel.z * nz;
  const relSpeed = vaN - vbN;
  if (relSpeed > 0) {
    a.vel.x -= vaN * nx;
    a.vel.z -= vaN * nz;
    b.vel.x -= vbN * nx;
    b.vel.z -= vbN * nz;
  }

  // Evaluate illegal slide tackle foul (never triggered by normal shoulder/body contact!)
  let foul: FoulEvent | null = null;
  if (rules.foulsEnabled && a.team !== b.team && relSpeed > 4.2) {
    const aSlides = a.isSliding && a.slideTimer > 0.08 && b.stumbleTimer <= 0;
    const bSlides = b.isSliding && b.slideTimer > 0.08 && a.stumbleTimer <= 0;

    const handleFoul = (offender: PlayerState, victim: PlayerState) => {
      victim.stumbleTimer = 0.65;
      victim.vel.x *= 0.2;
      victim.vel.z *= 0.2;
      offender.isSliding = false;
      offender.slideTimer = 0;

      // Determine penalty box (14.5m x 12.2m on defender's goal side)
      const victimDefendsNorth = victim.team === 'home';
      const inBoxX = Math.abs(victim.pos.x) <= 14.5;
      const inBoxZ = victimDefendsNorth
        ? victim.pos.z <= -PITCH.halfLength + 12.2
        : victim.pos.z >= PITCH.halfLength - 12.2;
      const isPenalty = rules.penaltiesEnabled && inBoxX && inBoxZ;

      let card: CardType | 'none' = 'none';
      if (rules.cardsEnabled) {
        const dangerous = relSpeed > 8.2 || isPenalty;
        if (dangerous && offender.yellowCards === 0) {
          offender.yellowCards = 1;
          card = 'yellow';
        } else if (offender.yellowCards >= 1) {
          offender.yellowCards += 1;
          offender.sentOff = true;
          card = 'second_yellow';
        } else if (relSpeed > 10.6) {
          offender.sentOff = true;
          card = 'red';
        }
      }

      return {
        offenderId: offender.id,
        offenderTeam: offender.team,
        victimId: victim.id,
        card,
        isPenalty,
        spot: { x: victim.pos.x, y: 0, z: victim.pos.z },
      } satisfies FoulEvent;
    };

    if (aSlides) foul = handleFoul(a, b);
    else if (bSlides) foul = handleFoul(b, a);
  }

  return { collided: true, foul };
}

export function stepPlayerPhysics(
  player: PlayerState,
  input: PlayerInputIntent,
  dt: number,
  pitch: PitchDimensions = PITCH,
): { jumped: boolean; landed: boolean; slid: boolean } {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  let jumped = false;
  let landed = false;
  let slid = false;

  if (player.slideCooldown > 0) player.slideCooldown = Math.max(0, player.slideCooldown - clampedDt);
  if (player.kickAnimTimer > 0) player.kickAnimTimer = Math.max(0, player.kickAnimTimer - clampedDt);
  if (player.stumbleTimer > 0) player.stumbleTimer = Math.max(0, player.stumbleTimer - clampedDt);
  if (player.jumpBufferTimer > 0) player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - clampedDt);
  if (input.jumpJustPressed) player.jumpBufferTimer = 0.12;
  if (player.grounded) player.coyoteTimer = 0.1;
  else player.coyoteTimer = Math.max(0, player.coyoteTimer - clampedDt);

  const sinY = Math.sin(player.yaw);
  const cosY = Math.cos(player.yaw);
  const fwdX = -sinY;
  const fwdZ = -cosY;
  const rightX = cosY;
  const rightZ = -sinY;

  let wishX = fwdX * input.forward + rightX * input.right;
  let wishZ = fwdZ * input.forward + rightZ * input.right;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 1e-4) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  const canAct = player.stumbleTimer <= 0 && !player.sentOff;

  if (
    canAct &&
    input.slideJustPressed &&
    player.grounded &&
    !player.isSliding &&
    player.slideCooldown <= 0 &&
    player.stamina >= 18
  ) {
    player.isSliding = true;
    player.slideTimer = SLIDE_DURATION;
    player.slideCooldown = SLIDE_COOLDOWN;
    player.stamina = Math.max(0, player.stamina - 18);
    if (wishLen > 0.1) {
      player.slideDir.x = wishX;
      player.slideDir.z = wishZ;
    } else {
      player.slideDir.x = fwdX;
      player.slideDir.z = fwdZ;
    }
    player.vel.x = player.slideDir.x * SLIDE_SPEED;
    player.vel.z = player.slideDir.z * SLIDE_SPEED;
    slid = true;
  }

  if (player.stumbleTimer > 0) {
    player.vel.x *= Math.exp(-6 * clampedDt);
    player.vel.z *= Math.exp(-6 * clampedDt);
    player.isSprinting = false;
  } else if (player.isSliding) {
    player.slideTimer -= clampedDt;
    const decel = Math.exp(-3.4 * clampedDt);
    player.vel.x *= decel;
    player.vel.z *= decel;
    if (player.slideTimer <= 0) player.isSliding = false;
    player.isSprinting = false;
  } else if (canAct) {
    const wantsSprint = input.sprint && wishLen > 0.1 && player.stamina > 2;
    player.isSprinting = wantsSprint;
    const maxSpeed = wantsSprint ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;

    if (wantsSprint) {
      player.stamina = Math.max(0, player.stamina - 22 * clampedDt);
    } else {
      const regenRate = wishLen < 0.1 ? 26 : 15;
      player.stamina = Math.min(100, player.stamina + regenRate * clampedDt);
    }

    const accelRate = player.grounded ? PLAYER_ACCEL_GROUND : PLAYER_ACCEL_AIR;
    if (wishLen > 0.01) {
      const targetVx = wishX * maxSpeed;
      const targetVz = wishZ * maxSpeed;
      const dvx = targetVx - player.vel.x;
      const dvz = targetVz - player.vel.z;
      const dLen = Math.hypot(dvx, dvz);
      const maxDelta = accelRate * clampedDt;
      if (dLen <= maxDelta || dLen < 1e-5) {
        player.vel.x = targetVx;
        player.vel.z = targetVz;
      } else {
        player.vel.x += (dvx / dLen) * maxDelta;
        player.vel.z += (dvz / dLen) * maxDelta;
      }
    } else if (player.grounded) {
      const fric = Math.exp(-PLAYER_FRICTION * clampedDt);
      player.vel.x *= fric;
      player.vel.z *= fric;
      if (Math.hypot(player.vel.x, player.vel.z) < 0.04) {
        player.vel.x = 0;
        player.vel.z = 0;
      }
    }
  }

  // Jump with coyote time & buffering
  if (canAct && player.jumpBufferTimer > 0 && player.coyoteTimer > 0 && !player.isSliding) {
    player.vel.y = PLAYER_JUMP_VELOCITY;
    player.grounded = false;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.takeoffStretch = 1;
    jumped = true;
  }

  if (!input.jumpHeld && player.vel.y > 2.2) {
    player.vel.y *= Math.pow(0.45, clampedDt * 12);
  }

  const prevGrounded = player.grounded;
  player.vel.y += GRAVITY * clampedDt;
  player.pos.x += player.vel.x * clampedDt;
  player.pos.y += player.vel.y * clampedDt;
  player.pos.z += player.vel.z * clampedDt;

  if (player.pos.y <= 0) {
    if (!prevGrounded && player.vel.y < -1.5) {
      player.landingSquash = Math.min(1, Math.abs(player.vel.y) / 8);
      landed = true;
    }
    player.pos.y = 0;
    player.vel.y = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  player.landingSquash *= Math.exp(-10 * clampedDt);
  player.takeoffStretch *= Math.exp(-10 * clampedDt);

  const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
  if (player.grounded && !player.isSliding && player.stumbleTimer <= 0) {
    player.gaitPhase += horizSpeed * clampedDt * 1.48;
  }

  // Solid collision against goal posts and goal nets (blocks players from inside & outside!)
  resolveEntityGoalCollisions(player.pos, player.vel, PLAYER_RADIUS, PLAYER_HEIGHT, pitch);

  // Clamp player inside stadium LED perimeter boards
  const maxX = pitch.halfWidth + pitch.wallMargin - PLAYER_RADIUS;
  const maxZ = pitch.halfLength + pitch.wallMargin - PLAYER_RADIUS;
  if (player.pos.x < -maxX) {
    player.pos.x = -maxX;
    player.vel.x = Math.max(0, player.vel.x);
  } else if (player.pos.x > maxX) {
    player.pos.x = maxX;
    player.vel.x = Math.min(0, player.vel.x);
  }
  if (player.pos.z < -maxZ) {
    player.pos.z = -maxZ;
    player.vel.z = Math.max(0, player.vel.z);
  } else if (player.pos.z > maxZ) {
    player.pos.z = maxZ;
    player.vel.z = Math.min(0, player.vel.z);
  }

  return { jumped, landed, slid };
}

export function computeKickVelocity(
  yaw: number,
  cameraPitch: number,
  chargeRatio: number,
  action: MouseActionType,
  curveInput: number,
  controlDir: ControlDirection,
  config: GameConfig,
): { vel: Vec3; spin: Vec3; elevationDeg: number; animAction: PlayerAnimAction } {
  const charge = Math.min(1, Math.max(0, chargeRatio));
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  if (action === 'control') {
    // Blue RMB: Oriented Control — directional physical touch without teleport or magnetism!
    let dirX = fwdX;
    let dirZ = fwdZ;
    let animAction: PlayerAnimAction = 'control_forward';
    if (controlDir === 'back') {
      dirX = -fwdX;
      dirZ = -fwdZ;
      animAction = 'control_back';
    } else if (controlDir === 'right') {
      dirX = rightX;
      dirZ = rightZ;
      animAction = 'control_right';
    } else if (controlDir === 'left') {
      dirX = -rightX;
      dirZ = -rightZ;
      animAction = 'control_left';
    }
    const speed = 5.2 + charge * 8.4; // controlled touch -> crisp directional push
    return {
      vel: { x: dirX * speed, y: 0.35 + charge * 1.1, z: dirZ * speed },
      spin: { x: 0, y: 0, z: 0 },
      elevationDeg: 4,
      animAction,
    };
  }

  if (action === 'lift') {
    // Orange MMB: Elevation scoop — ~200 cm max apex for 180 cm player visual height!
    const refHeightM = Math.max(1.68, Math.min(1.95, config.customization.visualHeightCm / 100));
    const maxApexM = refHeightM * (2.0 / 1.8) * (0.45 + 0.55 * charge); // ~2.0m at 1.80m full charge
    const vy = Math.sqrt(Math.max(1.0, 2 * Math.abs(GRAVITY) * maxApexM));
    const fwdSpeed = 2.6 + charge * 5.8;
    const clampedCurve = Math.max(-1, Math.min(1, curveInput));
    return {
      vel: { x: fwdX * fwdSpeed, y: vy, z: fwdZ * fwdSpeed },
      spin: { x: rightX * 8, y: clampedCurve * 8 * config.kickCurveSensitivity, z: rightZ * 8 },
      elevationDeg: Math.round((Math.atan2(vy, Math.max(0.1, fwdSpeed)) * 180) / Math.PI),
      animAction: 'lift',
    };
  }

  // Red LMB: Shot / Tap
  const baseDeg = 5;
  const pitchOffsetRad = cameraPitch + 0.12;
  const liftDeg = Math.max(
    0,
    Math.min(58, baseDeg + pitchOffsetRad * 68 * config.kickHeightSensitivity + charge * 5),
  );
  const elevRad = (liftDeg * Math.PI) / 180;
  const speed = 10.5 + charge * 22.5; // 10.5 m/s tap up to 33 m/s rocket!
  const horizSpeed = speed * Math.cos(elevRad);
  const vertSpeed = speed * Math.sin(elevRad);

  const clampedCurve = Math.max(-1, Math.min(1, curveInput));
  const sideSpin = clampedCurve * 26 * config.kickCurveSensitivity * (0.45 + 0.55 * charge);
  const backSpin = 2.5 * charge;

  return {
    vel: { x: fwdX * horizSpeed, y: vertSpeed, z: fwdZ * horizSpeed },
    spin: { x: rightX * backSpin, y: sideSpin, z: rightZ * backSpin },
    elevationDeg: Math.round(liftDeg),
    animAction: charge > 0.36 ? 'shot_power' : 'tap',
  };
}

export function applyManualKickToBall(
  player: PlayerState,
  ball: BallState,
  chargeRatio: number,
  action: MouseActionType,
  curveInput: number,
  controlDir: ControlDirection,
  config: GameConfig,
): { kicked: boolean; speedKmh: number; spinRpm: number } {
  if (player.sentOff || player.stumbleTimer > 0) {
    return { kicked: false, speedKmh: 0, spinRpm: 0 };
  }
  const dx = ball.pos.x - player.pos.x;
  const dz = ball.pos.z - player.pos.z;
  const dy = ball.pos.y - (player.pos.y + 0.45);
  const distHoriz = Math.hypot(dx, dz);

  const range = action === 'control' ? KICK_RANGE + 0.3 : KICK_RANGE;
  if (distHoriz > range || Math.abs(dy) > 1.55) {
    return { kicked: false, speedKmh: 0, spinRpm: 0 };
  }

  const { vel, spin, animAction } = computeKickVelocity(
    player.yaw,
    player.pitch,
    chargeRatio,
    action,
    curveInput,
    controlDir,
    config,
  );

  const inherit = action === 'control' ? 0.32 : action === 'lift' ? 0.18 : 0.25;
  ball.vel.x = vel.x + player.vel.x * inherit;
  ball.vel.y = vel.y;
  ball.vel.z = vel.z + player.vel.z * inherit;
  ball.spin.x = spin.x;
  ball.spin.y = spin.y;
  ball.spin.z = spin.z;
  ball.inNet = false;

  ball.lastTouchTeam = player.team;
  ball.lastTouchPlayerId = player.id;

  const speed = Math.hypot(ball.vel.x, ball.vel.y, ball.vel.z);
  const speedKmh = speed * 3.6;
  const spinRpm = (Math.abs(ball.spin.y) * 60) / (Math.PI * 2);

  const goalZ = ball.vel.z <= 0 ? -PITCH.halfLength : PITCH.halfLength;
  ball.lastTouchSpeedKmh = speedKmh;
  ball.lastTouchSpinRpm = spinRpm;
  ball.lastTouchDistanceM = Math.hypot(ball.pos.x, ball.pos.z - goalZ);

  const dur = animAction === 'shot_power' ? 0.38 : animAction === 'lift' ? 0.3 : 0.24;
  player.kickAnimDuration = dur;
  player.kickAnimTimer = dur;
  player.kickAnimAction = animAction;

  return { kicked: true, speedKmh, spinRpm };
}

export function resolvePlayerBallTouch(
  player: PlayerState,
  ball: BallState,
): { touched: boolean; impactSpeed: number } {
  if (player.sentOff) return { touched: false, impactSpeed: 0 };
  const dx = ball.pos.x - player.pos.x;
  const dz = ball.pos.z - player.pos.z;
  const dist = Math.hypot(dx, dz);
  const minDist = PLAYER_RADIUS + ball.radius;

  if (dist >= minDist || ball.pos.y > player.pos.y + PLAYER_HEIGHT + ball.radius) {
    return { touched: false, impactSpeed: 0 };
  }

  const nx = dist > 1e-4 ? dx / dist : -Math.sin(player.yaw);
  const nz = dist > 1e-4 ? dz / dist : -Math.cos(player.yaw);
  const overlap = minDist - dist;

  ball.pos.x += nx * overlap;
  ball.pos.z += nz * overlap;
  ball.lastTouchTeam = player.team;
  ball.lastTouchPlayerId = player.id;

  const relVx = player.vel.x - ball.vel.x;
  const relVz = player.vel.z - ball.vel.z;
  const approaching = relVx * nx + relVz * nz;

  if (approaching > 0) {
    const pushFactor = player.isSliding ? 1.45 : player.isSprinting ? 1.15 : 1.02;
    ball.vel.x += nx * approaching * pushFactor;
    ball.vel.z += nz * approaching * pushFactor;
    if (player.isSliding) {
      ball.vel.y = Math.max(ball.vel.y, 1.35);
    }
    return { touched: true, impactSpeed: approaching };
  }
  return { touched: false, impactSpeed: 0 };
}

function collideCrossbarBall(ball: BallState, goalZ: number, pitch: PitchDimensions): boolean {
  if (Math.abs(ball.pos.x) > pitch.goalHalfWidth + POST_RADIUS) return false;
  const dy = ball.pos.y - pitch.goalHeight;
  const dz = ball.pos.z - goalZ;
  const dist = Math.hypot(dy, dz);
  const minD = ball.radius + POST_RADIUS;
  if (dist < minD && dist > 1e-5) {
    const ny = dy / dist;
    const nz = dz / dist;
    ball.pos.y = pitch.goalHeight + ny * minD;
    ball.pos.z = goalZ + nz * minD;
    const vn = ball.vel.y * ny + ball.vel.z * nz;
    if (vn < 0) {
      ball.vel.y -= 1.82 * vn * ny;
      ball.vel.z -= 1.82 * vn * nz;
    }
    return true;
  }
  return false;
}

export function stepBallPhysics(
  ball: BallState,
  dt: number,
  pitch: PitchDimensions = PITCH,
  detectOutOfBounds = false,
): {
  bounced: boolean;
  hitPost: boolean;
  goal: GoalEvent | null;
  netImpact: NetImpact | null;
  restart: RestartEvent | null;
} {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  // Adaptive continuous substepping prevents tunneling even on 120 km/h rockets!
  const speedNow = Math.hypot(ball.vel.x, ball.vel.y, ball.vel.z);
  const substeps = Math.max(4, Math.min(12, Math.ceil((speedNow * clampedDt) / (ball.radius * 0.45))));
  const subDt = clampedDt / substeps;

  let bounced = false;
  let hitPost = false;
  let goal: GoalEvent | null = null;
  let netImpact: NetImpact | null = null;
  let restart: RestartEvent | null = null;

  if (ball.scoredCooldown > 0) {
    ball.scoredCooldown = Math.max(0, ball.scoredCooldown - clampedDt);
  }

  for (let s = 0; s < substeps; s++) {
    // Aerodynamic drag
    const drag = Math.exp(-BALL_AIR_DRAG * subDt);
    ball.vel.x *= drag;
    ball.vel.z *= drag;
    ball.vel.y = ball.vel.y * Math.exp(-BALL_AIR_DRAG * 0.5 * subDt) + GRAVITY * subDt;

    // Magnus spin force
    const mx = MAGNUS_COEFFICIENT * (ball.spin.y * ball.vel.z - ball.spin.z * ball.vel.y);
    const my = MAGNUS_COEFFICIENT * (ball.spin.z * ball.vel.x - ball.spin.x * ball.vel.z);
    const mz = MAGNUS_COEFFICIENT * (ball.spin.x * ball.vel.y - ball.spin.y * ball.vel.x);
    ball.vel.x += mx * subDt;
    ball.vel.y += my * subDt;
    ball.vel.z += mz * subDt;

    // Spin decay
    const spinDecay = Math.exp(-BALL_SPIN_DECAY * subDt);
    ball.spin.x *= spinDecay;
    ball.spin.y *= spinDecay;
    ball.spin.z *= spinDecay;

    ball.pos.x += ball.vel.x * subDt;
    ball.pos.y += ball.vel.y * subDt;
    ball.pos.z += ball.vel.z * subDt;

    // Ground bounce & turf friction
    if (ball.pos.y <= ball.radius) {
      ball.pos.y = ball.radius;
      if (ball.vel.y < -1.1) {
        ball.vel.y = -ball.vel.y * BALL_GROUND_RESTITUTION;
        bounced = true;
      } else {
        ball.vel.y = 0;
      }
      const groundFric = Math.pow(BALL_GROUND_FRICTION, subDt * 60);
      ball.vel.x *= groundFric;
      ball.vel.z *= groundFric;
      ball.spin.y *= Math.exp(-1.4 * subDt);
    }

    // Both goals: posts, crossbar, AND bidirectional solid net panels (blocks inside AND outside!)
    const gw = pitch.goalHalfWidth;
    const gh = pitch.goalHeight;
    const gd = pitch.goalDepth;
    const halfT = NET_THICKNESS * 0.5;
    const sides: ('north' | 'south')[] = ['north', 'south'];

    for (const side of sides) {
      const dir = side === 'north' ? -1 : 1;
      const gz = dir * pitch.halfLength;
      const backZ = gz + dir * gd;
      const minZ = Math.min(gz, backZ);
      const maxZ = Math.max(gz, backZ);

      // Cylindrical posts & crossbar
      if (collideCylinderPostEntity(ball.pos, ball.vel, ball.radius, -gw, gz, gh, 0.82)) hitPost = true;
      if (collideCylinderPostEntity(ball.pos, ball.vel, ball.radius, gw, gz, gh, 0.82)) hitPost = true;
      if (collideCrossbarBall(ball, gz, pitch)) hitPost = true;

      // Bidirectional solid net walls (block BOTH shots inside and stray balls outside!)
      if (ball.pos.y < gh + ball.radius * 0.4) {
        const hitBack = collideBoxXZ(ball.pos, ball.vel, ball.radius, -gw - halfT, gw + halfT, backZ - halfT, backZ + halfT, 0.16, 0.55);
        const hitLeft = collideBoxXZ(ball.pos, ball.vel, ball.radius, -gw - halfT, -gw + halfT, minZ, maxZ, 0.16, 0.55);
        const hitRight = collideBoxXZ(ball.pos, ball.vel, ball.radius, gw - halfT, gw + halfT, minZ, maxZ, 0.16, 0.55);
        if (hitBack || hitLeft || hitRight) {
          netImpact = {
            side,
            x: ball.pos.x,
            y: ball.pos.y,
            z: ball.pos.z,
            strength: Math.min(1, Math.max(0.2, speedNow / 24)),
          };
        }
      }

      // Solid top roof net (both from below inside goal and from above outside)
      if (ball.pos.x > -gw - ball.radius && ball.pos.x < gw + ball.radius && ball.pos.z > minZ - ball.radius && ball.pos.z < maxZ + ball.radius) {
        if (Math.abs(ball.pos.y - gh) < ball.radius + halfT) {
          if (ball.pos.y < gh) {
            ball.pos.y = gh - ball.radius - halfT;
            if (ball.vel.y > 0) ball.vel.y = -ball.vel.y * 0.16;
          } else {
            ball.pos.y = gh + ball.radius + halfT;
            if (ball.vel.y < 0) ball.vel.y = -ball.vel.y * 0.28;
          }
          netImpact = {
            side,
            x: ball.pos.x,
            y: gh,
            z: ball.pos.z,
            strength: Math.min(1, Math.max(0.2, speedNow / 24)),
          };
        }
      }

      // Strict goal detection: ball must COMPLETELY cross goal line strictly between posts and below crossbar
      const insideMouthX = Math.abs(ball.pos.x) < gw - POST_RADIUS - ball.radius * 0.15;
      const underBar = ball.pos.y < gh - POST_RADIUS - ball.radius * 0.15;
      const completelyOver =
        side === 'north'
          ? ball.pos.z < -pitch.halfLength - ball.radius
          : ball.pos.z > pitch.halfLength + ball.radius;

      if (insideMouthX && underBar && completelyOver && ball.scoredCooldown <= 0 && !goal) {
        ball.scoredCooldown = 3.5;
        ball.inNet = true;
        const scoringTeam: TeamId = side === 'north' ? 'home' : 'away';
        goal = {
          side,
          scoringTeam,
          speedKmh: Math.max(ball.lastTouchSpeedKmh, speedNow * 3.6),
          spinRpm: ball.lastTouchSpinRpm,
          distanceM: ball.lastTouchDistanceM,
        };
      }
    }

    // Out-of-bounds rule triggers (only when match rules are active)
    if (detectOutOfBounds && !goal && !ball.inNet && ball.scoredCooldown <= 0 && !restart) {
      if (Math.abs(ball.pos.x) > pitch.halfWidth + ball.radius) {
        const team: TeamId = ball.lastTouchTeam === 'home' ? 'away' : 'home';
        const sx = Math.sign(ball.pos.x) * (pitch.halfWidth - 0.5);
        const sz = Math.max(-pitch.halfLength + 1.5, Math.min(pitch.halfLength - 1.5, ball.pos.z));
        restart = { type: 'throw_in', team, spot: { x: sx, y: 0, z: sz }, label: `LATERAL · ${team === 'home' ? 'P90' : 'VIS'}` };
      } else if (Math.abs(ball.pos.z) > pitch.halfLength + ball.radius) {
        const endSide = ball.pos.z < 0 ? 'north' : 'south';
        const insideMouth = Math.abs(ball.pos.x) < pitch.goalHalfWidth && ball.pos.y < pitch.goalHeight;
        if (!insideMouth) {
          const defenderTeam: TeamId = endSide === 'north' ? 'away' : 'home';
          if (ball.lastTouchTeam === defenderTeam) {
            const attackTeam: TeamId = defenderTeam === 'home' ? 'away' : 'home';
            const cx = Math.sign(ball.pos.x || 1) * (pitch.halfWidth - 0.8);
            const cz = (endSide === 'north' ? -1 : 1) * (pitch.halfLength - 0.8);
            restart = { type: 'corner', team: attackTeam, spot: { x: cx, y: 0, z: cz }, label: `CORNER · ${attackTeam === 'home' ? 'P90' : 'VIS'}` };
          } else {
            const gz = (endSide === 'north' ? -1 : 1) * (pitch.halfLength - 4.4);
            restart = { type: 'goal_kick', team: defenderTeam, spot: { x: 0, y: 0, z: gz }, label: `SAQUE DE ARCO · ${defenderTeam === 'home' ? 'P90' : 'VIS'}` };
          }
        }
      }
    }

    // Perimeter LED boards
    const wallX = pitch.halfWidth + pitch.wallMargin;
    const wallZ = pitch.halfLength + pitch.wallMargin;
    if (ball.pos.x < -wallX + ball.radius) {
      ball.pos.x = -wallX + ball.radius;
      ball.vel.x = Math.abs(ball.vel.x) * 0.55;
      bounced = true;
    } else if (ball.pos.x > wallX - ball.radius) {
      ball.pos.x = wallX - ball.radius;
      ball.vel.x = -Math.abs(ball.vel.x) * 0.55;
      bounced = true;
    }
    if (ball.pos.z < -wallZ + ball.radius) {
      ball.pos.z = -wallZ + ball.radius;
      ball.vel.z = Math.abs(ball.vel.z) * 0.55;
      bounced = true;
    } else if (ball.pos.z > wallZ - ball.radius) {
      ball.pos.z = wallZ - ball.radius;
      ball.vel.z = -Math.abs(ball.vel.z) * 0.55;
      bounced = true;
    }
  }

  return { bounced, hitPost, goal, netImpact, restart };
}

/**
 * Simple physics-driven bot AI: obeys the EXACT same speed, acceleration, stamina,
 * and solid collision rules as human players.
 */
export function computeBotIntent(
  bot: PlayerState,
  ball: BallState,
  teammates: PlayerState[],
  config: GameConfig,
  dt: number,
  pitch: PitchDimensions = PITCH,
): void {
  if (bot.sentOff || bot.stumbleTimer > 0) return;

  const targetGoalZ = bot.team === 'home' ? -pitch.halfLength : pitch.halfLength;
  const distToBall = Math.hypot(ball.pos.x - bot.pos.x, ball.pos.z - bot.pos.z);

  let chaseX = ball.pos.x;
  let chaseZ = ball.pos.z;
  let shouldSprint = false;

  if (bot.role === 'keeper') {
    const defendGoalZ = bot.team === 'home' ? pitch.halfLength - 1.2 : -pitch.halfLength + 1.2;
    chaseX = Math.max(-pitch.goalHalfWidth + 0.5, Math.min(pitch.goalHalfWidth - 0.5, ball.pos.x * 0.65));
    chaseZ = defendGoalZ;
    shouldSprint = Math.abs(chaseX - bot.pos.x) > 1.2;
  } else {
    // Only the closest non-keeper teammate chases aggressively; others hold tactical spacing
    const isClosest = teammates.every((tm) => {
      if (tm.id === bot.id || tm.role === 'keeper' || tm.sentOff) return true;
      const d = Math.hypot(ball.pos.x - tm.pos.x, ball.pos.z - tm.pos.z);
      return distToBall <= d + 0.25;
    });
    if (isClosest && distToBall < 24) {
      chaseX = ball.pos.x;
      chaseZ = ball.pos.z;
      shouldSprint = distToBall > 4.5 && bot.stamina > 25;
    } else {
      chaseX = bot.homeAnchor.x + ball.pos.x * 0.25;
      chaseZ = bot.homeAnchor.z + ball.pos.z * 0.35;
    }
  }

  const dx = chaseX - bot.pos.x;
  const dz = chaseZ - bot.pos.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.35) {
    bot.yaw = Math.atan2(-dx, -dz);
  }

  stepPlayerPhysics(
    bot,
    {
      forward: d > 0.4 ? 1 : 0,
      right: 0,
      sprint: shouldSprint,
      jumpJustPressed: false,
      jumpHeld: false,
      slideJustPressed: false,
    },
    dt,
    pitch,
  );

  // If within reach, kick manually toward enemy goal or clear out
  if (distToBall < 1.35 && bot.kickAnimTimer <= 0) {
    const gdx = -bot.pos.x;
    const gdz = targetGoalZ - bot.pos.z;
    bot.yaw = Math.atan2(-gdx, -gdz);
    const goalDist = Math.hypot(gdx, gdz);
    const isShot = bot.role === 'striker' && goalDist < 26;
    applyManualKickToBall(bot, ball, isShot ? 0.62 : 0.42, isShot ? 'shot' : 'control', 0, 'forward', config);
  }
}
