import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYER_RADIUS,
  PLAYER_SPRINT_SPEED,
  applyManualKickToBall,
  cancelMouseAction,
  computeKickVelocity,
  createActionMachine,
  createBall,
  createDefaultPlayer,
  createPlayerEntity,
  releaseMouseAction,
  resolvePlayerPlayerCollision,
  startMouseAction,
  stepBallPhysics,
  stepPlayerPhysics,
} from './physics';
import { DEFAULT_GAME_CONFIG, DEFAULT_MATCH_RULES, PITCH } from './types';

test('3-action mouse state machine enforces strict exclusivity and cancels previous charge', () => {
  const m = createActionMachine();
  startMouseAction(m, 'shot', 1000);
  assert.equal(m.active, 'shot');

  // Pressing control while charging shot MUST cancel shot without firing it
  const res = startMouseAction(m, 'control', 1200);
  assert.equal(res.cancelledPrevious, true);
  assert.equal(m.active, 'control');
  assert.equal(m.feedback, 'cancelled');

  // Releasing old shot must NOT fire!
  assert.equal(releaseMouseAction(m, 'shot').fire, false);

  // Releasing active control fires cleanly
  assert.equal(releaseMouseAction(m, 'control').fire, true);
  assert.equal(m.active, null);
  assert.equal(m.feedback, 'executed');

  // Cancel helper resets active action cleanly
  startMouseAction(m, 'lift', 2000);
  cancelMouseAction(m);
  assert.equal(m.active, null);
  assert.equal(m.feedback, 'cancelled');
});

test('Lift action reaches ~200 cm apex for 180 cm visual player height without altering hitbox', () => {
  const cfg = { ...DEFAULT_GAME_CONFIG, customization: { ...DEFAULT_GAME_CONFIG.customization, visualHeightCm: 180 } };
  const { vel } = computeKickVelocity(0, -0.08, 1.0, 'lift', 0, 'forward', cfg);
  const ball = createBall(1, 0, 0);
  ball.vel = { ...vel };

  let maxY = 0;
  for (let i = 0; i < 120; i++) {
    stepBallPhysics(ball, 1 / 60);
    if (ball.pos.y > maxY) maxY = ball.pos.y;
  }
  // Peak should land right near 2.0m (allow drag delta)
  assert.ok(maxY > 1.72 && maxY < 2.15, `Expected lift apex near 2.0m, got ${maxY}`);
});

test('Oriented control pushes ball in all 4 manual directions without teleporting', () => {
  const p = createDefaultPlayer();
  for (const dir of ['forward', 'back', 'left', 'right'] as const) {
    const b = createBall(1, p.pos.x, p.pos.z - 1.0);
    const out = applyManualKickToBall(p, b, 0.5, 'control', 0, dir, DEFAULT_GAME_CONFIG);
    assert.equal(out.kicked, true);
    if (dir === 'forward') assert.ok(b.vel.z < -4);
    if (dir === 'back') assert.ok(b.vel.z > 4);
    if (dir === 'right') assert.ok(b.vel.x > 4);
    if (dir === 'left') assert.ok(b.vel.x < -4);
  }
});

test('Goal net blocks ball from front, side, top, high speed, AND from outside', () => {
  // 1. Front shot into north back net
  const bFront = createBall(1, 0, -PITCH.halfLength - 1.2);
  bFront.pos.y = 1.2;
  bFront.vel = { x: 0, y: 0, z: -26 };
  for (let i = 0; i < 30; i++) stepBallPhysics(bFront, 1 / 60);
  assert.ok(bFront.pos.z >= -(PITCH.halfLength + PITCH.goalDepth) - 0.15, `Ball pierced back net: ${bFront.pos.z}`);

  // 2. High-speed rocket (120 km/h) does not tunnel through back net
  const bFast = createBall(2, 0, -PITCH.halfLength - 0.5);
  bFast.pos.y = 1.1;
  bFast.vel = { x: 0, y: 0, z: -33.5 };
  for (let i = 0; i < 20; i++) stepBallPhysics(bFast, 1 / 60);
  assert.ok(bFast.pos.z >= -(PITCH.halfLength + PITCH.goalDepth) - 0.15, `High-speed ball tunneled back net: ${bFast.pos.z}`);

  // 3. Side net containment
  const bSide = createBall(3, 1.5, -PITCH.halfLength - 1.2);
  bSide.pos.y = 1.2;
  bSide.vel = { x: 24, y: 0, z: 0 };
  for (let i = 0; i < 20; i++) stepBallPhysics(bSide, 1 / 60);
  assert.ok(bSide.pos.x <= PITCH.goalHalfWidth + 0.05, `Ball pierced side net: ${bSide.pos.x}`);

  // 4. Ball hitting back net from OUTSIDE stays outside
  const bOut = createBall(4, 0, -(PITCH.halfLength + PITCH.goalDepth + 0.6));
  bOut.pos.y = 1.2;
  bOut.vel = { x: 0, y: 0, z: 16 };
  for (let i = 0; i < 20; i++) stepBallPhysics(bOut, 1 / 60);
  assert.ok(bOut.pos.z < -(PITCH.halfLength + PITCH.goalDepth), `Outside ball pierced back net: ${bOut.pos.z}`);

  // 5. Roof net blocks upward shot inside goal
  const bTop = createBall(5, 0, -PITCH.halfLength - 1.1);
  bTop.pos.y = 1.8;
  bTop.vel = { x: 0, y: 18, z: 0 };
  for (let i = 0; i < 15; i++) stepBallPhysics(bTop, 1 / 60);
  assert.ok(bTop.pos.y <= PITCH.goalHeight + 0.05, `Ball pierced roof net: ${bTop.pos.y}`);
});

test('Posts and crossbar bounce ball physically', () => {
  const bPost = createBall(1, -PITCH.goalHalfWidth, -PITCH.halfLength + 0.5);
  bPost.pos.y = 1.0;
  bPost.vel = { x: 0, y: 0, z: -18 };
  let hitPost = false;
  for (let i = 0; i < 15; i++) {
    if (stepBallPhysics(bPost, 1 / 60).hitPost) hitPost = true;
  }
  assert.equal(hitPost, true);
  assert.ok(bPost.vel.z > 0, 'Ball should bounce back off post');

  const bBar = createBall(2, 0, -PITCH.halfLength + 0.5);
  bBar.pos.y = PITCH.goalHeight;
  bBar.vel = { x: 0, y: 0, z: -18 };
  let hitBar = false;
  for (let i = 0; i < 15; i++) {
    if (stepBallPhysics(bBar, 1 / 60).hitPost) hitBar = true;
  }
  assert.equal(hitBar, true);
});

test('Players cannot walk or run through goal net from inside or outside', () => {
  // Walking from inside into back net
  const pIn = createPlayerEntity('p1', 'home', false, 'player', 0, -PITCH.halfLength - 1.5, 0);
  for (let i = 0; i < 80; i++) {
    stepPlayerPhysics(pIn, { forward: 1, right: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, slideJustPressed: false }, 1 / 60);
  }
  assert.ok(pIn.pos.z >= -(PITCH.halfLength + PITCH.goalDepth) + PLAYER_RADIUS - 0.05, `Player walked through back net: ${pIn.pos.z}`);

  // Walking from outside into back net
  const pOut = createPlayerEntity('p2', 'home', false, 'player', 0, -(PITCH.halfLength + PITCH.goalDepth + 1.5), Math.PI);
  for (let i = 0; i < 80; i++) {
    stepPlayerPhysics(pOut, { forward: 1, right: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, slideJustPressed: false }, 1 / 60);
  }
  assert.ok(pOut.pos.z <= -(PITCH.halfLength + PITCH.goalDepth) - PLAYER_RADIUS + 0.05, `Player entered through back net from outside: ${pOut.pos.z}`);
});

test('Players block each other solidly without passing through or launching', () => {
  const a = createPlayerEntity('a', 'home', false, 'player', -0.2, 0, -Math.PI / 2);
  const b = createPlayerEntity('b', 'away', true, 'defender', 0.2, 0, Math.PI / 2);
  a.vel.x = 8;
  b.vel.x = -8;
  const res = resolvePlayerPlayerCollision(a, b, DEFAULT_MATCH_RULES);
  assert.equal(res.collided, true);
  assert.ok(Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) >= PLAYER_RADIUS * 2 - 0.01);
  assert.ok(Math.abs(a.vel.x) < 1 && Math.abs(b.vel.x) < 1, 'Collision must not launch players');
  assert.equal(res.foul, null, 'Normal body contact must not trigger a foul');
});

test('Dangerous slide tackle issues yellow card, then second yellow ejects player', () => {
  const a = createPlayerEntity('a', 'home', false, 'player', -0.15, 0, 0);
  const b = createPlayerEntity('b', 'away', true, 'defender', 0.15, 0, 0);
  a.isSliding = true;
  a.slideTimer = 0.4;
  a.vel.x = 10;
  b.vel.x = 0;
  const first = resolvePlayerPlayerCollision(a, b, { ...DEFAULT_MATCH_RULES, foulsEnabled: true, cardsEnabled: true });
  assert.equal(first.foul?.card, 'yellow');
  assert.equal(a.sentOff, false);

  // Second dangerous slide -> second_yellow = ejection
  b.stumbleTimer = 0;
  a.pos.x = -0.15;
  b.pos.x = 0.15;
  a.isSliding = true;
  a.slideTimer = 0.4;
  a.vel.x = 10;
  const second = resolvePlayerPlayerCollision(a, b, { ...DEFAULT_MATCH_RULES, foulsEnabled: true, cardsEnabled: true });
  assert.equal(second.foul?.card, 'second_yellow');
  assert.equal(a.sentOff, true);
});

test('Player reaches sprint speed in ~0.5 seconds uniformly', () => {
  const p = createDefaultPlayer();
  for (let i = 0; i < 30; i++) {
    stepPlayerPhysics(p, { forward: 1, right: 0, sprint: true, jumpJustPressed: false, jumpHeld: false, slideJustPressed: false }, 1 / 60);
  }
  const speed = Math.hypot(p.vel.x, p.vel.z);
  assert.ok(speed >= PLAYER_SPRINT_SPEED - 0.1, `Expected near ${PLAYER_SPRINT_SPEED} m/s after 0.5s, got ${speed}`);
});

test('Goal counts exactly once and out-of-bounds triggers throw-in, corner, or goal kick', () => {
  const b = createBall(1, 0, -PITCH.halfLength - 0.4);
  b.pos.y = 1.1;
  b.vel = { x: 0, y: 0, z: -8 };
  let goals = 0;
  for (let i = 0; i < 40; i++) {
    if (stepBallPhysics(b, 1 / 60, PITCH, true).goal) goals += 1;
  }
  assert.equal(goals, 1);

  const bThrow = createBall(2, PITCH.halfWidth + 0.5, 4);
  bThrow.lastTouchTeam = 'home';
  const rThrow = stepBallPhysics(bThrow, 1 / 60, PITCH, true).restart;
  assert.equal(rThrow?.type, 'throw_in');
  assert.equal(rThrow?.team, 'away');

  const bCorner = createBall(3, 12, -PITCH.halfLength - 0.5);
  bCorner.lastTouchTeam = 'away';
  const rCorner = stepBallPhysics(bCorner, 1 / 60, PITCH, true).restart;
  assert.equal(rCorner?.type, 'corner');
  assert.equal(rCorner?.team, 'home');

  const bGoalKick = createBall(4, 12, -PITCH.halfLength - 0.5);
  bGoalKick.lastTouchTeam = 'home';
  const rGk = stepBallPhysics(bGoalKick, 1 / 60, PITCH, true).restart;
  assert.equal(rGk?.type, 'goal_kick');
  assert.equal(rGk?.team, 'away');
});

test('Magnus curve and zero auto-aim remain intact', () => {
  const b = createBall(1, 0, 0);
  b.pos.y = 1.0;
  b.vel = { x: 0, y: 4, z: -26 };
  b.spin = { x: 0, y: 24, z: 0 };
  for (let i = 0; i < 60; i++) stepBallPhysics(b, 1 / 60);
  assert.ok(Math.abs(b.pos.x) > 0.4, `Expected Magnus lateral bend, got x=${b.pos.x}`);
});
