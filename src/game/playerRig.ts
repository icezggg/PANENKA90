import * as THREE from 'three';
import {
  DEFAULT_CUSTOMIZATION,
  KIT_PALETTES,
  type HairStyleId,
  type KitPaletteId,
  type PlayerCustomization,
  type PlayerState,
} from './types';

function createJerseyTexture(paletteId: KitPaletteId, maxAniso: number): THREE.CanvasTexture {
  const pal = KIT_PALETTES[paletteId];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, pal.primary);
  g.addColorStop(1, pal.secondary);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven athletic mesh texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 512; y += 6) {
    for (let x = (y % 12 === 0 ? 0 : 3); x < 512; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Tailored tonal vertical jacquard stripes
  for (let x = 0; x < 512; x += 48) {
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, 0, 18, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x + 20, 0, 6, 512);
  }

  // Diagonal dynamic panel accent
  ctx.strokeStyle = pal.accent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-20, 210);
  ctx.lineTo(532, 110);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Tailored seam folds
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.lineTo(135, 512);
  ctx.moveTo(392, 0);
  ctx.lineTo(377, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBackNumberTexture(num: number, color: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = color;
  ctx.font = '700 138px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(1, Math.min(99, Math.round(num)))), 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFabricBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const shade = 112 + ((x * 7 + y * 13) % 30);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeLatheSegment(profile: [number, number][], segs = 14): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  return geo;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  applyCustomization: (custom: PlayerCustomization) => void;
  update: (state: PlayerState, time: number, hideForFirstPerson: boolean) => void;
  dispose: () => void;
}

export function createPlayerRig(
  maxAniso: number,
  castShadow: boolean,
  initialCustom: PlayerCustomization = DEFAULT_CUSTOMIZATION,
): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const fabricBump = createFabricBumpTexture();
  let kitTex = createJerseyTexture(initialCustom.kitPalette, maxAniso);
  const initPal = KIT_PALETTES[initialCustom.kitPalette];
  const initNumColor = initialCustom.kitPalette === 'ivory_emerald' ? '#0c3b29' : '#f8faf8';
  let numTex = createBackNumberTexture(initialCustom.jerseyNumber, initNumColor, maxAniso);

  const mats = {
    skin: new THREE.MeshStandardMaterial({ color: initialCustom.skinColor, roughness: 0.62, metalness: 0.0 }),
    hair: new THREE.MeshStandardMaterial({ color: initialCustom.hairColor, roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide }),
    eye: new THREE.MeshStandardMaterial({ color: '#14171a', roughness: 0.25, metalness: 0.1 }),
    jersey: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kitTex,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.82,
      metalness: 0.03,
    }),
    accent: new THREE.MeshStandardMaterial({ color: initPal.accent, roughness: 0.42, metalness: 0.12 }),
    numDecal: new THREE.MeshStandardMaterial({
      map: numTex,
      transparent: true,
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    shorts: new THREE.MeshStandardMaterial({
      color: initPal.shorts,
      bumpMap: fabricBump,
      bumpScale: 0.006,
      roughness: 0.8,
      metalness: 0.02,
    }),
    socks: new THREE.MeshStandardMaterial({
      color: initPal.primary,
      bumpMap: fabricBump,
      bumpScale: 0.008,
      roughness: 0.85,
      metalness: 0.0,
    }),
    bootUpper: new THREE.MeshStandardMaterial({ color: initialCustom.bootColor, roughness: 0.28, metalness: 0.15 }),
    bootSole: new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.38 }),
    crest: new THREE.MeshStandardMaterial({ color: initPal.accent, roughness: 0.32, metalness: 0.25 }),
  };

  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const mark = (m: THREE.Mesh) => {
    m.castShadow = castShadow;
    m.receiveShadow = true;
    return m;
  };

  // Sculpted anatomical hierarchy
  const hips = new THREE.Group();
  hips.position.set(0, 0.94, 0);
  bodyGroup.add(hips);

  const spine = new THREE.Group();
  spine.position.set(0, 0.1, 0);
  hips.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, 0.21, 0);
  chest.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.085, 0);
  neck.add(head);

  // Anatomical neck & sculpted head/jaw/nose/ears (facing -Z!)
  const neckGeo = track(makeLatheSegment([[0.062, 0], [0.056, 0.05], [0.052, 0.1]], 12));
  const neckMesh = mark(new THREE.Mesh(neckGeo, mats.skin));
  neck.add(neckMesh);

  const headGeo = track(
    makeLatheSegment(
      [
        [0.015, 0.0],
        [0.055, 0.018],
        [0.084, 0.055],
        [0.098, 0.115],
        [0.096, 0.165],
        [0.072, 0.205],
        [0.018, 0.222],
      ],
      18,
    ),
  );
  const headMesh = mark(new THREE.Mesh(headGeo, mats.skin));
  headMesh.scale.set(0.95, 1.0, 1.08);
  head.add(headMesh);

  // Subtle nose bridge, ears, brows, eyes (facing -Z)
  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.014, 0.044, 6)), mats.skin);
  nose.rotation.x = -Math.PI * 0.48;
  nose.position.set(0, 0.105, -0.108);
  head.add(nose);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 8, 8)), mats.skin);
    ear.scale.set(0.42, 1.15, 0.78);
    ear.position.set(side * 0.091, 0.114, 0.002);
    head.add(ear);

    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.0085, 8, 6)), mats.eye);
    eye.position.set(side * 0.031, 0.128, -0.095);
    head.add(eye);

    const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.006, 0.008)), mats.hair);
    brow.position.set(side * 0.031, 0.145, -0.098);
    brow.rotation.z = side * -0.07;
    head.add(brow);
  });

  // Multi-layered hair styles properly enveloping the head lathe with ZERO clipping/bald spots
  const hairGroups: Record<HairStyleId, THREE.Group> = {
    short: new THREE.Group(),
    fade: new THREE.Group(),
    slick: new THREE.Group(),
    buzz: new THREE.Group(),
  };

  const addScalp = (grp: THREE.Group, scaleY: number, coverPhi = 0.56) => {
    // Full upper crown shell slightly larger than headMesh (0.098 * 0.95, 1.0, 1.08)
    const cap = mark(
      new THREE.Mesh(track(new THREE.SphereGeometry(0.105, 20, 14, 0, Math.PI * 2, 0, Math.PI * coverPhi)), mats.hair),
    );
    cap.scale.set(0.98, scaleY, 1.11);
    cap.position.set(0, 0.144, 0.014);
    cap.rotation.x = 0.2;
    grp.add(cap);

    // Back taper fill covering nape cleanly from behind in 3P view
    const nape = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.094, 16, 12)), mats.hair));
    nape.scale.set(0.96, 0.72, 0.72);
    nape.position.set(0, 0.124, 0.045);
    grp.add(nape);
  };

  // Fade: full tapered dark sides + clean sculpted textured top crop
  addScalp(hairGroups.fade, 0.97, 0.53);
  const fadeTop = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.092, 16, 12)), mats.hair));
  fadeTop.scale.set(0.94, 0.42, 1.08);
  fadeTop.position.set(0, 0.214, -0.004);
  fadeTop.rotation.x = -0.1;
  hairGroups.fade.add(fadeTop);
  for (let i = -2; i <= 2; i++) {
    const cropWave = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 8)), mats.hair));
    cropWave.scale.set(1.0, 0.6, 1.35);
    cropWave.position.set(i * 0.025, 0.226 - Math.abs(i) * 0.008, -0.038);
    cropWave.rotation.x = -0.22;
    hairGroups.fade.add(cropWave);
  }

  // Short: fuller classic footballer volume sweep
  addScalp(hairGroups.short, 1.04, 0.58);
  const fringe = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.088, 16, 10)), mats.hair));
  fringe.scale.set(1.04, 0.46, 0.96);
  fringe.position.set(0, 0.215, -0.024);
  fringe.rotation.x = -0.2;
  hairGroups.short.add(fringe);

  // Slick: swept-back tapered strands over solid crown
  addScalp(hairGroups.slick, 0.98, 0.56);
  for (let i = -2; i <= 2; i++) {
    const ridge = mark(new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.023, 0.16, 8)), mats.hair));
    ridge.rotation.x = Math.PI * 0.45;
    ridge.position.set(i * 0.026, 0.22 - Math.abs(i) * 0.01, 0.006);
    hairGroups.slick.add(ridge);
  }

  // Buzz: tight clean athletic crop
  addScalp(hairGroups.buzz, 0.93, 0.52);

  (Object.keys(hairGroups) as HairStyleId[]).forEach((k) => {
    hairGroups[k].visible = k === initialCustom.hairStyle;
    head.add(hairGroups[k]);
  });

  // Sculpted athletic V-taper torso using LatheGeometry
  const lowerTorsoGeo = track(
    makeLatheSegment(
      [
        [0.145, 0.0],
        [0.136, 0.1],
        [0.144, 0.2],
        [0.155, 0.25],
      ],
      16,
    ),
  );
  const torsoLower = mark(new THREE.Mesh(lowerTorsoGeo, mats.jersey));
  torsoLower.scale.set(1.06, 1.0, 0.72);
  spine.add(torsoLower);

  const upperTorsoGeo = track(
    makeLatheSegment(
      [
        [0.152, 0.0],
        [0.175, 0.1],
        [0.188, 0.17],
        [0.165, 0.215],
        [0.08, 0.228],
      ],
      16,
    ),
  );
  const torsoUpper = mark(new THREE.Mesh(upperTorsoGeo, mats.jersey));
  torsoUpper.scale.set(1.12, 1.0, 0.73);
  chest.add(torsoUpper);

  // V-neck collar trim & front club crest (facing -Z)
  const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.068, 0.012, 8, 18)), mats.accent);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.218, -0.01);
  chest.add(collar);

  const crest = new THREE.Mesh(track(new THREE.CircleGeometry(0.026, 6)), mats.crest);
  crest.rotation.y = Math.PI;
  crest.position.set(-0.075, 0.13, -0.136);
  chest.add(crest);

  // Back jersey number facing +Z (crystal clear in 3P camera!)
  const numPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.22, 0.22)), mats.numDecal);
  numPlane.position.set(0, 0.1, 0.139);
  chest.add(numPlane);

  // Shorts pelvis
  const pelvisGeo = track(
    makeLatheSegment(
      [
        [0.152, -0.08],
        [0.154, 0.02],
        [0.146, 0.1],
      ],
      16,
    ),
  );
  const pelvis = mark(new THREE.Mesh(pelvisGeo, mats.shorts));
  pelvis.scale.set(1.08, 1.0, 0.76);
  hips.add(pelvis);

  const belt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.148, 0.148, 0.02, 16)), mats.accent);
  belt.scale.set(1.08, 1.0, 0.76);
  belt.position.y = 0.092;
  hips.add(belt);

  // Sculpted arms (deltoid cap, jersey sleeve, athletic bicep & forearm, shaped hand)
  const sleeveGeo = track(makeLatheSegment([[0.05, -0.16], [0.058, -0.06], [0.064, 0.01], [0.04, 0.05]], 12));
  const bicepGeo = track(makeLatheSegment([[0.036, -0.14], [0.045, -0.05], [0.042, 0.04]], 10));
  const foreGeo = track(makeLatheSegment([[0.026, -0.25], [0.035, -0.08], [0.037, 0.0]], 10));

  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 0.168, 0);
    chest.add(shoulder);

    const deltoid = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.064, 12, 10)), mats.jersey));
    deltoid.scale.set(1.0, 0.92, 1.0);
    deltoid.position.set(side * -0.012, 0.005, 0);
    shoulder.add(deltoid);

    const sleeve = mark(new THREE.Mesh(sleeveGeo, mats.jersey));
    shoulder.add(sleeve);

    const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12)), mats.accent);
    band.position.y = -0.155;
    shoulder.add(band);

    const upper = mark(new THREE.Mesh(bicepGeo, mats.skin));
    upper.position.y = -0.14;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const fore = mark(new THREE.Mesh(foreGeo, mats.skin));
    elbow.add(fore);

    const palm = mark(new THREE.Mesh(track(new THREE.BoxGeometry(0.042, 0.062, 0.024)), mats.skin));
    palm.position.set(0, -0.275, -0.004);
    const thumb = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.03, 0.014)), mats.skin);
    thumb.position.set(side * -0.022, -0.265, -0.014);
    elbow.add(palm, thumb);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Sculpted athletic legs (quadricep taper, defined calf muscle, ankle, detailed boot + studs!)
  const shortLegGeo = track(makeLatheSegment([[0.082, -0.22], [0.084, -0.1], [0.08, 0.01]], 12));
  const thighGeo = track(makeLatheSegment([[0.052, -0.22], [0.067, -0.11], [0.072, 0.0]], 12));
  const calfGeo = track(makeLatheSegment([[0.035, -0.39], [0.046, -0.26], [0.059, -0.14], [0.051, 0.0]], 12));

  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.04, 0);
    hips.add(hip);

    const shortLeg = mark(new THREE.Mesh(shortLegGeo, mats.shorts));
    hip.add(shortLeg);

    const thigh = mark(new THREE.Mesh(thighGeo, mats.skin));
    thigh.position.y = -0.21;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);

    const kneeJoint = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.049, 10, 8)), mats.skin));
    knee.add(kneeJoint);

    const sock = mark(new THREE.Mesh(calfGeo, mats.socks));
    knee.add(sock);

    const sockTrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.054, 0.054, 0.03, 12)), mats.accent);
    sockTrim.position.y = -0.045;
    knee.add(sockTrim);

    const ankle = new THREE.Group();
    ankle.position.y = -0.39;
    knee.add(ankle);

    // Sculpted football boot (heel cup, sleek upper, rounded toe box, soleplate)
    const bootUpper = mark(new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.062, 0.19)), mats.bootUpper));
    bootUpper.position.set(0, -0.025, -0.045);
    const bootToe = mark(new THREE.Mesh(track(new THREE.SphereGeometry(0.043, 12, 8)), mats.bootUpper));
    bootToe.scale.set(1.0, 0.65, 1.25);
    bootToe.position.set(0, -0.034, -0.14);
    const bootStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.092, 0.016, 0.11)), mats.accent);
    bootStripe.position.set(0, -0.028, -0.05);
    const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.092, 0.016, 0.235)), mats.bootSole);
    sole.position.set(0, -0.064, -0.052);
    ankle.add(bootUpper, bootToe, bootStripe, sole);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  let visualHeightScale = initialCustom.visualHeightCm / 180;
  let visualBuildScale = initialCustom.visualBuild;

  const applyCustomization = (custom: PlayerCustomization) => {
    const pal = KIT_PALETTES[custom.kitPalette];
    // custom.visualHeightCm is in centimeters (168..195), NOT meters!
    visualHeightScale = Math.max(168, Math.min(195, custom.visualHeightCm)) / 180;
    visualBuildScale = Math.max(0.88, Math.min(1.14, custom.visualBuild));

    mats.skin.color.set(custom.skinColor);
    mats.hair.color.set(custom.hairColor);
    mats.bootUpper.color.set(custom.bootColor);
    mats.shorts.color.set(pal.shorts);
    mats.socks.color.set(pal.primary);
    mats.accent.color.set(pal.accent);
    mats.crest.color.set(pal.accent);

    const newKit = createJerseyTexture(custom.kitPalette, maxAniso);
    mats.jersey.map = newKit;
    mats.jersey.needsUpdate = true;
    kitTex.dispose();
    kitTex = newKit;

    const numColor = custom.kitPalette === 'ivory_emerald' ? '#0c3b29' : '#f8faf8';
    const newNum = createBackNumberTexture(custom.jerseyNumber, numColor, maxAniso);
    mats.numDecal.map = newNum;
    mats.numDecal.needsUpdate = true;
    numTex.dispose();
    numTex = newNum;

    (Object.keys(hairGroups) as HairStyleId[]).forEach((k) => {
      hairGroups[k].visible = k === custom.hairStyle;
    });
  };

  const update = (state: PlayerState, time: number, hideForFirstPerson: boolean) => {
    root.position.set(state.pos.x, state.pos.y, state.pos.z);
    root.rotation.y = state.yaw;
    bodyGroup.visible = !hideForFirstPerson;
    if (hideForFirstPerson || state.sentOff) {
      bodyGroup.visible = false;
      return;
    }

    const squash = state.landingSquash * 0.14;
    const stretch = state.takeoffStretch * 0.11;
    const sy = visualHeightScale * (1 - squash + stretch);
    const sxz = visualBuildScale * (1 + squash * 0.55 - stretch * 0.35);
    bodyGroup.scale.set(sxz, sy, sxz);

    // Neutral athletic posture
    hips.position.set(0, 0.94, 0);
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    leftArm.shoulder.rotation.set(0, 0, -0.14);
    rightArm.shoulder.rotation.set(0, 0, 0.14);
    leftArm.elbow.rotation.set(0.22, 0, 0);
    rightArm.elbow.rotation.set(0.22, 0, 0);
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);

    const speed = Math.hypot(state.vel.x, state.vel.z);

    if (state.stumbleTimer > 0) {
      // Stumble / loss-of-balance foul reaction
      const w = Math.sin(time * 22);
      hips.position.y = 0.78;
      spine.rotation.set(0.32, w * 0.18, w * 0.15);
      leftArm.shoulder.rotation.set(0.4, 0, -0.95);
      rightArm.shoulder.rotation.set(-0.35, 0, 0.95);
      leftLeg.hip.rotation.x = -0.35;
      rightLeg.hip.rotation.x = 0.28;
      rightLeg.knee.rotation.x = -0.55;
    } else if (state.isSliding) {
      // Low aggressive slide tackle facing forward (-Z)
      hips.position.set(0, 0.27, 0.12);
      spine.rotation.x = 0.92;
      leftLeg.hip.rotation.x = 1.18;
      leftLeg.knee.rotation.x = -0.15;
      rightLeg.hip.rotation.x = 0.2;
      rightLeg.knee.rotation.x = -1.22;
      leftArm.shoulder.rotation.set(0.25, 0, -0.78);
      rightArm.shoulder.rotation.set(-0.4, 0, 0.85);
    } else if (!state.grounded) {
      hips.position.y = 0.96;
      spine.rotation.x = -0.08;
      leftLeg.hip.rotation.x = 0.45;
      leftLeg.knee.rotation.x = -0.72;
      rightLeg.hip.rotation.x = -0.2;
      rightLeg.knee.rotation.x = -0.52;
      leftArm.shoulder.rotation.set(0.35, 0, -0.58);
      rightArm.shoulder.rotation.set(-0.35, 0, 0.58);
    } else if (speed > 0.35) {
      const s = Math.sin(state.gaitPhase);
      const c = Math.cos(state.gaitPhase);
      const amp = Math.min(1, speed / 9.2);
      const sprintLean = state.isSprinting ? -0.2 : -0.08 * amp;
      hips.position.y = 0.93 + Math.abs(c) * 0.048 * amp;
      spine.rotation.x = sprintLean;
      chest.rotation.y = s * 0.18 * amp;
      leftLeg.hip.rotation.x = s * 0.74 * amp;
      rightLeg.hip.rotation.x = -s * 0.74 * amp;
      leftLeg.knee.rotation.x = -Math.max(0, -c) * 0.96 * amp;
      rightLeg.knee.rotation.x = -Math.max(0, c) * 0.96 * amp;
      leftArm.shoulder.rotation.set(-s * 0.65 * amp, 0, -0.15);
      rightArm.shoulder.rotation.set(s * 0.65 * amp, 0, 0.15);
      leftArm.elbow.rotation.x = 0.92 * amp;
      rightArm.elbow.rotation.x = 0.92 * amp;
    } else {
      const breathe = Math.sin(time * 2.0);
      chest.rotation.x = -0.025 - breathe * 0.016;
      hips.position.y = 0.935 + breathe * 0.005;
      leftArm.shoulder.rotation.set(0.06, 0, -0.22);
      rightArm.shoulder.rotation.set(-0.04, 0, 0.22);
      leftArm.elbow.rotation.set(0.38, 0, 0);
      rightArm.elbow.rotation.set(0.34, 0, 0);
      leftLeg.hip.rotation.set(-0.05, 0, -0.04);
      rightLeg.hip.rotation.set(0.04, 0, 0.04);
      leftLeg.knee.rotation.set(-0.06, 0, 0);
      rightLeg.knee.rotation.set(-0.04, 0, 0);
    }

    // Distinct animations synchronized to each of the 3 mouse actions!
    if (state.kickAnimTimer > 0 && state.stumbleTimer <= 0) {
      const p = 1 - state.kickAnimTimer / Math.max(0.1, state.kickAnimDuration);
      const swing = Math.sin(p * Math.PI);

      switch (state.kickAnimAction) {
        case 'shot_power': {
          // Windup -> forceful follow-through & torso twist
          const windup = p < 0.3 ? -Math.sin((p / 0.3) * Math.PI * 0.5) * 0.85 : Math.sin(((p - 0.3) / 0.7) * Math.PI) * 1.45;
          rightLeg.hip.rotation.x = windup;
          rightLeg.knee.rotation.x = p < 0.35 ? -0.95 : -0.18;
          spine.rotation.x = p < 0.3 ? 0.18 : -0.26 * swing;
          chest.rotation.y = -0.35 * swing;
          leftArm.shoulder.rotation.set(0.35 * swing, 0, -0.78 * swing);
          rightArm.shoulder.rotation.set(-0.4 * swing, 0, 0.55 * swing);
          break;
        }
        case 'tap': {
          rightLeg.hip.rotation.x = swing * 0.72;
          rightLeg.knee.rotation.x = -0.35 * (1 - swing);
          spine.rotation.x = -0.08 * swing;
          break;
        }
        case 'control_back': {
          // Heel back-touch!
          rightLeg.hip.rotation.x = -swing * 0.68;
          rightLeg.knee.rotation.x = -swing * 0.65;
          spine.rotation.x = -0.18 * swing;
          break;
        }
        case 'control_left': {
          rightLeg.hip.rotation.set(0.28 * swing, 0, -0.45 * swing);
          rightLeg.knee.rotation.x = -0.35 * swing;
          chest.rotation.y = 0.22 * swing;
          break;
        }
        case 'control_right': {
          rightLeg.hip.rotation.set(0.28 * swing, 0, 0.45 * swing);
          rightLeg.knee.rotation.x = -0.35 * swing;
          chest.rotation.y = -0.22 * swing;
          break;
        }
        case 'control_forward': {
          rightLeg.hip.rotation.x = swing * 0.62;
          rightLeg.knee.rotation.x = -0.28 * swing;
          rightLeg.hip.rotation.z = 0.2 * swing;
          break;
        }
        case 'lift': {
          // Scoop under ball — toe flick upward + lean back slightly
          rightLeg.hip.rotation.x = swing * 1.05;
          rightLeg.knee.rotation.x = -0.48 * swing;
          spine.rotation.x = 0.14 * swing;
          leftArm.shoulder.rotation.z = -0.52 * swing;
          break;
        }
        default:
          break;
      }
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    kitTex.dispose();
    numTex.dispose();
    fabricBump.dispose();
  };

  return { root, bodyGroup, applyCustomization, update, dispose };
}
