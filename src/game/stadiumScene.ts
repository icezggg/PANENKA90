import * as THREE from 'three';
import { PITCH, type GraphicsConfig, type NetImpact } from './types';

function createPitchMaps(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1536;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d')!;

  const r = document.createElement('canvas');
  r.width = 512;
  r.height = 512;
  const rCtx = r.getContext('2d')!;

  const totalW = (PITCH.halfWidth + PITCH.wallMargin) * 2;
  const totalL = (PITCH.halfLength + PITCH.wallMargin) * 2;
  const toX = (mx: number) => ((mx + totalW / 2) / totalW) * w;
  const toY = (mz: number) => ((mz + totalL / 2) / totalL) * h;
  const scaleX = (m: number) => (m / totalW) * w;
  const scaleY = (m: number) => (m / totalL) * h;

  // Deep technical track surround
  ctx.fillStyle = '#092416';
  ctx.fillRect(0, 0, w, h);

  // Subtle artificial track apron line
  ctx.strokeStyle = 'rgba(200,255,46,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(
    toX(-PITCH.halfWidth - 2.6),
    toY(-PITCH.halfLength - 2.6),
    scaleX((PITCH.halfWidth + 2.6) * 2),
    scaleY((PITCH.halfLength + 2.6) * 2),
  );

  // Alternating mowed emerald grass bands with subtle mowing cross-grain
  const stripes = 14;
  const stripeLen = (PITCH.halfLength * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const z0 = -PITCH.halfLength + i * stripeLen;
    ctx.fillStyle = i % 2 === 0 ? '#124e2d' : '#0d3b21';
    ctx.fillRect(toX(-PITCH.halfWidth - 1.5), toY(z0), scaleX((PITCH.halfWidth + 1.5) * 2), scaleY(stripeLen));
  }

  // Organic grass tonal variation & fine blade speckles
  for (let i = 0; i < 42; i++) {
    const px = Math.random() * w;
    const py = Math.random() * h;
    const rad = 40 + Math.random() * 90;
    const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(90,165,95,0.06)' : 'rgba(5,25,14,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 10000; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 8500; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 3);
  }

  // Subtle worn turf around goal mouths & center spot
  for (const [wx, wz] of [[0, -PITCH.halfLength + 1.5], [0, PITCH.halfLength - 1.5], [0, 0]]) {
    const gx = toX(wx);
    const gy = toY(wz);
    const wg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 42);
    wg.addColorStop(0, 'rgba(84, 78, 52, 0.22)');
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(gx - 42, gy - 42, 84, 84);
  }

  // Crisp regulation white pitch markings (integrated directly into turf texture -> ZERO z-fighting!)
  ctx.strokeStyle = 'rgba(248, 250, 248, 0.94)';
  ctx.lineWidth = 4;

  ctx.strokeRect(
    toX(-PITCH.halfWidth),
    toY(-PITCH.halfLength),
    scaleX(PITCH.halfWidth * 2),
    scaleY(PITCH.halfLength * 2),
  );

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(toX(-PITCH.halfWidth), toY(0));
  ctx.lineTo(toX(PITCH.halfWidth), toY(0));
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.ellipse(toX(0), toY(0), scaleX(7.5), scaleY(7.5), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8faf8';
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), 6, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1]) {
    const goalZ = dir * PITCH.halfLength;
    const penW = 14.5;
    const penDepth = 12.2;
    const sixW = 6.8;
    const sixDepth = 4.4;

    ctx.strokeRect(
      toX(-penW),
      toY(dir === -1 ? goalZ : goalZ - penDepth),
      scaleX(penW * 2),
      scaleY(penDepth),
    );
    ctx.strokeRect(
      toX(-sixW),
      toY(dir === -1 ? goalZ : goalZ - sixDepth),
      scaleX(sixW * 2),
      scaleY(sixDepth),
    );

    const spotZ = dir * (PITCH.halfLength - 9.0);
    ctx.beginPath();
    ctx.arc(toX(0), toY(spotZ), 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    if (dir === -1) {
      ctx.ellipse(toX(0), toY(spotZ), scaleX(6.8), scaleY(6.8), 0, 0.45, Math.PI - 0.45);
    } else {
      ctx.ellipse(toX(0), toY(spotZ), scaleX(6.8), scaleY(6.8), 0, Math.PI + 0.45, Math.PI * 2 - 0.45);
    }
    ctx.stroke();

    // Corner arcs
    for (const sx of [-1, 1]) {
      const cx = toX(sx * PITCH.halfWidth);
      const cy = toY(goalZ);
      ctx.beginPath();
      const start = sx === -1 ? (dir === -1 ? 0 : Math.PI * 1.5) : dir === -1 ? Math.PI * 0.5 : Math.PI;
      ctx.arc(cx, cy, scaleX(1.0), start, start + Math.PI * 0.5);
      ctx.stroke();
    }
  }

  // Tileable grass bump & matte roughness maps (never plastic!)
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = '#dedede'; // ~0.87 roughness base
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 90 + Math.random() * 80;
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 4);
    const rv = 205 + Math.random() * 42;
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 2, 3);
  }

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 22);

  const roughness = new THREE.CanvasTexture(r);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(16, 22);

  return { albedo, bump, roughness };
}

function createNetTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(248, 250, 248, 0.85)';
  ctx.lineWidth = 4.5;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createLedBoardTexture(maxAniso: number, repeatX: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06120c';
  ctx.fillRect(0, 0, 2048, 128);
  ctx.fillStyle = '#c8ff2e';
  ctx.fillRect(0, 0, 2048, 7);
  ctx.fillRect(0, 121, 2048, 7);

  ctx.textBaseline = 'middle';
  ctx.font = '700 54px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';

  const segments = [
    { text: 'PANENKA 90', x: 340, color: '#c8ff2e' },
    { text: 'ELECTRIC PITCH', x: 1024, color: '#f8faf8' },
    { text: 'NIGHT MATCH', x: 1708, color: '#6ee7b7' },
  ];
  for (const seg of segments) {
    ctx.fillStyle = seg.color;
    ctx.fillText(seg.text, seg.x, 66);
  }
  ctx.fillStyle = 'rgba(200, 255, 46, 0.55)';
  ctx.fillRect(682, 42, 4, 44);
  ctx.fillRect(1366, 42, 4, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createJumbotronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07140e';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#c8ff2e';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 244);
  ctx.fillStyle = '#c8ff2e';
  ctx.font = '700 66px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANENKA 90', 256, 108);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '600 28px "DM Sans", sans-serif';
  ctx.fillText('ELECTRIC PITCH · NIGHT MATCH', 256, 166);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStandSeatsTexture(maxAniso: number, repeatX: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#091510');
  grad.addColorStop(1, '#12261d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  for (let row = 0; row < 10; row++) {
    const y = 8 + row * 12;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, y, 512, 2);
    for (let x = 6; x < 512; x += 10) {
      if ((x + 16) % 128 < 16) continue;
      const shade = (x * 7 + row * 13) % 6;
      ctx.fillStyle =
        shade === 0 ? 'rgba(200,255,46,0.16)' : shade === 1 ? 'rgba(110,231,183,0.15)' : 'rgba(24,48,38,0.8)';
      ctx.fillRect(x, y + 3, 6, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createFloodlightBankTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1512';
  ctx.fillRect(0, 0, 512, 256);
  const cols = 6;
  const rows = 3;
  const padX = 28;
  const padY = 26;
  const cellW = (512 - padX * 2) / cols;
  const cellH = (256 - padY * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = padX + col * cellW + cellW / 2;
      const cy = padY + r * cellH + cellH / 2;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, cellW * 0.48);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#f2fce8');
      g.addColorStop(1, 'rgba(190,235,205,0.15)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - cellW * 0.38, cy - cellH * 0.36, cellW * 0.76, cellH * 0.72);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloodlightHaloTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
  g.addColorStop(0, 'rgba(248, 255, 240, 0.92)');
  g.addColorStop(0.22, 'rgba(215, 245, 220, 0.42)');
  g.addColorStop(0.55, 'rgba(120, 210, 165, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNightSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#040a08');
  g.addColorStop(0.45, '#091b14');
  g.addColorStop(0.68, '#143326');
  g.addColorStop(0.84, '#0b2218');
  g.addColorStop(1, '#06110c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMatchBallTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8faf8';
  ctx.fillRect(0, 0, 512, 256);

  // Classic crisp pentagon panels + electric lime seam trim
  const pts = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [128, 128], [256, 128], [384, 128],
    [64, 192], [192, 192], [320, 192], [448, 192],
  ];
  for (const [cx, cy] of pts) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * 20;
      const y = cy + Math.sin(a) * 20;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#0c2318';
    ctx.fill();
    ctx.strokeStyle = '#c8ff2e';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Build a 3-crossed-blade grass tuft geometry (single draw call via InstancedMesh!). */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const halfW = 0.018;
  const height = 0.048;
  for (const a of angles) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Fine short blade matching mowed professional stadium turf
    positions.push(-ca * halfW, 0, -sa * halfW);
    uvs.push(0, 0);
    positions.push(ca * halfW, 0, sa * halfW);
    uvs.push(1, 0);
    positions.push(sa * 0.012, height, -ca * 0.012);
    uvs.push(0.5, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface StadiumRig {
  triggerNetImpact: (impact: NetImpact) => void;
  triggerCrowdCheer: () => void;
  applyGraphics: (graphics: GraphicsConfig) => void;
  getCounts: () => { grassInstances: number; crowdInstances: number; activeLights: number };
  update: (dt: number, time: number) => void;
  dispose: () => void;
}

export function buildNightMatchStadium(
  scene: THREE.Scene,
  maxAniso: number,
  isSoftwareGl: boolean,
  initialGraphics: GraphicsConfig,
): StadiumRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  scene.background = new THREE.Color('#06110c');
  scene.fog = new THREE.FogExp2('#091b14', 0.0075);

  const skyTex = track(createNightSkyTexture());
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(175, 24, 16)),
    track(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })),
  );
  scene.add(skyDome);

  // Extended night ground surround
  const surround = new THREE.Mesh(
    track(new THREE.PlaneGeometry(260, 260)),
    track(new THREE.MeshStandardMaterial({ color: '#081811', roughness: 0.96, metalness: 0.0 })),
  );
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = -0.025;
  scene.add(surround);

  // Playable pitch turf plane with albedo + bump + matte roughness
  const totalW = (PITCH.halfWidth + PITCH.wallMargin) * 2;
  const totalL = (PITCH.halfLength + PITCH.wallMargin) * 2;
  const maps = createPitchMaps(maxAniso);
  track(maps.albedo);
  track(maps.bump);
  track(maps.roughness);

  const pitchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: maps.albedo,
      bumpMap: maps.bump,
      bumpScale: 0.025,
      roughnessMap: maps.roughness,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const pitchMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(totalW, totalL)), pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.receiveShadow = true;
  scene.add(pitchMesh);

  // GPU-Instanced 3D Grass Blade Tufts with wind sway shader (single draw call!)
  const MAX_GRASS = 3600;
  const grassGeo = track(createGrassTuftGeometry());
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uTime * 1.6 + instanceMatrix[3].x * 0.45 + instanceMatrix[3].z * 0.35) * 0.014 * uv.y;
         transformed.x += sway;
         transformed.z += sway * 0.6;`,
      );
  };
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, MAX_GRASS);
  grassInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const stripes = 14;
  const stripeLen = (PITCH.halfLength * 2) / stripes;
  for (let i = 0; i < MAX_GRASS; i++) {
    const gx = (Math.random() - 0.5) * (PITCH.halfWidth * 1.94);
    const gz = (Math.random() - 0.5) * (PITCH.halfLength * 1.94);
    const sc = 0.75 + Math.random() * 0.55;
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.75 + Math.random() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);

    const stripeIdx = Math.floor((gz + PITCH.halfLength) / stripeLen);
    if (stripeIdx % 2 === 0) cTmp.set('#185e36');
    else cTmp.set('#114728');
    cTmp.offsetHSL((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.03);
    grassInst.setColorAt(i, cTmp);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  scene.add(grassInst);

  // Perimeter LED boards
  const wallX = PITCH.halfWidth + PITCH.wallMargin;
  const wallZ = PITCH.halfLength + PITCH.wallMargin;
  const boardH = 0.95;
  const ledTexLong = track(createLedBoardTexture(maxAniso, 3));
  const ledTexShort = track(createLedBoardTexture(maxAniso, 2));
  const ledMatLong = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ledTexLong,
      emissive: new THREE.Color('#4d6e35'),
      emissiveMap: ledTexLong,
      emissiveIntensity: 0.92,
      roughness: 0.42,
    }),
  );
  const ledMatShort = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ledTexShort,
      emissive: new THREE.Color('#4d6e35'),
      emissiveMap: ledTexShort,
      emissiveIntensity: 0.92,
      roughness: 0.42,
    }),
  );
  const boardLongGeo = track(new THREE.BoxGeometry(0.25, boardH, wallZ * 2));
  const boardShortGeo = track(new THREE.BoxGeometry(wallX * 2, boardH, 0.25));
  [-1, 1].forEach((s) => {
    const sb = new THREE.Mesh(boardLongGeo, ledMatLong);
    sb.position.set(s * wallX, boardH / 2, 0);
    scene.add(sb);
    const eb = new THREE.Mesh(boardShortGeo, ledMatShort);
    eb.position.set(0, boardH / 2, s * wallZ);
    scene.add(eb);
  });

  // Segmented architectural grandstands with steel trusses, player tunnel & dual Jumbotrons
  const standRoofMat = track(new THREE.MeshStandardMaterial({ color: '#0f2019', roughness: 0.72, metalness: 0.3 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: '#1b2b27', roughness: 0.48, metalness: 0.68 }));
  const fasciaAccentMat = track(new THREE.MeshBasicMaterial({ color: '#8ab838' }));
  const seatsLongTex = track(createStandSeatsTexture(maxAniso, 6));
  const seatsShortTex = track(createStandSeatsTexture(maxAniso, 4));
  const seatsLongMat = track(new THREE.MeshStandardMaterial({ map: seatsLongTex, roughness: 0.88 }));
  const seatsShortMat = track(new THREE.MeshStandardMaterial({ map: seatsShortTex, roughness: 0.88 }));

  for (let tier = 0; tier < 3; tier++) {
    const h = 2.6 + tier * 2.5;
    const offset = 3.2 + tier * 2.7;
    const sideGeo = track(new THREE.BoxGeometry(2.5, h, totalL + offset * 2));
    const endGeo = track(new THREE.BoxGeometry(totalW + offset * 2, h, 2.5));
    [-1, 1].forEach((s) => {
      const m1 = new THREE.Mesh(sideGeo, seatsLongMat);
      m1.position.set(s * (wallX + offset), h / 2, 0);
      scene.add(m1);
      const m2 = new THREE.Mesh(endGeo, seatsShortMat);
      m2.position.set(0, h / 2, s * (wallZ + offset));
      scene.add(m2);
    });
  }

  // Stadium tunnel mouth on West side + roof truss ribs for non-repetitive depth
  const tunnelFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 3.1, 4.8)), steelMat);
  tunnelFrame.position.set(-wallX - 1.9, 1.55, 0);
  scene.add(tunnelFrame);
  const tunnelVoid = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.4, 2.5, 3.6)),
    track(new THREE.MeshBasicMaterial({ color: '#030806' })),
  );
  tunnelVoid.position.set(-wallX - 1.25, 1.25, 0);
  scene.add(tunnelVoid);

  const roofSideGeo = track(new THREE.BoxGeometry(6.8, 0.55, totalL + 18));
  const roofEndGeo = track(new THREE.BoxGeometry(totalW + 18, 0.55, 6.8));
  const trimSideGeo = track(new THREE.BoxGeometry(0.18, 0.14, totalL + 18));
  const trimEndGeo = track(new THREE.BoxGeometry(totalW + 18, 0.14, 0.18));
  const trussGeo = track(new THREE.BoxGeometry(0.45, 0.9, 6.8));
  [-1, 1].forEach((s) => {
    const r1 = new THREE.Mesh(roofSideGeo, standRoofMat);
    r1.position.set(s * (wallX + 8.5), 11.4, 0);
    scene.add(r1);
    const t1 = new THREE.Mesh(trimSideGeo, fasciaAccentMat);
    t1.position.set(s * (wallX + 5.15), 11.2, 0);
    scene.add(t1);

    const r2 = new THREE.Mesh(roofEndGeo, standRoofMat);
    r2.position.set(0, 11.4, s * (wallZ + 8.5));
    scene.add(r2);
    const t2 = new THREE.Mesh(trimEndGeo, fasciaAccentMat);
    t2.position.set(0, 11.2, s * (wallZ + 5.15));
    scene.add(t2);

    for (let z = -30; z <= 30; z += 15) {
      const rib = new THREE.Mesh(trussGeo, steelMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(s * (wallX + 8.5), 10.9, z);
      scene.add(rib);
    }
  });

  // Dual stadium Jumbotron monoliths above both goals
  const jumboTex = track(createJumbotronTexture());
  const jumboMat = track(new THREE.MeshBasicMaterial({ map: jumboTex, toneMapped: false }));
  const jumboGeo = track(new THREE.BoxGeometry(9.8, 4.4, 0.55));
  [-1, 1].forEach((s) => {
    const frame = new THREE.Mesh(jumboGeo, steelMat);
    frame.position.set(0, 13.6, s * (wallZ + 6.2));
    scene.add(frame);
    const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(9.2, 3.85)), jumboMat);
    screen.position.set(0, 13.6, s * (wallZ + 5.88));
    if (s === 1) screen.rotation.y = Math.PI;
    scene.add(screen);
  });

  // Instanced Animated Crowd across stands — realistic seated density & muted night palette!
  const MAX_CROWD = 1200;
  const crowdGeo = track(new THREE.CapsuleGeometry(0.16, 0.34, 3, 6));
  const crowdMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.0 }));
  const crowdInst = new THREE.InstancedMesh(crowdGeo, crowdMat, MAX_CROWD);
  crowdInst.frustumCulled = false;

  const crowdBase: { x: number; y: number; z: number; phase: number; s: number }[] = [];
  const palette = ['#0d3a25', '#1a382c', '#263844', '#1f2933', '#344e41', '#48594f', '#6b8c4e', '#7c6f3e', '#596e67'];
  let placed = 0;
  for (let i = 0; i < MAX_CROWD; i++) {
    const side = i % 4;
    const tier = i % 3;
    const h = 2.6 + tier * 2.5;
    const offset = 3.2 + tier * 2.7;
    const hash = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const frac = hash - Math.floor(hash);
    const spread = (frac * 2 - 1) * 0.95;
    const depthJitter = (((i * 7) % 5) - 2) * 0.18;
    let cx = 0;
    let cz = 0;
    if (side === 0) {
      cx = spread * (wallX * 1.15);
      cz = -(wallZ + offset - 0.72 + depthJitter);
    } else if (side === 1) {
      cx = spread * (wallX * 1.15);
      cz = wallZ + offset - 0.72 + depthJitter;
    } else if (side === 2) {
      cx = -(wallX + offset - 0.72 + depthJitter);
      cz = spread * (wallZ * 1.12);
    } else {
      cx = wallX + offset - 0.72 + depthJitter;
      cz = spread * (wallZ * 1.12);
    }
    const cy = h + 0.22;
    crowdBase.push({ x: cx, y: cy, z: cz, phase: Math.random() * Math.PI * 2, s: 0.85 + Math.random() * 0.26 });
    dummy.position.set(cx, cy, cz);
    dummy.scale.setScalar(crowdBase[placed].s);
    dummy.updateMatrix();
    crowdInst.setMatrixAt(placed, dummy.matrix);
    cTmp.set(palette[Math.floor(Math.random() * palette.length)]);
    crowdInst.setColorAt(placed, cTmp);
    placed++;
  }
  crowdInst.instanceMatrix.needsUpdate = true;
  if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
  scene.add(crowdInst);

  // 4 Floodlight pylons with steel housings, LED bulb grids & soft additive glow halos
  const lampTex = track(createFloodlightBankTexture());
  const lampFaceMat = track(new THREE.MeshBasicMaterial({ map: lampTex, color: 0xffffff, toneMapped: false, fog: false }));
  const haloTex = track(createFloodlightHaloTexture());
  const haloMat = track(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  const pylonGeo = track(new THREE.CylinderGeometry(0.26, 0.46, 22, 8));
  const bankGeo = track(new THREE.BoxGeometry(5.8, 2.5, 0.65));
  const lampPlaneGeo = track(new THREE.PlaneGeometry(5.45, 2.15));

  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const px = sx * (wallX + 5.5);
    const pz = sz * (wallZ + 5.5);
    const pylon = new THREE.Mesh(pylonGeo, steelMat);
    pylon.position.set(px, 11, pz);
    scene.add(pylon);

    const bankGroup = new THREE.Group();
    bankGroup.position.set(px, 21.5, pz);
    bankGroup.lookAt(0, 0, 0);
    bankGroup.add(new THREE.Mesh(bankGeo, steelMat));
    const face = new THREE.Mesh(lampPlaneGeo, lampFaceMat);
    face.position.z = 0.34;
    bankGroup.add(face);
    const halo = new THREE.Sprite(haloMat);
    halo.position.z = 0.85;
    halo.scale.set(17, 9.5, 1);
    bankGroup.add(halo);
    scene.add(bankGroup);
  });

  // Corner flags
  const flagPoleGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 6));
  const flagMat = track(new THREE.MeshStandardMaterial({ color: '#c8ff2e', roughness: 0.55, side: THREE.DoubleSide }));
  const poleMat = track(new THREE.MeshStandardMaterial({ color: '#f8faf8', roughness: 0.4 }));
  const flagGeo = track(new THREE.PlaneGeometry(0.45, 0.28));
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, poleMat);
    pole.position.set(sx * PITCH.halfWidth, 0.725, sz * PITCH.halfLength);
    scene.add(pole);
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(sx * (PITCH.halfWidth - 0.22), 1.32, sz * PITCH.halfLength);
    scene.add(flag);
  });

  // Regulation 3D Goals with localized vertex-deformable woven nets!
  const postMat = track(new THREE.MeshStandardMaterial({ color: '#f8faf8', roughness: 0.26, metalness: 0.28 }));
  const netTexBack = track(createNetTexture(maxAniso));
  netTexBack.repeat.set(9, 3);
  const netTexSide = track(createNetTexture(maxAniso));
  netTexSide.repeat.set(3, 3);

  const netBackMat = track(
    new THREE.MeshBasicMaterial({ map: netTexBack, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }),
  );
  const netSideMat = track(
    new THREE.MeshBasicMaterial({ map: netTexSide, transparent: true, opacity: 0.84, side: THREE.DoubleSide, depthWrite: false }),
  );

  interface DeformableNet {
    backMesh: THREE.Mesh;
    basePositions: Float32Array;
    timer: number;
    impactX: number;
    impactY: number;
    strength: number;
  }

  const netRigs: Record<'north' | 'south', DeformableNet> = {
    north: null as unknown as DeformableNet,
    south: null as unknown as DeformableNet,
  };

  (['north', 'south'] as const).forEach((side) => {
    const dir = side === 'north' ? -1 : 1;
    const gz = dir * PITCH.halfLength;
    const gw = PITCH.goalHalfWidth;
    const gh = PITCH.goalHeight;
    const gd = PITCH.goalDepth;

    const postGeo = track(new THREE.CylinderGeometry(0.068, 0.068, gh, 12));
    const barGeo = track(new THREE.CylinderGeometry(0.068, 0.068, gw * 2 + 0.136, 12));
    const backPostGeo = track(new THREE.CylinderGeometry(0.036, 0.036, gh, 8));
    const depthBarGeo = track(new THREE.CylinderGeometry(0.036, 0.036, gd, 8));

    [-1, 1].forEach((sx) => {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(sx * gw, gh / 2, gz);
      p.castShadow = !isSoftwareGl;
      scene.add(p);

      const bp = new THREE.Mesh(backPostGeo, postMat);
      bp.position.set(sx * gw, gh / 2, gz + dir * gd);
      scene.add(bp);

      const topSide = new THREE.Mesh(depthBarGeo, postMat);
      topSide.rotation.x = Math.PI / 2;
      topSide.position.set(sx * gw, gh, gz + dir * (gd / 2));
      scene.add(topSide);

      const botSide = new THREE.Mesh(depthBarGeo, postMat);
      botSide.rotation.x = Math.PI / 2;
      botSide.position.set(sx * gw, 0.03, gz + dir * (gd / 2));
      scene.add(botSide);

      const sideNet = new THREE.Mesh(track(new THREE.PlaneGeometry(gd, gh, 4, 4)), netSideMat);
      sideNet.rotation.y = Math.PI / 2;
      sideNet.position.set(sx * gw, gh / 2, gz + dir * (gd / 2));
      scene.add(sideNet);
    });

    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, gh, gz);
    crossbar.castShadow = !isSoftwareGl;
    scene.add(crossbar);

    const backGeo = track(new THREE.PlaneGeometry(gw * 2, gh, 14, 7));
    const backNet = new THREE.Mesh(backGeo, netBackMat);
    backNet.position.set(0, gh / 2, gz + dir * gd);
    scene.add(backNet);
    const basePositions = new Float32Array((backGeo.attributes.position as THREE.BufferAttribute).array);
    netRigs[side] = { backMesh: backNet, basePositions, timer: 0, impactX: 0, impactY: 1.2, strength: 0 };

    const topNet = new THREE.Mesh(track(new THREE.PlaneGeometry(gw * 2, gd, 8, 4)), netBackMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(0, gh, gz + dir * (gd / 2));
    scene.add(topNet);
  });

  // Night match 3-point stadium lighting (<= 1 shadow caster)
  const hemi = new THREE.HemisphereLight('#90bfa6', '#06150d', 0.68);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff6e5', 2.05);
  keyLight.position.set(22, 34, 18);
  keyLight.castShadow = !isSoftwareGl && initialGraphics.shadowQuality !== 'off';
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -38;
  keyLight.shadow.camera.right = 38;
  keyLight.shadow.camera.top = 38;
  keyLight.shadow.camera.bottom = -38;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 96;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7ce0b2', 0.82);
  rimLight.position.set(-24, 20, -28);
  scene.add(rimLight);

  let cheerTimer = 0;

  const applyGraphics = (graphics: GraphicsConfig) => {
    const grassCount = Math.floor(MAX_GRASS * Math.max(0, Math.min(1, graphics.grassDensity)));
    grassInst.count = grassCount;
    grassInst.visible = grassCount > 0;

    const crowdCount = Math.floor(MAX_CROWD * Math.max(0.15, Math.min(1, graphics.crowdDensity)));
    crowdInst.count = crowdCount;

    keyLight.castShadow = !isSoftwareGl && graphics.shadowQuality !== 'off';
  };
  applyGraphics(initialGraphics);

  const triggerNetImpact = (impact: NetImpact) => {
    const nr = netRigs[impact.side];
    nr.timer = 1.05;
    nr.impactX = impact.x;
    nr.impactY = impact.y - PITCH.goalHeight * 0.5;
    nr.strength = Math.max(0.35, Math.min(1, impact.strength));
  };

  const triggerCrowdCheer = () => {
    cheerTimer = 3.2;
  };

  let lastCrowdTick = 0;

  const update = (dt: number, time: number) => {
    grassUniforms.uTime.value = time;

    // Localized vertex-deforming goal net spring-back
    (['north', 'south'] as const).forEach((side) => {
      const nr = netRigs[side];
      if (nr.timer > 0) {
        nr.timer = Math.max(0, nr.timer - dt);
        const dir = side === 'north' ? -1 : 1;
        const posAttr = nr.backMesh.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const decay = nr.timer;
        const osc = Math.cos((1.05 - nr.timer) * 20) * 0.35 + 0.65;
        for (let i = 0; i < arr.length; i += 3) {
          const bx = nr.basePositions[i];
          const by = nr.basePositions[i + 1];
          const d = Math.hypot(bx - nr.impactX, by - nr.impactY);
          const falloff = Math.exp(-d * 0.72);
          arr[i + 2] = nr.basePositions[i + 2] + dir * falloff * nr.strength * 0.48 * decay * osc;
        }
        posAttr.needsUpdate = true;
      }
    });

    // Crowd cheer bounce (throttled cheaply when idle, energetic during goal!)
    if (cheerTimer > 0) {
      cheerTimer = Math.max(0, cheerTimer - dt);
      for (let i = 0; i < crowdInst.count; i++) {
        const cb = crowdBase[i];
        const hop = Math.abs(Math.sin(time * 9 + cb.phase)) * 0.38 * Math.min(1, cheerTimer);
        dummy.position.set(cb.x, cb.y + hop, cb.z);
        dummy.scale.setScalar(cb.s);
        dummy.updateMatrix();
        crowdInst.setMatrixAt(i, dummy.matrix);
      }
      crowdInst.instanceMatrix.needsUpdate = true;
    } else if (time - lastCrowdTick > 0.25) {
      lastCrowdTick = time;
      for (let i = 0; i < crowdInst.count; i += 4) {
        const cb = crowdBase[i];
        const sway = Math.sin(time * 1.4 + cb.phase) * 0.05;
        dummy.position.set(cb.x, cb.y + sway, cb.z);
        dummy.scale.setScalar(cb.s);
        dummy.updateMatrix();
        crowdInst.setMatrixAt(i, dummy.matrix);
      }
      crowdInst.instanceMatrix.needsUpdate = true;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    triggerNetImpact,
    triggerCrowdCheer,
    applyGraphics,
    getCounts: () => ({
      grassInstances: grassInst.count,
      crowdInstances: crowdInst.count,
      activeLights: 3,
    }),
    update,
    dispose,
  };
}
