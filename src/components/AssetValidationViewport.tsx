import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

type CameraPreset = 'iso' | 'front' | 'side' | 'boots' | 'head';
type PoseMode = 'idle' | 'jog' | 'kick' | 'gk';

interface PartVisibility {
  head: boolean;
  hair: boolean;
  jersey: boolean;
  shorts: boolean;
  socks: boolean;
  boots: boolean;
  ball: boolean;
}

const CAMERA_PRESETS: Record<CameraPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { label: 'Isométrica', pos: [2.35, 1.38, 3.25], target: [0.1, 0.88, 0.0] },
  front: { label: 'Frontal', pos: [0.0, 1.15, 3.45], target: [0.08, 0.88, 0.0] },
  side: { label: 'Lateral', pos: [3.25, 1.1, 0.0], target: [0.0, 0.88, 0.0] },
  boots: { label: 'Botines', pos: [1.18, 0.42, 1.28], target: [0.22, 0.14, 0.1] },
  head: { label: 'Cabeza', pos: [0.64, 1.66, 0.9], target: [0.0, 1.58, 0.0] },
};

const POSE_LABELS: Record<PoseMode, string> = {
  idle: 'Reposo',
  jog: 'Trote',
  kick: 'Pre-tiro',
  gk: 'Arquero',
};

const PART_LABELS: { key: keyof PartVisibility; label: string }[] = [
  { key: 'head', label: 'Cabeza' },
  { key: 'hair', label: 'Pelo' },
  { key: 'jersey', label: 'Camiseta' },
  { key: 'shorts', label: 'Pantalón' },
  { key: 'socks', label: 'Medias' },
  { key: 'boots', label: 'Botines' },
  { key: 'ball', label: 'Balón' },
];

// Reusable math helpers outside the render loop (zero per-frame GC).
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _boneA = new THREE.Vector3();
const _boneB = new THREE.Vector3();

function createCalibratedFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfd6dd';
  ctx.fillRect(0, 0, size, size);

  // Subtle alternating turf-inspired studio bands for clear contrast against the white ball
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(11, 93, 59, 0.085)' : 'rgba(15, 23, 42, 0.025)';
    ctx.fillRect(0, (i * size) / 8, size, size / 8);
  }

  // Minor grid lines (0.25m)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 1;
  const minor = size / 16;
  for (let i = 0; i <= 16; i++) {
    ctx.beginPath();
    ctx.moveTo(i * minor, 0);
    ctx.lineTo(i * minor, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * minor);
    ctx.lineTo(size, i * minor);
    ctx.stroke();
  }

  // Major meter lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 2;
  const major = size / 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * major, 0);
    ctx.lineTo(i * major, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * major);
    ctx.lineTo(size, i * major);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

function createJerseyTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e5a3b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical technical fabric weave
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 16, 512);
  }
  // Micro knit lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFootballTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  const centers = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [128, 128], [256, 128], [384, 128],
    [64, 192], [192, 192], [320, 192], [448, 192],
  ];
  for (const [cx, cy] of centers) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * 20;
      const y = cy + Math.sin(a) * 20;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createNumberPlateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 132px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('90', 128, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function AssetValidationViewport() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [pose, setPose] = useState<PoseMode>('idle');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [parts, setParts] = useState<PartVisibility>({
    head: true,
    hair: true,
    jersey: true,
    shorts: true,
    socks: true,
    boots: true,
    ball: true,
  });

  const poseRef = useRef<PoseMode>(pose);
  const skeletonRef = useRef(showSkeleton);
  const wireframeRef = useRef(wireframe);
  const partsRef = useRef<PartVisibility>(parts);
  const presetTriggerRef = useRef<(p: CameraPreset) => void>(() => {});
  const syncVisualsRef = useRef<() => void>(() => {});

  useEffect(() => {
    poseRef.current = pose;
    syncVisualsRef.current();
  }, [pose]);

  useEffect(() => {
    skeletonRef.current = showSkeleton;
    syncVisualsRef.current();
  }, [showSkeleton]);

  useEffect(() => {
    wireframeRef.current = wireframe;
    syncVisualsRef.current();
  }, [wireframe]);

  useEffect(() => {
    partsRef.current = parts;
    syncVisualsRef.current();
  }, [parts]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'validation-webgl-canvas');
    container.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e4e8ec');
    scene.fog = new THREE.Fog('#e4e8ec', 10, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.65;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Lighting rig: warm key + cool hemisphere + crisp rim
    const hemi = new THREE.HemisphereLight('#dce8f5', '#c5c9ce', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.0);
    keyLight.position.set(3.8, 5.6, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -2.8;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bdd6f2', 0.9);
    rimLight.position.set(-3.2, 2.8, -3.5);
    scene.add(rimLight);

    // Calibrated neutral floor (1 unit = 1m)
    const floorTex = createCalibratedFloorTexture(maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      roughness: 0.9,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Scale ring marker (1.0m radius)
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#0b5d3b',
      roughness: 0.6,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.0, 64), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.004;
    scene.add(ringMesh);

    // Contact shadow discs
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const playerShadow = new THREE.Mesh(new THREE.CircleGeometry(0.68, 32), shadowMat);
    playerShadow.rotation.x = -Math.PI / 2;
    playerShadow.position.y = 0.008;
    scene.add(playerShadow);

    const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), shadowMat);
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.set(0.56, 0.008, 0.24);
    scene.add(ballShadow);

    // Height calibration post (1.80m reference)
    const scalePostGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.5, metalness: 0.4 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.8, 8), postMat);
    post.position.set(-0.85, 0.9, -0.35);
    scalePostGroup.add(post);
    const tickMat = new THREE.MeshStandardMaterial({ color: '#0b5d3b', roughness: 0.4, metalness: 0.2 });
    [0.5, 1.0, 1.5, 1.8].forEach((h) => {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.01), tickMat);
      tick.position.set(-0.81, h, -0.35);
      scalePostGroup.add(tick);
    });
    scene.add(scalePostGroup);

    // PBR Materials for modular mannequin (DEV_ONLY)
    const jerseyTex = createJerseyTexture(maxAniso);
    const backNumTex = createNumberPlateTexture(maxAniso);
    const footballTex = createFootballTexture(maxAniso);

    const materials = {
      skin: new THREE.MeshStandardMaterial({ color: '#d4a37e', roughness: 0.68, metalness: 0.0 }),
      hair: new THREE.MeshStandardMaterial({ color: '#26211e', roughness: 0.85, metalness: 0.0 }),
      jersey: new THREE.MeshStandardMaterial({ color: 0xffffff, map: jerseyTex, roughness: 0.82, metalness: 0.0 }),
      trim: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72, metalness: 0.0 }),
      numDecal: new THREE.MeshStandardMaterial({ map: backNumTex, transparent: true, roughness: 0.65, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      shorts: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.78, metalness: 0.0 }),
      socks: new THREE.MeshStandardMaterial({ color: '#0e5a3b', roughness: 0.84, metalness: 0.0 }),
      bootUpper: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.3, metalness: 0.12 }),
      bootSole: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.35 }),
      ball: new THREE.MeshStandardMaterial({ color: 0xffffff, map: footballTex, roughness: 0.42, metalness: 0.02 }),
      joint: new THREE.MeshBasicMaterial({ color: '#b45309', depthTest: false, transparent: true, opacity: 0.8 }),
      boneLine: new THREE.LineBasicMaterial({ color: '#0f172a', depthTest: false, transparent: true, opacity: 0.58 }),
    };

    const toggleableMaterials = [
      materials.skin,
      materials.hair,
      materials.jersey,
      materials.trim,
      materials.shorts,
      materials.socks,
      materials.bootUpper,
      materials.bootSole,
      materials.ball,
    ];

    const partMeshes: Record<keyof PartVisibility, THREE.Object3D[]> = {
      head: [],
      hair: [],
      jersey: [],
      shorts: [],
      socks: [],
      boots: [],
      ball: [],
    };

    const registerPart = (part: keyof PartVisibility, obj: THREE.Object3D) => {
      partMeshes[part].push(obj);
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = !isSoftwareGl;
          child.receiveShadow = true;
        }
      });
    };

    // Articulated single-skeleton hierarchy (1.80m human reference)
    const root = new THREE.Group();
    scene.add(root);

    const hips = new THREE.Group();
    hips.position.set(0, 0.94, 0);
    root.add(hips);

    const spine = new THREE.Group();
    spine.position.set(0, 0.12, 0);
    hips.add(spine);

    const chest = new THREE.Group();
    chest.position.set(0, 0.24, 0);
    spine.add(chest);

    const neck = new THREE.Group();
    neck.position.set(0, 0.2, 0);
    chest.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.08, 0);
    neck.add(headPivot);

    // HEAD
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.1, 14), materials.skin);
    neckMesh.position.set(0, 0.04, 0);
    neck.add(neckMesh);
    registerPart('head', neckMesh);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 18), materials.skin);
    headMesh.scale.set(0.88, 1.06, 0.95);
    headMesh.position.set(0, 0.095, 0);
    headPivot.add(headMesh);
    registerPart('head', headMesh);

    const earGeo = new THREE.SphereGeometry(0.022, 10, 10);
    const leftEar = new THREE.Mesh(earGeo, materials.skin);
    leftEar.position.set(0.096, 0.09, 0);
    const rightEar = leftEar.clone();
    rightEar.position.x = -0.096;
    headPivot.add(leftEar, rightEar);
    registerPart('head', leftEar);
    registerPart('head', rightEar);

    // HAIR (sculpted organic cap + rounded crown volume)
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), materials.hair);
    hairCap.scale.set(0.92, 1.04, 0.99);
    hairCap.position.set(0, 0.105, -0.014);
    hairCap.rotation.x = -0.22;
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), materials.hair);
    hairTop.scale.set(0.95, 0.58, 1.2);
    hairTop.position.set(0, 0.185, 0.008);
    hairTop.rotation.x = 0.14;
    const hairFront = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), materials.hair);
    hairFront.scale.set(1.12, 0.52, 0.85);
    hairFront.position.set(0, 0.175, 0.068);
    hairFront.rotation.x = 0.35;
    headPivot.add(hairCap, hairTop, hairFront);
    registerPart('hair', hairCap);
    registerPart('hair', hairTop);
    registerPart('hair', hairFront);

    // JERSEY (torso + chest + collar trim + back number "90")
    const torsoLower = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.26, 16), materials.jersey);
    torsoLower.scale.set(1.06, 1, 0.72);
    torsoLower.position.set(0, 0.11, 0);
    spine.add(torsoLower);
    registerPart('jersey', torsoLower);

    const torsoUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.24, 16), materials.jersey);
    torsoUpper.scale.set(1.12, 1, 0.74);
    torsoUpper.position.set(0, 0.08, 0);
    chest.add(torsoUpper);
    registerPart('jersey', torsoUpper);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 20), materials.trim);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.198, 0.01);
    chest.add(collar);
    registerPart('jersey', collar);

    const backNumber = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.19), materials.numDecal);
    backNumber.position.set(0, 0.075, -0.129);
    backNumber.rotation.y = Math.PI;
    chest.add(backNumber);
    registerPart('jersey', backNumber);

    // SHORTS (pelvis)
    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.18, 16), materials.shorts);
    pelvisMesh.scale.set(1.08, 1, 0.78);
    pelvisMesh.position.set(0, 0.01, 0);
    hips.add(pelvisMesh);
    registerPart('shorts', pelvisMesh);

    const waistTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.147, 0.025, 16), materials.trim);
    waistTrim.scale.set(1.08, 1, 0.78);
    waistTrim.position.set(0, 0.088, 0);
    hips.add(waistTrim);
    registerPart('shorts', waistTrim);

    // ARMS helper
    const makeArm = (side: 1 | -1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.205, 0.145, 0);
      chest.add(shoulder);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), materials.jersey);
      shoulderCap.position.set(0, 0.015, 0);
      shoulder.add(shoulderCap);
      registerPart('jersey', shoulderCap);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.054, 0.17, 12), materials.jersey);
      sleeve.position.set(0, -0.06, 0);
      shoulder.add(sleeve);
      registerPart('jersey', sleeve);

      const sleeveBand = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.022, 12), materials.trim);
      sleeveBand.position.set(0, -0.14, 0);
      shoulder.add(sleeveBand);
      registerPart('jersey', sleeveBand);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.16, 12), materials.skin);
      upperArm.position.set(0, -0.2, 0);
      shoulder.add(upperArm);
      registerPart('head', upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.27, 0);
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.25, 12), materials.skin);
      forearm.position.set(0, -0.125, 0);
      elbow.add(forearm);
      registerPart('head', forearm);

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.255, 0);
      elbow.add(wrist);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.085, 0.032), materials.skin);
      hand.position.set(0, -0.04, 0);
      wrist.add(hand);
      registerPart('head', hand);

      return { shoulder, elbow, wrist };
    };

    const leftArm = makeArm(1);
    const rightArm = makeArm(-1);

    // LEGS helper (shorts leg -> thigh skin -> knee -> sock -> boot)
    const makeLeg = (side: 1 | -1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.095, -0.04, 0);
      hips.add(hip);

      const shortsLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.088, 0.23, 14), materials.shorts);
      shortsLeg.position.set(0, -0.11, 0);
      hip.add(shortsLeg);
      registerPart('shorts', shortsLeg);

      const thighSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.2, 12), materials.skin);
      thighSkin.position.set(0, -0.32, 0);
      hip.add(thighSkin);
      registerPart('head', thighSkin);

      const knee = new THREE.Group();
      knee.position.set(0, -0.43, 0);
      hip.add(knee);

      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.043, 0.36, 14), materials.socks);
      sock.position.set(0, -0.19, 0);
      knee.add(sock);
      registerPart('socks', sock);

      const sockBand = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.058, 0.03, 14), materials.trim);
      sockBand.position.set(0, -0.045, 0);
      knee.add(sockBand);
      registerPart('socks', sockBand);

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.39, 0);
      knee.add(ankle);

      // Sculpted multi-part boot sitting flush at y = 0
      const bootBody = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.072, 0.21), materials.bootUpper);
      bootBody.position.set(0, -0.025, 0.048);
      const toeBox = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), materials.bootUpper);
      toeBox.scale.set(1.0, 0.72, 1.15);
      toeBox.position.set(0, -0.032, 0.145);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.018, 0.255), materials.bootSole);
      sole.position.set(0, -0.068, 0.055);
      ankle.add(bootBody, toeBox, sole);
      registerPart('boots', bootBody);
      registerPart('boots', toeBox);
      registerPart('boots', sole);

      // Studs
      const studGeo = new THREE.CylinderGeometry(0.008, 0.007, 0.012, 6);
      [
        [-0.03, 0.14], [0.03, 0.14], [-0.03, 0.06], [0.03, 0.06],
        [-0.028, -0.03], [0.028, -0.03],
      ].forEach(([sx, sz]) => {
        const stud = new THREE.Mesh(studGeo, materials.bootSole);
        stud.position.set(sx, -0.078, sz);
        ankle.add(stud);
        registerPart('boots', stud);
      });

      return { hip, knee, ankle };
    };

    const leftLeg = makeLeg(1);
    const rightLeg = makeLeg(-1);

    // Regulation size 5 football (0.22m diameter, flush on floor)
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), materials.ball);
    ballMesh.position.set(0.56, 0.11, 0.24);
    ballMesh.castShadow = !isSoftwareGl;
    ballMesh.receiveShadow = true;
    scene.add(ballMesh);
    registerPart('ball', ballMesh);

    // Skeleton overlay group (joints + bones)
    const skeletonGroup = new THREE.Group();
    scene.add(skeletonGroup);

    const bonePairs: [THREE.Object3D, THREE.Object3D][] = [
      [hips, spine],
      [spine, chest],
      [chest, neck],
      [neck, headPivot],
      [chest, leftArm.shoulder],
      [leftArm.shoulder, leftArm.elbow],
      [leftArm.elbow, leftArm.wrist],
      [chest, rightArm.shoulder],
      [rightArm.shoulder, rightArm.elbow],
      [rightArm.elbow, rightArm.wrist],
      [hips, leftLeg.hip],
      [leftLeg.hip, leftLeg.knee],
      [leftLeg.knee, leftLeg.ankle],
      [hips, rightLeg.hip],
      [rightLeg.hip, rightLeg.knee],
      [rightLeg.knee, rightLeg.ankle],
    ];

    const jointNodes = new Set<THREE.Object3D>();
    bonePairs.forEach(([a, b]) => {
      jointNodes.add(a);
      jointNodes.add(b);
    });

    const jointGeo = new THREE.SphereGeometry(0.014, 8, 8);
    const jointSpheres: { node: THREE.Object3D; mesh: THREE.Mesh }[] = [];
    jointNodes.forEach((node) => {
      const m = new THREE.Mesh(jointGeo, materials.joint);
      m.renderOrder = 20;
      skeletonGroup.add(m);
      jointSpheres.push({ node, mesh: m });
    });

    const boneLineGeo = new THREE.BufferGeometry();
    const bonePositions = new Float32Array(bonePairs.length * 2 * 3);
    boneLineGeo.setAttribute('position', new THREE.BufferAttribute(bonePositions, 3));
    const boneSegments = new THREE.LineSegments(boneLineGeo, materials.boneLine);
    boneSegments.renderOrder = 19;
    skeletonGroup.add(boneSegments);

    const applyPose = (mode: PoseMode, t: number) => {
      // Reset defaults
      hips.position.set(0, 0.94, 0);
      hips.rotation.set(0, 0, 0);
      spine.rotation.set(0, 0, 0);
      chest.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      leftArm.shoulder.rotation.set(0, 0, 0.14);
      rightArm.shoulder.rotation.set(0, 0, -0.14);
      leftArm.elbow.rotation.set(-0.18, 0, 0);
      rightArm.elbow.rotation.set(-0.18, 0, 0);
      leftLeg.hip.rotation.set(0, 0, 0);
      rightLeg.hip.rotation.set(0, 0, 0);
      leftLeg.knee.rotation.set(0, 0, 0);
      rightLeg.knee.rotation.set(0, 0, 0);
      leftLeg.ankle.rotation.set(0, 0, 0);
      rightLeg.ankle.rotation.set(0, 0, 0);

      if (mode === 'idle') {
        const breath = Math.sin(t * 2.0) * 0.015;
        chest.rotation.x = breath;
        hips.position.y = 0.94 + Math.sin(t * 2.0) * 0.004;
      } else if (mode === 'jog') {
        const s = Math.sin(t * 5.2);
        const c = Math.cos(t * 5.2);
        hips.position.y = 0.93 + Math.abs(c) * 0.035;
        spine.rotation.x = 0.12;
        chest.rotation.y = -s * 0.14;
        leftLeg.hip.rotation.x = s * 0.55;
        rightLeg.hip.rotation.x = -s * 0.55;
        leftLeg.knee.rotation.x = Math.max(0, -c) * 0.72;
        rightLeg.knee.rotation.x = Math.max(0, c) * 0.72;
        leftArm.shoulder.rotation.set(-s * 0.55, 0, 0.16);
        rightArm.shoulder.rotation.set(s * 0.55, 0, -0.16);
        leftArm.elbow.rotation.x = -0.85;
        rightArm.elbow.rotation.x = -0.85;
      } else if (mode === 'kick') {
        hips.position.y = 0.91;
        hips.rotation.y = -0.18;
        spine.rotation.set(0.16, 0.1, -0.06);
        leftLeg.hip.rotation.set(-0.2, 0, 0.06);
        leftLeg.knee.rotation.x = 0.25;
        rightLeg.hip.rotation.set(0.68, 0, -0.06);
        rightLeg.knee.rotation.x = 0.85;
        leftArm.shoulder.rotation.set(-0.35, 0, 0.78);
        rightArm.shoulder.rotation.set(0.25, 0, -0.58);
        leftArm.elbow.rotation.x = -0.5;
        rightArm.elbow.rotation.x = -0.4;
      } else if (mode === 'gk') {
        hips.position.y = 0.82;
        spine.rotation.x = 0.24;
        headPivot.rotation.x = -0.16;
        leftLeg.hip.rotation.set(-0.45, 0.1, 0.24);
        rightLeg.hip.rotation.set(-0.45, -0.1, -0.24);
        leftLeg.knee.rotation.x = 0.72;
        rightLeg.knee.rotation.x = 0.72;
        leftLeg.ankle.rotation.x = -0.24;
        rightLeg.ankle.rotation.x = -0.24;
        leftArm.shoulder.rotation.set(-0.62, 0, 0.65);
        rightArm.shoulder.rotation.set(-0.62, 0, -0.65);
        leftArm.elbow.rotation.x = -0.65;
        rightArm.elbow.rotation.x = -0.65;
      }

      root.updateMatrixWorld(true);
      if (skeletonGroup.visible) {
        for (const item of jointSpheres) {
          item.node.getWorldPosition(_boneA);
          item.mesh.position.copy(_boneA);
        }
        const attr = boneLineGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < bonePairs.length; i++) {
          bonePairs[i][0].getWorldPosition(_boneA);
          bonePairs[i][1].getWorldPosition(_boneB);
          attr.setXYZ(i * 2, _boneA.x, _boneA.y, _boneA.z);
          attr.setXYZ(i * 2 + 1, _boneB.x, _boneB.y, _boneB.z);
        }
        attr.needsUpdate = true;
      }
    };

    const syncVisibilityAndMaterials = () => {
      skeletonGroup.visible = skeletonRef.current;
      const pv = partsRef.current;
      (Object.keys(pv) as (keyof PartVisibility)[]).forEach((k) => {
        partMeshes[k].forEach((m) => {
          m.visible = pv[k];
        });
      });
      ballShadow.visible = pv.ball;
      for (const mat of toggleableMaterials) {
        mat.wireframe = wireframeRef.current;
      }
      applyPose(poseRef.current, elapsed);
    };

    let elapsed = 0;
    let lastTime = performance.now();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let transitioning = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const renderFrame = (dt: number) => {
      if (transitioning) {
        const lambda = 7.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, lambda, dt);
        if (
          camera.position.distanceTo(_camGoalPos) < 0.015 &&
          controls.target.distanceTo(_camGoalTarget) < 0.015
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          transitioning = false;
        }
      }
      if (poseRef.current === 'jog') {
        elapsed += dt;
        applyPose('jog', elapsed);
      } else if (poseRef.current === 'idle') {
        elapsed += dt * 0.5;
        applyPose('idle', elapsed);
      }
      controls.update();
      renderer.render(scene, camera);
    };

    const shouldLoopContinuously = () => !isSoftwareGl && (poseRef.current === 'jog' || transitioning);

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        renderFrame(dt);
        const done = () => {
          renderBusy = false;
          if (renderDirty || transitioning || (poseRef.current === 'jog' && !isSoftwareGl)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // On software GL, keep jog animating gently via paced renderDirty when requested.
    presetTriggerRef.current = (p: CameraPreset) => {
      const target = CAMERA_PRESETS[p];
      _camGoalPos.set(...target.pos);
      _camGoalTarget.set(...target.target);
      if (isSoftwareGl) {
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);
        transitioning = false;
      } else {
        transitioning = true;
      }
      requestRender();
    };

    syncVisualsRef.current = () => {
      syncVisibilityAndMaterials();
      requestRender();
    };

    controls.addEventListener('start', () => {
      transitioning = false;
    });
    controls.addEventListener('change', () => {
      if (!shouldLoopContinuously()) requestRender();
    });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    syncVisibilityAndMaterials();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      controls.dispose();
      floorTex.dispose();
      jerseyTex.dispose();
      backNumTex.dispose();
      footballTex.dispose();
      shadowTex.dispose();
      jointGeo.dispose();
      boneLineGeo.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const triggerPreset = (p: CameraPreset) => {
    setPreset(p);
    presetTriggerRef.current(p);
  };

  const togglePart = (key: keyof PartVisibility) => {
    setParts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetAll = () => {
    setPose('idle');
    setShowSkeleton(true);
    setWireframe(false);
    setParts({ head: true, hair: true, jersey: true, shorts: true, socks: true, boots: true, ball: true });
    triggerPreset('iso');
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Escena SCN_AssetValidation
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Inspección visual interactiva del concepto de esqueleto único modular (1.80 m y balón reglamentario de 0.22 m).
            Las geometrías mostradas son de desarrollo (<span className="font-mono text-xs text-amber-800">DEV_ONLY</span>) y no representan activos de Pro Soccer Online.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 whitespace-nowrap">
          <span>Arrastrá para rotar</span>
          <span aria-hidden="true">·</span>
          <span>Rueda para acercar</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="relative h-[500px] w-full bg-[#e4e8ec]">
          <div ref={mountRef} className="h-full w-full" />

          {contextLost && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100/95 p-6 text-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">Contexto WebGL interrumpido</p>
                <p className="mt-1 text-xs text-slate-600">El navegador suspendió el motor 3D. Recargá la vista para reanudar.</p>
              </div>
            </div>
          )}

          {/* Minimal top-left specification line (solid semi-opaque surface, no backdrop-filter over WebGL) */}
          <div className="pointer-events-none absolute top-4 left-4 rounded-md border border-slate-300/80 bg-white/92 px-3 py-1.5 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">DEV_ONLY</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">1.80 m</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
            <span>1 esqueleto base + 6 módulos</span>
          </div>
        </div>

        {/* Collapsible Unified Control Bar below the canvas (0% viewport occlusion) */}
        <div className="border-t border-slate-200 bg-white">
          <div className="flex items-center justify-between px-4 py-2 bg-slate-50/70">
            <span className="text-xs font-medium text-slate-600">Controles de inspección</span>
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap"
              aria-expanded={dockOpen}
            >
              {dockOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {dockOpen ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {dockOpen && (
            <div className="p-3.5 space-y-2.5 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Cámaras de inspección">
                  {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => triggerPreset(key)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        preset === key
                          ? 'bg-[#0b5d3b] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {CAMERA_PRESETS[key].label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Posturas de prueba">
                  {(Object.keys(POSE_LABELS) as PoseMode[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPose(key)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        pose === key
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {POSE_LABELS[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Partes modulares">
                  {PART_LABELS.map((item) => {
                    const active = parts[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => togglePart(item.key)}
                        aria-pressed={active}
                        className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#0b5d3b]/40 bg-[#0b5d3b]/10 text-[#0b5d3b]'
                            : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSkeleton((v) => !v)}
                    aria-pressed={showSkeleton}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      showSkeleton
                        ? 'border-amber-700/40 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Esqueleto
                  </button>
                  <button
                    type="button"
                    onClick={() => setWireframe((v) => !v)}
                    aria-pressed={wireframe}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      wireframe
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Malla
                  </button>
                  <button
                    type="button"
                    onClick={resetAll}
                    aria-label="Restablecer escena"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reiniciar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Validación de escala</p>
          <p className="mt-1 font-medium text-slate-900">1 unidad = 1 metro</p>
          <p className="mt-1 text-xs text-slate-600">Barra de calibración lateral marcada a 0.5, 1.0, 1.5 y 1.80 m junto a balón tamaño 5 (0.22 m).</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Prueba de esqueleto modular</p>
          <p className="mt-1 font-medium text-slate-900">17 articulaciones / 16 huesos</p>
          <p className="mt-1 text-xs text-slate-600">Permite encender y apagar cabeza, pelo, camiseta, pantalón, medias y botines sin cambiar el rig.</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Próximo reemplazo en Unity</p>
          <p className="mt-1 font-medium text-slate-900">SCN_AssetValidation.unity</p>
          <p className="mt-1 text-xs text-slate-600">Generada desde <span className="font-mono text-[11px]">PANENKA 90 &gt; Validación</span> al abrir el proyecto en Unity 6 LTS.</p>
        </div>
      </div>
    </section>
  );
}
