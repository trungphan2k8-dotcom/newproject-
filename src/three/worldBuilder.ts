import * as THREE from 'three';
import {
  CHECKIN_SPOTS,
  ISLAND_COLLIDERS,
  LANTERN_GATES,
  type CheckInSpot,
  type GateDefinition,
} from '../game/rules';
import type { WorldMaterials } from './materials';
import { lakebedHeightAt } from './waterAndSky';

export interface FishingRig {
  group: THREE.Group;
  rodPivot: THREE.Group;
  rodTipLocal: THREE.Vector3;
  bobber: THREE.Mesh;
  line: THREE.Line;
}

export interface BoatRig {
  root: THREE.Group;
  hullTilt: THREE.Group;
  leftOarPivot: THREE.Group;
  rightOarPivot: THREE.Group;
  bowLanternSwing: THREE.Group;
  bowLight: THREE.PointLight;
  bowGlowSprite: THREE.Sprite;
  partnerOne: THREE.Group;
  partnerTwo: THREE.Group;
  partnerTwoVisibleGroup: THREE.Group;
  fishingRig: FishingRig;
  teaSet: THREE.Group;
  heartBurst: THREE.Points;
  heartBaseOffsets: Float32Array;
  wakeRings: Array<{ mesh: THREE.Mesh; age: number; maxAge: number; active: boolean }>;
  wakeSpawnTimer: number;
}

export interface GateVisual {
  def: GateDefinition;
  group: THREE.Group;
  petals: THREE.Mesh[];
  glowSprite: THREE.Sprite;
  completed: boolean;
}

export interface AmbientLantern {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  baseY: number;
  phase: number;
  rising: boolean;
  riseSpeed: number;
  driftX: number;
  driftZ: number;
}

export interface SwayCanopy {
  obj: THREE.Object3D;
  phase: number;
  amp: number;
}

export interface BirdVisual {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

export interface SwanVisual {
  group: THREE.Group;
  neck: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface LeapingFishVisual {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  phase: number;
  cycle: number;
}

export interface SwimmingFishVisual {
  group: THREE.Group;
  tailPivot: THREE.Group;
  centerX: number;
  centerZ: number;
  depth: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  figureEight: boolean;
}

export interface DuckVisual {
  group: THREE.Group;
  headGroup: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface ButterflyVisual {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  flapSpeed: number;
  phase: number;
}

export interface DragonflyVisual {
  group: THREE.Group;
  wingPairA: THREE.Mesh;
  wingPairB: THREE.Mesh;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface TurtleVisual {
  group: THREE.Group;
  head: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseHeading: number;
  phase: number;
}

export interface ShootingStarVisual {
  line: THREE.Line;
  active: boolean;
  age: number;
  duration: number;
  start: THREE.Vector3;
  vel: THREE.Vector3;
}

export interface WorldHandles {
  boat: BoatRig;
  gates: GateVisual[];
  ambientLanterns: AmbientLantern[];
  lanternLights: THREE.PointLight[];
  lanternGlowSprites: THREE.Sprite[];
  fireflies: THREE.Points;
  fireflyBasePositions: Float32Array;
  sakuraPetals: THREE.Points;
  sakuraBasePositions: Float32Array;
  lighthouseBeam: THREE.Group;
  waterfallMist: THREE.Points;
  waterfallBasePositions: Float32Array;
  birds: BirdVisual[];
  swans: SwanVisual[];
  leapingFish: LeapingFishVisual[];
  swimmingFish: SwimmingFishVisual[];
  ducks: DuckVisual[];
  butterflies: ButterflyVisual[];
  dragonflies: DragonflyVisual[];
  turtles: TurtleVisual[];
  shootingStars: ShootingStarVisual[];
  godRays: THREE.Group;
  godRayMaterials: THREE.MeshBasicMaterial[];
  windmillSails: THREE.Group | null;
  checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }>;
  swayFoliage: SwayCanopy[];
  dispose: () => void;
}

// Deterministic noise helpers for natural stratified fjord cliffs
function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function ridgedFbm3(x: number, y: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.0;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    let n = 1.0 - Math.abs(noise3(x * freq, y * freq, z * freq) * 2.0 - 1.0);
    n = n * n * weight;
    weight = Math.min(1.0, Math.max(0.2, n * 1.6));
    sum += n * amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return sum;
}

function applyCliffVertexColors(geo: THREE.BufferGeometry, seedOffset: number): void {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);

  const wetRock = new THREE.Color('#30363e');
  const drySlate = new THREE.Color('#83868b');
  const warmFace = new THREE.Color('#96887b');
  const deepMoss = new THREE.Color('#3f5836');
  const lushMoss = new THREE.Color('#567243');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = Math.max(0, norm.getY(i));

    const micro = noise3(x * 0.22 + seedOffset, y * 0.28, z * 0.22 - seedOffset);
    const strata = 0.5 + 0.5 * Math.sin(y * 1.1 + micro * 3.2);

    c.copy(drySlate).lerp(warmFace, strata * 0.45 + micro * 0.25);

    const mossMask = THREE.MathUtils.smoothstep(ny, 0.48, 0.8) * THREE.MathUtils.smoothstep(y, 1.1, 3.4);
    const mossTone = deepMoss.clone().lerp(lushMoss, micro);
    c.lerp(mossTone, mossMask * 0.88);

    const wetMask = 1.0 - THREE.MathUtils.smoothstep(y, -0.35, 1.75);
    c.lerp(wetRock, wetMask * 0.8);

    const shade = 0.82 + micro * 0.34;
    colors[i * 3] = Math.min(1, c.r * shade);
    colors[i * 3 + 1] = Math.min(1, c.g * shade);
    colors[i * 3 + 2] = Math.min(1, c.b * shade);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function createCurvedBoughGeometry(
  width: number,
  height: number,
  archDepth: number,
  pivotY: number,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 3, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    // Natural graceful outward dome/cup curvature so foliage looks volumetric from every angle!
    const zCurve = -(nx * nx) * archDepth * 0.7 - (ny * ny) * archDepth * 0.45;
    pos.setZ(i, zCurve);
    pos.setY(i, y + pivotY);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBranchingTrunkGeometry(): THREE.BufferGeometry {
  // Organic gently twisted trunk geometry with deep anchored root flare (zero floating trunks on slopes!)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.6, 0),
    new THREE.Vector3(0.08, -0.2, 0.04),
    new THREE.Vector3(0.2, 1.0, 0.08),
    new THREE.Vector3(0.32, 2.25, -0.14),
    new THREE.Vector3(0.16, 3.65, -0.06),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, 0.24, 7, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, (y + 1.6) / 5.25));
    // Strong root flare anchored deep below base, graceful taper toward upper crown!
    const taper = t < 0.32 ? 1.5 - t * 1.4 : 1.05 - (t - 0.32) * 0.82;
    const center = curve.getPoint(Math.min(1, Math.max(0, t)));
    pos.setX(i, center.x + (pos.getX(i) - center.x) * taper);
    pos.setZ(i, center.z + (pos.getZ(i) - center.z) * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

function createForkedLimbGeometry(
  endX: number,
  endY: number,
  endZ: number,
  radius: number,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 2.0, -0.08),
    new THREE.Vector3(endX * 0.55, 2.0 + (endY - 2.0) * 0.65, endZ * 0.55),
    new THREE.Vector3(endX, endY, endZ),
  ]);
  const geo = new THREE.TubeGeometry(curve, 5, radius, 6, false);
  return geo;
}

function buildCurvedHullGeometry(): THREE.BufferGeometry {
  const sections = 24;
  const rings = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= sections; i++) {
    const t = i / sections;
    const z = -2.55 + t * 5.05;
    // Graceful luxury sampan/gondola beam profile: sharp bow, wide stable belly, gently tapered solid stern
    const bowFactor = Math.sin(Math.min(1, t * 1.28) * Math.PI * 0.5);
    const sternFactor = Math.pow(Math.sin(Math.min(1, (1 - t) * 1.85) * Math.PI * 0.5), 0.72);
    const widthProfile = Math.min(bowFactor, 0.44 + 0.56 * sternFactor);
    const halfW = 0.045 + widthProfile * 1.02;
    const sheerY = 0.48 + Math.pow(Math.abs(t - 0.52) * 2, 2.0) * 0.36;
    const keelY = -0.22 + Math.pow(Math.abs(t - 0.5) * 2, 2.35) * 0.16;

    for (let j = 0; j <= rings; j++) {
      const s = j / rings;
      const angle = (s - 0.5) * Math.PI;
      const flare = 1.0 + Math.pow(Math.abs(Math.sin(angle)), 2.8) * 0.12;
      const x = Math.sin(angle) * halfW * flare;
      // Rich curved tumblehome/bilge shape
      const y = keelY + Math.pow(1 - Math.cos(angle), 0.88) * (sheerY - keelY);
      positions.push(x, y, z);
      uvs.push(t * 2.8, s);
    }
  }

  const stride = rings + 1;
  for (let i = 0; i < sections; i++) {
    for (let j = 0; j < rings; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a soft, warm, harmonious anime-cinematic painted face texture
 * so character portraits look expressive and gentle from First-Person and Orbit angles.
 */
function createHarmoniousFaceTexture(style: 'male' | 'female'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base warm sunlit skin tone with gentle jawline shading
    const skinGrad = ctx.createRadialGradient(256, 232, 30, 256, 256, 260);
    skinGrad.addColorStop(0.0, '#f8dfc9');
    skinGrad.addColorStop(0.62, '#efcfb2');
    skinGrad.addColorStop(1.0, '#dfa98c');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle soft rose-peach blush on both cheeks
    const blushColor = style === 'female' ? 'rgba(232, 134, 132, 0.34)' : 'rgba(222, 140, 128, 0.22)';
    for (const bx of [156, 356]) {
      const blush = ctx.createRadialGradient(bx, 300, 6, bx, 300, 64);
      blush.addColorStop(0, blushColor);
      blush.addColorStop(1, 'rgba(232, 134, 132, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.ellipse(bx, 300, 62, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle arched eyebrows
    ctx.strokeStyle = style === 'female' ? '#4a3128' : '#3a2821';
    ctx.lineWidth = style === 'female' ? 9 : 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(132, 200);
    ctx.quadraticCurveTo(176, style === 'female' ? 176 : 184, 218, 198);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(294, 198);
    ctx.quadraticCurveTo(336, style === 'female' ? 176 : 184, 380, 200);
    ctx.stroke();

    // Expressive almond eyes with soft upper lashes, warm amber-brown irises, and dual catchlights
    for (const ex of [176, 336]) {
      const eyeW = style === 'female' ? 40 : 35;
      const eyeH = style === 'female' ? 28 : 22;

      // Soft sclera
      ctx.fillStyle = '#fbf6f0';
      ctx.beginPath();
      ctx.ellipse(ex, 250, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm chestnut iris gradient
      const irisGrad = ctx.createRadialGradient(ex, 246, 4, ex, 250, eyeH * 0.96);
      irisGrad.addColorStop(0, '#6e4532');
      irisGrad.addColorStop(0.55, '#3b241d');
      irisGrad.addColorStop(1, '#201310');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(ex, 250, eyeH * 0.85, eyeH * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#140c0a';
      ctx.beginPath();
      ctx.arc(ex, 250, eyeH * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Dual warm sunset catchlights
      ctx.fillStyle = '#fff9ef';
      ctx.beginPath();
      ctx.arc(ex - 9, 240, style === 'female' ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 180, 0.88)';
      ctx.beginPath();
      ctx.arc(ex + 8, 259, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Crisp curved upper lash line
      ctx.strokeStyle = '#241612';
      ctx.lineWidth = style === 'female' ? 11 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - eyeW - 2, 246);
      ctx.quadraticCurveTo(ex, 250 - eyeH - 8, ex + eyeW + 2, 246);
      ctx.stroke();

      // Subtle delicate lower lash shadow
      ctx.strokeStyle = 'rgba(130, 82, 68, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.65, 250 + eyeH + 2);
      ctx.quadraticCurveTo(ex, 250 + eyeH + 7, ex + eyeW * 0.65, 250 + eyeH + 2);
      ctx.stroke();
    }

    // Subtle soft nose shadow dot
    ctx.fillStyle = 'rgba(182, 118, 92, 0.48)';
    ctx.beginPath();
    ctx.ellipse(256, 308, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle warm smile with natural lip tint
    ctx.fillStyle = style === 'female' ? 'rgba(208, 108, 108, 0.42)' : 'rgba(182, 112, 102, 0.25)';
    ctx.beginPath();
    ctx.ellipse(256, 360, style === 'female' ? 36 : 32, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = style === 'female' ? '#a64d4e' : '#8d534a';
    ctx.lineWidth = style === 'female' ? 6.5 : 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(214, 355);
    ctx.quadraticCurveTo(256, 381, 298, 355);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPersonRig(
  mats: WorldMaterials,
  coatMat: THREE.Material,
  scarfMat: THREE.Material,
  hairStyle: 'long' | 'short',
  leanX: number,
): THREE.Group {
  const group = new THREE.Group();

  const coatProfile = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.23, 0.16),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.175, 0.48),
    new THREE.Vector2(0.205, 0.61),
    new THREE.Vector2(0.14, 0.68),
    new THREE.Vector2(0.065, 0.71),
    new THREE.Vector2(0.0, 0.71),
  ];
  const torsoGeo = new THREE.LatheGeometry(coatProfile, 16);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.position.set(0, 0.0, 0.02);
  torso.rotation.z = leanX;
  torso.castShadow = true;
  group.add(torso);

  const lapGeo = new THREE.CapsuleGeometry(0.155, 0.19, 6, 12);
  lapGeo.rotateX(Math.PI / 2);
  const lap = new THREE.Mesh(lapGeo, coatMat);
  lap.scale.set(1.32, 0.56, 1.05);
  lap.position.set(0, 0.1, -0.14);
  lap.castShadow = true;
  group.add(lap);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.04, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2 + 0.14;
  scarf.position.set(-leanX * 0.18, 0.68, 0.01);
  scarf.scale.set(1.08, 0.94, 0.85);
  group.add(scarf);

  const shawlRim = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.025, 6, 14, Math.PI * 1.15), scarfMat);
  shawlRim.rotation.x = Math.PI / 2 + 0.25;
  shawlRim.rotation.z = -Math.PI * 0.08;
  shawlRim.position.set(-leanX * 0.16, 0.64, -0.02);
  group.add(shawlRim);

  const headGroup = new THREE.Group();
  headGroup.position.set(-leanX * 0.38, 0.72, 0.015);
  headGroup.rotation.z = leanX * 1.45;
  group.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.11, 10), mats.skinWarm);
  neck.position.set(0, 0.02, 0);
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.114, 20, 18), mats.skinWarm);
  head.scale.set(0.92, 1.08, 0.98);
  head.position.set(0, 0.145, 0.0);
  head.castShadow = true;
  headGroup.add(head);

  // Expressive harmonious curved face plate oriented strictly forward (-Z) with zero UV distortion
  const faceTex = createHarmoniousFaceTexture(hairStyle === 'long' ? 'female' : 'male');
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const faceShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.1155, 20, 16, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.24, Math.PI * 0.5),
    faceMat,
  );
  // Rotate shell so the centered UV patch points directly toward bow (-Z)
  faceShell.rotation.y = Math.PI;
  faceShell.scale.set(0.925, 1.08, 0.985);
  faceShell.position.set(0, 0.145, -0.002);
  headGroup.add(faceShell);

  // Sculpted delicate nose bridge & warm ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.036, 7), mats.skinWarm);
  nose.rotation.x = -Math.PI * 0.36;
  nose.position.set(0, 0.132, -0.113);
  headGroup.add(nose);

  for (const es of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.skinWarm);
    ear.scale.set(0.48, 1.15, 0.72);
    ear.position.set(es * 0.104, 0.142, 0.0);
    headGroup.add(ear);
  }

  // Soft glossy crown hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.123, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.hairDark,
  );
  hairCap.scale.set(0.95, 1.06, 1.03);
  hairCap.position.set(0, 0.165, 0.018);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  // Layered side-swept bangs framing forehead harmoniously
  const bangConfigs = hairStyle === 'long'
    ? [
        [-0.055, 0.205, -0.095, 0.032, 0.08, 0.25],
        [-0.012, 0.212, -0.105, 0.028, 0.075, 0.05],
        [0.042, 0.208, -0.098, 0.032, 0.08, -0.22],
      ]
    : [
        [-0.048, 0.208, -0.096, 0.034, 0.072, 0.28],
        [0.008, 0.214, -0.104, 0.036, 0.068, -0.1],
        [0.055, 0.204, -0.092, 0.032, 0.072, -0.26],
      ];
  for (const [bx, by, bz, br, bl, rz] of bangConfigs) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(br * 0.65, bl * 0.55, 4, 8), mats.hairDark);
    strand.position.set(bx, by, bz);
    strand.rotation.set(0.32, 0, rz);
    headGroup.add(strand);
  }

  if (hairStyle === 'long') {
    const hairBackProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.102, 0.02),
      new THREE.Vector2(0.132, 0.12),
      new THREE.Vector2(0.125, 0.24),
      new THREE.Vector2(0.112, 0.31),
      new THREE.Vector2(0.0, 0.34),
    ];
    const longHair = new THREE.Mesh(new THREE.LatheGeometry(hairBackProfile, 16), mats.hairDark);
    longHair.scale.set(1.08, 1.02, 0.58);
    longHair.position.set(0, -0.14, 0.088);
    longHair.rotation.x = -0.12;
    headGroup.add(longHair);

    // Side face-framing locks
    for (const s of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.18, 4, 8), mats.hairDark);
      lock.position.set(s * 0.095, 0.085, -0.045);
      lock.rotation.z = s * 0.1;
      headGroup.add(lock);
    }

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), mats.hairDark);
    bun.position.set(0, 0.14, 0.135);
    headGroup.add(bun);

    // Delicate gold-and-sakura hairpin ornament on right side
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), mats.lotusPetal);
    pin.position.set(0.072, 0.195, -0.075);
    headGroup.add(pin);
    const pinBead = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), mats.brass);
    pinBead.position.set(0.072, 0.195, -0.092);
    headGroup.add(pinBead);
  } else {
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), mats.hairDark);
    backHair.scale.set(0.95, 0.88, 0.78);
    backHair.position.set(0, 0.122, 0.052);
    headGroup.add(backHair);
  }

  for (const side of [-1, 1]) {
    const reachZ = hairStyle === 'short' ? -0.34 : -0.26;
    const shoulderPos = new THREE.Vector3(side * 0.18 - leanX * 0.2, 0.59, 0.01);
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), coatMat);
    shoulderCap.position.copy(shoulderPos);
    shoulderCap.castShadow = true;
    group.add(shoulderCap);

    const armCurve = new THREE.CatmullRomCurve3([
      shoulderPos,
      new THREE.Vector3(side * 0.25, 0.44, -0.07),
      new THREE.Vector3(side * (hairStyle === 'short' ? 0.28 : 0.14), 0.32, reachZ),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.044, 8, false), coatMat);
    arm.castShadow = true;
    group.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.skinWarm);
    hand.position.set(side * (hairStyle === 'short' ? 0.28 : 0.14), 0.32, reachZ);
    group.add(hand);
  }

  return group;
}

function buildFestoonString(
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  bulbCount: number,
  mats: WorldMaterials,
  parent: THREE.Object3D,
  lanternGlowSprites: THREE.Sprite[],
): void {
  const mid = start.clone().lerp(end, 0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.016, 5, false), mats.wroughtIron);
  parent.add(wire);

  const bulbGeo = new THREE.SphereGeometry(0.058, 7, 6);
  for (let i = 1; i <= bulbCount; i++) {
    const t = i / (bulbCount + 1);
    const pt = curve.getPoint(t);
    const bulb = new THREE.Mesh(bulbGeo, mats.lanternFlame);
    bulb.position.set(pt.x, pt.y - 0.06, pt.z);
    parent.add(bulb);

    if (i % 2 === 1) {
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.softGlowTex,
          color: 0xffc87e,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.scale.set(0.85, 0.85, 1);
      glow.position.copy(bulb.position);
      parent.add(glow);
      lanternGlowSprites.push(glow);
    }
  }
}

function buildRowboat(mats: WorldMaterials, scene: THREE.Scene): BoatRig {
  const root = new THREE.Group();
  root.position.set(0, 0.05, 14);

  const hullTilt = new THREE.Group();
  root.add(hullTilt);

  const hullGeo = buildCurvedHullGeometry();
  const hullMat = mats.cedarWood.clone();
  hullMat.side = THREE.DoubleSide;
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  hullTilt.add(hull);

  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 2.8), mats.cedarDark);
    plank.position.set(p * 0.145, 0.04, 0.14);
    plank.receiveShadow = true;
    hullTilt.add(plank);
  }

  for (let i = -3; i <= 3; i++) {
    const widthScale = 0.84 - Math.abs(i) * 0.085;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(widthScale, 0.026, 6, 18, Math.PI), mats.cedarDark);
    rib.position.set(0, 0.41, i * 0.54);
    rib.rotation.z = Math.PI;
    rib.scale.set(1, 0.62, 1);
    hullTilt.add(rib);
  }

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.86, -2.55),
      new THREE.Vector3(side * 0.76, 0.58, -1.42),
      new THREE.Vector3(side * 1.06, 0.49, 0),
      new THREE.Vector3(side * 0.94, 0.55, 1.48),
      new THREE.Vector3(side * 0.48, 0.74, 2.38),
      new THREE.Vector3(0, 0.8, 2.5),
    ]);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.054, 8, false), mats.cedarDark);
    rail.castShadow = true;
    hullTilt.add(rail);

    const brassInlay = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.017, 6, false), mats.brass);
    brassInlay.position.set(side * 0.046, -0.012, 0);
    hullTilt.add(brassInlay);

    // Lower hull waterline brass accent strip
    const waterTrim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, -2.32),
      new THREE.Vector3(side * 0.7, 0.24, -1.2),
      new THREE.Vector3(side * 0.96, 0.19, 0),
      new THREE.Vector3(side * 0.82, 0.23, 1.32),
      new THREE.Vector3(0, 0.38, 2.34),
    ]);
    hullTilt.add(new THREE.Mesh(new THREE.TubeGeometry(waterTrim, 22, 0.012, 5, false), mats.brass));
  }

  // Solid raised bow foredeck & curved solid stern quarter-deck + transom cap (zero hollow rear gap!)
  const foredeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.74, 0.08, 3), mats.cedarDark);
  foredeck.position.set(0, 0.6, -1.78);
  foredeck.rotation.y = Math.PI;
  foredeck.receiveShadow = true;
  hullTilt.add(foredeck);

  const sternDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.44, 0.12, 16), mats.cedarDark);
  sternDeck.scale.set(1.02, 1, 0.68);
  sternDeck.position.set(0, 0.56, 2.04);
  sternDeck.receiveShadow = true;
  hullTilt.add(sternDeck);

  const sternTransom = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 0.08), mats.cedarWood);
  sternTransom.position.set(0, 0.36, 2.38);
  sternTransom.rotation.x = 0.2;
  sternTransom.castShadow = true;
  hullTilt.add(sternTransom);

  const sternBrassRail = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 6, 16, Math.PI), mats.brass);
  sternBrassRail.position.set(0, 0.76, 2.38);
  sternBrassRail.rotation.x = 0.25;
  hullTilt.add(sternBrassRail);

  // Sculpted lotus/brass prow finial
  const prowBand = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 10), mats.brass);
  prowBand.position.set(0, 0.94, -2.52);
  prowBand.rotation.x = -0.34;
  hullTilt.add(prowBand);

  const prowFinial = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), mats.brass);
  prowFinial.position.set(0, 1.13, -2.6);
  hullTilt.add(prowFinial);

  const ropeCoil = new THREE.Group();
  ropeCoil.position.set(0.18, 0.65, -1.62);
  for (let r = 0; r < 3; r++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11 + r * 0.032, 0.018, 6, 18), mats.ropeMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = r * 0.012;
    ropeCoil.add(loop);
  }
  hullTilt.add(ropeCoil);

  for (const side of [-1, 1]) {
    const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.16), mats.brass);
    cleat.position.set(side * 0.44, 0.61, -1.72);
    hullTilt.add(cleat);
  }

  const addSeatWithCushion = (z: number, width: number, hasCushion: boolean) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(width, 0.075, 0.44), mats.cedarWood);
    bench.position.set(0, 0.34, z);
    bench.castShadow = true;
    hullTilt.add(bench);

    if (hasCushion) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.085, 0.39), mats.fabricCream);
      cushion.position.set(0, 0.405, z);
      cushion.receiveShadow = true;
      hullTilt.add(cushion);
    }
  };

  addSeatWithCushion(-0.92, 1.24, true);
  addSeatWithCushion(0.28, 1.72, true);
  addSeatWithCushion(1.38, 1.48, true);

  // Plush burgundy & cream velvet throw pillows for a cozy luxury sanctuary feel
  const pillow1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 6, 10), mats.coatBurgundy);
  pillow1.rotation.z = Math.PI / 2;
  pillow1.rotation.y = 0.28;
  pillow1.position.set(-0.48, 0.51, 0.42);
  hullTilt.add(pillow1);

  const pillow2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 6, 10), mats.coatCamel);
  pillow2.rotation.z = Math.PI / 2;
  pillow2.rotation.y = -0.32;
  pillow2.position.set(0.5, 0.5, 0.42);
  hullTilt.add(pillow2);

  const blanket = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.34, 6, 10), mats.coatBurgundy);
  blanket.rotation.z = Math.PI / 2;
  blanket.rotation.y = 0.22;
  blanket.scale.set(0.8, 1, 1.25);
  blanket.position.set(-0.22, 0.48, -0.92);
  hullTilt.add(blanket);

  const vaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.088, 0.08),
    new THREE.Vector2(0.076, 0.17),
    new THREE.Vector2(0.044, 0.23),
    new THREE.Vector2(0.052, 0.26),
  ];
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vaseProfile, 12), mats.fabricCream);
  vase.position.set(0.29, 0.42, -0.86);
  hullTilt.add(vase);

  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), mats.lotusPetal);
    petal.scale.set(0.65, 1.3, 0.35);
    petal.position.set(0.29 + Math.cos(pa) * 0.035, 0.72, -0.86 + Math.sin(pa) * 0.035);
    petal.rotation.y = -pa;
    petal.rotation.x = 0.45;
    hullTilt.add(petal);
  }

  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.09, 0.72, -2.14),
    new THREE.Vector3(0.11, 1.15, -2.38),
    new THREE.Vector3(0.04, 1.36, -2.68),
    new THREE.Vector3(0, 1.28, -2.86),
  ]);
  const hookPole = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.019, 8, false), mats.wroughtIron);
  hookPole.castShadow = true;
  hullTilt.add(hookPole);

  const bowLanternSwing = new THREE.Group();
  bowLanternSwing.position.set(0, 1.28, -2.86);
  hullTilt.add(bowLanternSwing);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), mats.brass);
  chain.position.y = -0.08;
  bowLanternSwing.add(chain);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.11, 8), mats.wroughtIron);
  lanternCap.position.y = -0.2;
  bowLanternSwing.add(lanternCap);

  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.24, 8), mats.lanternGlass);
  lanternGlass.position.y = -0.37;
  lanternGlass.renderOrder = 2;
  bowLanternSwing.add(lanternGlass);

  for (let m = 0; m < 4; m++) {
    const ma = (m / 4) * Math.PI * 2 + Math.PI / 4;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.25, 5), mats.wroughtIron);
    rib.position.set(Math.cos(ma) * 0.105, -0.37, Math.sin(ma) * 0.105);
    bowLanternSwing.add(rib);
  }

  const lanternCore = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), mats.lanternFlame);
  lanternCore.position.y = -0.39;
  bowLanternSwing.add(lanternCore);

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.088, 0.048, 8), mats.wroughtIron);
  lanternBase.position.y = -0.5;
  bowLanternSwing.add(lanternBase);

  const bowLight = new THREE.PointLight(0xffb563, 4.6, 17, 1.55);
  bowLight.position.set(0, -0.38, 0);
  bowLanternSwing.add(bowLight);

  const bowGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffc67d,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  bowGlowSprite.scale.set(1.45, 1.45, 1);
  bowGlowSprite.position.set(0, -0.38, 0);
  bowLanternSwing.add(bowGlowSprite);

  const makeOar = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.96, 0.52, 0.12);

    const oarlock = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.015, 6, 12), mats.brass);
    oarlock.rotation.y = Math.PI / 2;
    pivot.add(oarlock);

    const arm = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 2.55, 10), mats.cedarWood);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(side * 0.92, -0.18, 0);
    shaft.rotation.y = side * -0.12;
    shaft.castShadow = true;
    arm.add(shaft);

    const leatherCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 10), mats.coatBurgundy);
    leatherCollar.rotation.z = Math.PI / 2;
    leatherCollar.position.set(side * 0.02, -0.04, 0);
    arm.add(leatherCollar);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.26, 8), mats.cedarDark);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(side * -0.26, -0.11, 0);
    arm.add(grip);

    const bladeGeo = new THREE.CylinderGeometry(0.095, 0.06, 0.78, 8);
    bladeGeo.rotateZ(Math.PI / 2);
    bladeGeo.scale(1.0, 0.22, 1.0);
    const blade = new THREE.Mesh(bladeGeo, mats.cedarDark);
    blade.position.set(side * 2.16, -0.3, 0.12);
    blade.rotation.x = 0.28;
    blade.castShadow = true;
    arm.add(blade);

    arm.rotation.z = side * -0.18;
    pivot.add(arm);
    return pivot;
  };

  const leftOarPivot = makeOar(-1);
  const rightOarPivot = makeOar(1);
  hullTilt.add(leftOarPivot);
  hullTilt.add(rightOarPivot);

  const partnerOne = createPersonRig(mats, mats.coatSlate, mats.coatCamel, 'short', -0.045);
  partnerOne.position.set(-0.24, 0.36, 0.34);
  hullTilt.add(partnerOne);

  const partnerTwoVisibleGroup = new THREE.Group();
  const partnerTwo = createPersonRig(mats, mats.coatCamel, mats.coatBurgundy, 'long', 0.075);
  partnerTwo.position.set(0.24, 0.36, 0.36);
  partnerTwoVisibleGroup.add(partnerTwo);
  partnerTwoVisibleGroup.visible = false;
  hullTilt.add(partnerTwoVisibleGroup);

  // 3D Bamboo Fishing Rig (pivots from starboard side when fishing is active)
  const fishingGroup = new THREE.Group();
  fishingGroup.visible = false;
  const rodPivot = new THREE.Group();
  rodPivot.position.set(0.55, 0.72, -0.05);
  rodPivot.rotation.set(0.45, -0.35, -0.2);

  const rodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.42, 0.55, -0.75),
    new THREE.Vector3(0.75, 0.92, -1.55),
    new THREE.Vector3(0.95, 1.05, -2.35),
  ]);
  const rodMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rodCurve, 18, 0.022, 6, false),
    mats.cedarDark,
  );
  rodMesh.castShadow = true;
  rodPivot.add(rodMesh);

  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 10), mats.brass);
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0.14, 0.16, -0.28);
  rodPivot.add(reel);

  fishingGroup.add(rodPivot);
  hullTilt.add(fishingGroup);

  const rodTipLocal = new THREE.Vector3(0.95, 1.05, -2.35);

  // Floating red/cream bobber in world space
  const bobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#e05348', roughness: 0.35, metalness: 0.08 }),
  );
  const bobberCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: '#f7f1e3', roughness: 0.4 }),
  );
  bobberCap.position.y = 0.03;
  bobber.add(bobberCap);
  const bobberTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.018, 0.24, 6),
    new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
  );
  bobberTip.position.y = 0.14;
  bobber.add(bobberTip);
  bobber.visible = false;
  scene.add(bobber);

  // Dynamic 12-segment catenary fishing line in world space
  const linePositions = new Float32Array(12 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xf4ecdc,
    transparent: true,
    opacity: 0.72,
  });
  const fishingLine = new THREE.Line(lineGeo, lineMat);
  fishingLine.visible = false;
  fishingLine.frustumCulled = false;
  scene.add(fishingLine);

  const fishingRig: FishingRig = {
    group: fishingGroup,
    rodPivot,
    rodTipLocal,
    bobber,
    line: fishingLine,
  };

  // Cozy Lotus Tea Set on foreground bench (shown during tea_toast activity)
  const teaSet = new THREE.Group();
  teaSet.position.set(0, 0.44, -0.35);
  teaSet.visible = false;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.34), mats.cedarDark);
  tray.castShadow = true;
  teaSet.add(tray);
  const teapot = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 8),
    mats.fabricCream,
  );
  teapot.scale.set(1, 0.8, 1);
  teapot.position.set(0, 0.08, 0);
  teaSet.add(teapot);
  const potLid = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mats.brass);
  potLid.position.set(0, 0.155, 0);
  teaSet.add(potLid);
  const potSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.085, 6), mats.fabricCream);
  potSpout.rotation.z = -0.75;
  potSpout.position.set(0.095, 0.095, 0);
  teaSet.add(potSpout);
  [-0.17, 0.17].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.055, 10), mats.fabricCream);
    cup.position.set(cx, 0.045, 0.06);
    teaSet.add(cup);
    const teaLiquid = new THREE.Mesh(
      new THREE.CircleGeometry(0.032, 10),
      new THREE.MeshBasicMaterial({ color: '#e6b267' }),
    );
    teaLiquid.rotation.x = -Math.PI / 2;
    teaLiquid.position.set(cx, 0.073, 0.06);
    teaSet.add(teaLiquid);
  });
  const teaLight = new THREE.PointLight(0xffcb78, 1.4, 3.6, 1.6);
  teaLight.position.set(0, 0.3, 0);
  teaSet.add(teaLight);
  hullTilt.add(teaSet);

  // Soft rose-gold romantic sparkle / heart burst around the boat
  const hbCount = 42;
  const hbPos = new Float32Array(hbCount * 3);
  const heartBaseOffsets = new Float32Array(hbCount * 3);
  for (let i = 0; i < hbCount; i++) {
    const a = (i / hbCount) * Math.PI * 2;
    const r = 0.65 + (i % 5) * 0.24;
    heartBaseOffsets[i * 3] = Math.cos(a) * r;
    heartBaseOffsets[i * 3 + 1] = (i % 7) * 0.28 + 0.4;
    heartBaseOffsets[i * 3 + 2] = Math.sin(a) * r * 1.4;
    hbPos[i * 3] = heartBaseOffsets[i * 3];
    hbPos[i * 3 + 1] = heartBaseOffsets[i * 3 + 1];
    hbPos[i * 3 + 2] = heartBaseOffsets[i * 3 + 2];
  }
  const hbGeo = new THREE.BufferGeometry();
  hbGeo.setAttribute('position', new THREE.BufferAttribute(hbPos, 3));
  const hbMat = new THREE.PointsMaterial({
    size: 0.32,
    map: mats.softGlowTex,
    color: 0xffb3a2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const heartBurst = new THREE.Points(hbGeo, hbMat);
  hullTilt.add(heartBurst);

  const wakeMat = new THREE.MeshBasicMaterial({
    map: mats.wakeRingTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wakeRings: BoatRig['wakeRings'] = [];
  for (let i = 0; i < 8; i++) {
    const ringGeo = new THREE.PlaneGeometry(3.4, 3.4);
    ringGeo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(ringGeo, wakeMat.clone());
    mesh.position.set(0, 0.03, 14);
    mesh.visible = false;
    scene.add(mesh);
    wakeRings.push({ mesh, age: 0, maxAge: 2.5, active: false });
  }

  scene.add(root);

  return {
    root,
    hullTilt,
    leftOarPivot,
    rightOarPivot,
    bowLanternSwing,
    bowLight,
    bowGlowSprite,
    partnerOne,
    partnerTwo,
    partnerTwoVisibleGroup,
    fishingRig,
    teaSet,
    heartBurst,
    heartBaseOffsets,
    wakeRings,
    wakeSpawnTimer: 0,
  };
}

function buildStoneArchBridge(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): void {
  const bridge = new THREE.Group();
  bridge.position.set(0, 0, -24);

  const darkVaultMat = mats.stoneBridge.clone();
  darkVaultMat.color.setHex(0x635d58);

  const wetBaseMat = mats.stoneBridge.clone();
  wetBaseMat.color.setHex(0x4a4946);
  wetBaseMat.roughness = 0.56;

  for (const side of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.65, 5.2, 12), mats.stoneBridge);
    pier.position.set(side * 11.4, 2.1, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    bridge.add(pier);

    const wetBase = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 4.05, 1.35, 12), wetBaseMat);
    wetBase.position.set(side * 11.4, 0.25, 0);
    bridge.add(wetBase);

    for (const fz of [-1, 1]) {
      const cutwater = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 4.2, 6), mats.stoneBridge);
      cutwater.position.set(side * 10.6, 1.75, fz * 2.15);
      cutwater.scale.set(1.0, 1.0, 0.72);
      bridge.add(cutwater);
    }

    const wing = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.4, 3.7), mats.stoneBridge);
    wing.position.set(side * 17.4, 1.3, 0);
    wing.rotation.z = side * -0.15;
    wing.castShadow = true;
    wing.receiveShadow = true;
    bridge.add(wing);
  }

  const archSpan = 19.6;
  const segments = 24;
  const deckY = 7.05;
  const vaultGeo = new THREE.BoxGeometry(1.18, 0.65, 3.55);
  const voussoirGeo = new THREE.BoxGeometry(0.96, 1.06, 0.52);

  const postPositionsNorth: THREE.Vector3[] = [];
  const postPositionsSouth: THREE.Vector3[] = [];

  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-archSpan / 2 - 0.6, deckY);
  spandrelShape.lineTo(archSpan / 2 + 0.6, deckY);
  spandrelShape.lineTo(archSpan / 2 + 0.6, 1.4);
  for (let i = segments; i >= 0; i--) {
    const t = i / segments;
    const x = -archSpan / 2 + t * archSpan;
    const norm = (t - 0.5) * 2;
    const y = 1.6 + (1 - norm * norm) * 4.88;
    spandrelShape.lineTo(x, y);
  }
  spandrelShape.closePath();

  const spandrelGeo = new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 3.36,
    bevelEnabled: false,
    curveSegments: 1,
  });
  spandrelGeo.translate(0, 0, -1.68);
  const spPos = spandrelGeo.attributes.position;
  const spUv = spandrelGeo.attributes.uv;
  const spNorm = spandrelGeo.attributes.normal;
  for (let i = 0; i < spPos.count; i++) {
    const nx = Math.abs(spNorm.getX(i));
    const ny = Math.abs(spNorm.getY(i));
    const px = spPos.getX(i);
    const py = spPos.getY(i);
    const pz = spPos.getZ(i);
    if (ny > 0.6) spUv.setXY(i, px * 0.14, pz * 0.14);
    else if (nx > 0.6) spUv.setXY(i, pz * 0.14, py * 0.16);
    else spUv.setXY(i, px * 0.14, py * 0.16);
  }
  const spandrelMesh = new THREE.Mesh(spandrelGeo, mats.stoneBridge);
  spandrelMesh.castShadow = true;
  spandrelMesh.receiveShadow = true;
  bridge.add(spandrelMesh);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = -archSpan / 2 + t * archSpan;
    const norm = (t - 0.5) * 2;
    const y = 1.6 + (1 - norm * norm) * 4.88;
    const slope = (-2 * norm * 4.88) / (archSpan / 2);
    const angle = Math.atan(slope);

    const vault = new THREE.Mesh(vaultGeo, darkVaultMat);
    vault.position.set(x, y - 0.14, 0);
    vault.rotation.z = angle;
    vault.receiveShadow = true;
    bridge.add(vault);

    const isKeystone = i === Math.floor(segments / 2);
    for (const faceZ of [-1.92, 1.92]) {
      const vBlock = new THREE.Mesh(voussoirGeo, mats.stoneBridge);
      vBlock.position.set(x, y + (isKeystone ? 0.12 : 0), faceZ);
      vBlock.rotation.z = angle;
      if (isKeystone) vBlock.scale.set(1.28, 1.48, 1.38);
      vBlock.castShadow = true;
      vBlock.receiveShadow = true;
      bridge.add(vBlock);
    }

    for (const faceZ of [-1.72, 1.72]) {
      const baseCurb = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 0.34), mats.stoneBridge);
      baseCurb.position.set(x, deckY + 0.22, faceZ);
      bridge.add(baseCurb);

      const handrail = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.38), mats.stoneBridge);
      handrail.position.set(x, deckY + 0.96, faceZ);
      handrail.castShadow = true;
      bridge.add(handrail);

      if (i % 4 === 0 || i === segments) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.18, 0.46), mats.stoneBridge);
        post.position.set(x, deckY + 0.65, faceZ);
        post.castShadow = true;
        bridge.add(post);

        const capStone = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), mats.stoneBridge);
        capStone.position.set(x, deckY + 1.28, faceZ);
        bridge.add(capStone);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mats.brass);
        finial.position.set(x, deckY + 1.44, faceZ);
        bridge.add(finial);

        if (faceZ > 0) postPositionsSouth.push(new THREE.Vector3(x, deckY + 1.45, faceZ));
        else postPositionsNorth.push(new THREE.Vector3(x, deckY + 1.45, faceZ));

        if (i === 4 || i === 12 || i === 20) {
          const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.95, 6), mats.wroughtIron);
          lampPole.position.set(x, deckY + 1.82, faceZ);
          bridge.add(lampPole);

          const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 6), mats.lanternPaper);
          lantern.position.set(x, deckY + 2.34, faceZ);
          bridge.add(lantern);

          const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 6), mats.wroughtIron);
          lCap.position.set(x, deckY + 2.57, faceZ);
          bridge.add(lCap);

          const glow = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: mats.softGlowTex,
              color: 0xffb96b,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            }),
          );
          glow.scale.set(2.5, 2.5, 1);
          glow.position.set(x, deckY + 2.34, faceZ);
          bridge.add(glow);
          lanternGlowSprites.push(glow);
        }
      } else {
        for (const subX of [-0.26, 0.26]) {
          const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.62, 6), mats.stoneBridge);
          bal.position.set(x + subX, deckY + 0.59, faceZ);
          bridge.add(bal);
        }
      }
    }
  }

  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.34, 4.18), mats.stoneBridge);
  deckSlab.position.set(0, deckY, 0);
  deckSlab.receiveShadow = true;
  bridge.add(deckSlab);

  const corniceTrim = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.16, 4.38), mats.stoneBridge);
  corniceTrim.position.set(0, deckY - 0.18, 0);
  bridge.add(corniceTrim);

  for (const posts of [postPositionsSouth, postPositionsNorth]) {
    for (let i = 0; i < posts.length - 1; i++) {
      buildFestoonString(posts[i], posts[i + 1], 0.38, 4, mats, bridge, lanternGlowSprites);
    }
  }

  const chainLine = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6), mats.wroughtIron);
  chainLine.position.set(0, 5.95, 0);
  bridge.add(chainLine);

  const archPendant = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.44, 8), mats.lanternPaper);
  archPendant.position.set(0, 5.3, 0);
  bridge.add(archPendant);

  const pendantCap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.16, 8), mats.wroughtIron);
  pendantCap.position.set(0, 5.58, 0);
  bridge.add(pendantCap);

  const archGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffb05a,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  archGlow.scale.set(3.0, 3.0, 1);
  archGlow.position.set(0, 5.3, 0);
  bridge.add(archGlow);
  lanternGlowSprites.push(archGlow);

  const bridgeLight = new THREE.PointLight(0xffac59, 4.8, 25, 1.5);
  bridgeLight.position.set(0, 6.2, 0);
  bridge.add(bridgeLight);
  lanternLights.push(bridgeLight);

  scene.add(bridge);
}

function buildFloatingPavilionPier(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): void {
  const pierGroup = new THREE.Group();
  pierGroup.position.set(22, 0.4, -2);
  pierGroup.rotation.y = -0.35;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.26, 4.2), mats.cedarWood);
  deck.position.set(1.2, 0.35, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pierGroup.add(deck);

  const railPostsX = [-1.4, 1.8, 5.0];
  for (const sideZ of [-1.92, 1.92]) {
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.09, 0.14), mats.cedarDark);
    railBar.position.set(1.8, 1.25, sideZ);
    pierGroup.add(railBar);

    const postTops: THREE.Vector3[] = [];
    for (const rx of railPostsX) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.5, 8), mats.cedarDark);
      post.position.set(rx, 1.12, sideZ);
      pierGroup.add(post);
      postTops.push(new THREE.Vector3(rx, 1.82, sideZ));
    }
    for (let i = 0; i < postTops.length - 1; i++) {
      buildFestoonString(postTops[i], postTops[i + 1], 0.26, 4, mats, pierGroup, lanternGlowSprites);
    }
  }

  for (const px of [-3.4, -0.4, 2.6, 5.6]) {
    for (const pz of [-1.85, 1.85]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.0, 8), mats.cedarDark);
      piling.position.set(px, -0.55, pz);
      piling.castShadow = true;
      pierGroup.add(piling);
    }
  }

  const gaz = new THREE.Group();
  gaz.position.set(-4.2, 0.42, 0);

  const gazFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.85, 0.5, 8), mats.stoneBridge);
  gazFloor.receiveShadow = true;
  gazFloor.castShadow = true;
  gaz.add(gazFloor);

  const lowerRoofProfile = [
    new THREE.Vector2(4.75, 0.0),
    new THREE.Vector2(4.35, 0.16),
    new THREE.Vector2(3.45, 0.52),
    new THREE.Vector2(2.1, 1.12),
    new THREE.Vector2(0.85, 1.68),
    new THREE.Vector2(0.25, 1.85),
  ];
  const lowerRoof = new THREE.Mesh(new THREE.LatheGeometry(lowerRoofProfile, 8), mats.roofTile);
  lowerRoof.position.y = 3.25;
  lowerRoof.castShadow = true;
  gaz.add(lowerRoof);

  const upperRoofProfile = [
    new THREE.Vector2(2.8, 0.0),
    new THREE.Vector2(2.35, 0.22),
    new THREE.Vector2(1.4, 0.72),
    new THREE.Vector2(0.42, 1.28),
    new THREE.Vector2(0.0, 1.5),
  ];
  const upperRoof = new THREE.Mesh(new THREE.LatheGeometry(upperRoofProfile, 8), mats.roofTile);
  upperRoof.position.y = 4.68;
  upperRoof.castShadow = true;
  gaz.add(upperRoof);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 10), mats.brass);
  finial.position.y = 6.32;
  gaz.add(finial);
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mats.brass);
  finialOrb.position.y = 6.18;
  gaz.add(finialOrb);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 3.25, 8), mats.cedarDark);
    col.position.set(Math.cos(a) * 2.8, 1.8, Math.sin(a) * 2.8);
    col.castShadow = true;
    gaz.add(col);

    if (i % 2 === 0) {
      const lx = Math.cos(a) * 3.35;
      const lz = Math.sin(a) * 3.35;
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 8), mats.lanternPaper);
      bulb.position.set(lx, 2.95, lz);
      gaz.add(bulb);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.softGlowTex,
          color: 0xffbe73,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.scale.set(2.3, 2.3, 1);
      glow.position.set(lx, 2.95, lz);
      gaz.add(glow);
      lanternGlowSprites.push(glow);
    }
  }

  const gazLight = new THREE.PointLight(0xffb563, 4.9, 23, 1.5);
  gazLight.position.set(0, 2.8, 0);
  gaz.add(gazLight);
  lanternLights.push(gazLight);

  pierGroup.add(gaz);
  scene.add(pierGroup);
}

/**
 * NEW: Monumental Vermilion Torii Water Shrine Gate (Northern Landmark — Đền Cổ Giữa Hồ)
 */
function buildToriiShrineLandmark(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): void {
  const torii = new THREE.Group();
  torii.position.set(0, 0, -124);

  // Two towering vermilion pillars anchored on carved stone lake plinths
  for (const side of [-1, 1]) {
    const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 2.8, 10), mats.stoneBridge);
    stoneBase.position.set(side * 9.5, 0.9, 0);
    torii.add(stoneBase);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 16.5, 14), mats.vermilionLacquer);
    pillar.position.set(side * 9.5, 9.2, 0);
    pillar.rotation.z = side * 0.04;
    torii.add(pillar);

    // Side stabilizing chigo-bashira braces
    for (const fz of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 6.2, 10), mats.vermilionLacquer);
      brace.position.set(side * 9.5, 3.0, fz * 2.8);
      torii.add(brace);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 6.4), mats.cedarDark);
      tie.position.set(side * 9.5, 5.2, 0);
      torii.add(tie);
    }
  }

  // Lower crossbeam (Nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(24.5, 1.25, 0.95), mats.vermilionLacquer);
  nuki.position.set(0, 12.6, 0);
  torii.add(nuki);

  // Center plaque tablet
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.6), mats.cedarDark);
  plaque.position.set(0, 14.5, 0);
  torii.add(plaque);
  const plaqueTrim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.25, 0.4), mats.brass);
  plaqueTrim.position.set(0, 14.5, 0);
  torii.add(plaqueTrim);

  // Sweeping upturned top lintel (Kasagi)
  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-15.5, 18.8, 0),
    new THREE.Vector3(-7.0, 16.9, 0),
    new THREE.Vector3(0, 16.5, 0),
    new THREE.Vector3(7.0, 16.9, 0),
    new THREE.Vector3(15.5, 18.8, 0),
  ]);
  const kasagi = new THREE.Mesh(new THREE.TubeGeometry(kasagiCurve, 28, 0.92, 8, false), mats.roofTile);
  kasagi.scale.set(1, 0.78, 1.45);
  torii.add(kasagi);

  const subBeam = new THREE.Mesh(new THREE.TubeGeometry(kasagiCurve, 28, 0.66, 8, false), mats.vermilionLacquer);
  subBeam.position.y = -0.85;
  torii.add(subBeam);

  // Glowing golden hanging shrine lantern suspended between pillars
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 6), mats.wroughtIron);
  rope.position.set(0, 10.6, 0);
  torii.add(rope);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.62, 1.85, 10), mats.lanternPaper);
  lantern.position.set(0, 8.6, 0);
  torii.add(lantern);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffa65e,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.scale.set(8.5, 8.5, 1);
  glow.position.set(0, 8.6, 0);
  torii.add(glow);
  lanternGlowSprites.push(glow);

  const light = new THREE.PointLight(0xff8e4a, 6.0, 44, 1.4);
  light.position.set(0, 9.2, 2);
  torii.add(light);
  lanternLights.push(light);

  // Shrine pavilion hall perched majestically on the northern island behind the Torii gate
  const hall = new THREE.Group();
  hall.position.set(0, 11.5, -34);
  const hallBase = new THREE.Mesh(new THREE.BoxGeometry(12, 2.2, 9), mats.stoneBridge);
  hall.add(hallBase);
  const hallWalls = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 6.8), mats.vermilionLacquer);
  hallWalls.position.y = 3.6;
  hall.add(hallWalls);
  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 4.4, 4), mats.roofTile);
  hallRoof.position.y = 8.1;
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(1.25, 1.0, 0.92);
  hall.add(hallRoof);
  const hallWindow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), mats.lanternPaper);
  hallWindow.position.set(0, 3.3, 3.45);
  hall.add(hallWindow);
  torii.add(hall);

  scene.add(torii);
}

/**
 * NEW: Antique Stone Lighthouse with rotating volumetric sunset beam (Eastern Cape)
 */
function buildLighthouseLandmark(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): THREE.Group {
  const lh = new THREE.Group();
  lh.position.set(126, 12.2, 24);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 3.5, 12), mats.stoneBridge);
  lh.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, 22, 16), mats.lighthousePlaster);
  tower.position.y = 12.2;
  lh.add(tower);

  // Decorative vermilion maritime stripe band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.98, 4.0, 16), mats.vermilionLacquer);
  band.position.y = 15.8;
  lh.add(band);

  // Iron gallery railing deck
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.8, 0.9, 14), mats.wroughtIron);
  balcony.position.y = 23.4;
  lh.add(balcony);

  // Glass lantern housing
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.2, 12), mats.lanternPaper);
  lanternRoom.position.y = 25.4;
  lh.add(lanternRoom);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.roofTile);
  dome.position.y = 27.0;
  lh.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.4, 8), mats.brass);
  spire.position.y = 29.8;
  lh.add(spire);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffdc92,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.scale.set(16, 16, 1);
  glow.position.y = 25.4;
  lh.add(glow);
  lanternGlowSprites.push(glow);

  const light = new THREE.PointLight(0xffd482, 8.0, 68, 1.3);
  light.position.y = 25.4;
  lh.add(light);
  lanternLights.push(light);

  // Rotating volumetric golden light beam cone!
  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 25.4, 0);
  const beamGeo = new THREE.ConeGeometry(14, 62, 16, 1, true);
  beamGeo.translate(0, -31, 0);
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamGroup.add(beam1);
  beamGroup.add(beam2);
  lh.add(beamGroup);

  scene.add(lh);
  return beamGroup;
}

/**
 * NEW: Cascading Waterfall Ribbon & Billowing Mist Spray (Southern Crescent Lagoon)
 */
function buildWaterfallLandmark(mats: WorldMaterials, scene: THREE.Scene): {
  points: THREE.Points;
  basePositions: Float32Array;
} {
  const wf = new THREE.Group();
  wf.position.set(52, 0, 114);
  wf.rotation.y = -0.65;

  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xdcebf4,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 24), ribbonMat);
  ribbon.position.set(0, 11.2, 0);
  ribbon.rotation.x = 0.2;
  wf.add(ribbon);

  const count = 56;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = 52 + (Math.random() - 0.5) * 14;
    const y = 0.4 + Math.random() * 4.2;
    const z = 112 + (Math.random() - 0.5) * 10;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 4.5,
    map: mats.softGlowTex,
    color: 0xe8eff5,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(wf);
  scene.add(points);
  return { points, basePositions };
}

/**
 * Generates jagged terraced fjord cliff geometry displaced with ridged multifractal FBM
 */
function createCliffGeometry(
  radius: number,
  height: number,
  segsX: number,
  segsY: number,
  seed: number,
  isSmallIslet: boolean,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, segsX, segsY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    if (vy < -radius * 0.12) {
      pos.setY(i, -2.5);
      continue;
    }

    const rXZ = Math.sqrt(vx * vx + vz * vz);
    const normY = Math.max(0, vy / radius);
    const ridge1 = ridgedFbm3(vx * 0.08 + seed, vy * 0.06, vz * 0.08 - seed, 4);
    const strata = Math.sin(normY * 9.0 + ridge1 * 3.8) * (isSmallIslet ? 0.06 : 0.45);
    const lateral = 0.8 + ridge1 * 0.44;
    const heightProfile = Math.pow(normY, isSmallIslet ? 0.65 : 0.84) * height;
    const peakBoost = rXZ < radius * 0.5 ? (1 - rXZ / (radius * 0.5)) * ridge1 * height * 0.34 : 0;

    pos.setX(i, vx * lateral);
    pos.setZ(i, vz * lateral);
    pos.setY(i, heightProfile + peakBoost + strata - 0.35);
  }

  applyCliffVertexColors(geo, seed * 1.7);
  return geo;
}

type TreeSpecies = 'pine' | 'sakura' | 'willow' | 'maple';

interface TreeSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  species: TreeSpecies;
}

/**
 * Builds rich, living, branching trees using REAL botanical macro photo cutouts,
 * curved forked cedar-bark limbs, arched bough clusters, and gentle wind sway!
 */
function buildKarstIslandsAndFoliage(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternGlowSprites: THREE.Sprite[],
): SwayCanopy[] {
  const rng = (() => {
    let s = 4219;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  })();

  const trees: TreeSeed[] = [];
  const reedPositions: Array<{ x: number; z: number; scale: number; rot: number }> = [];
  const swayFoliage: SwayCanopy[] = [];

  for (let idx = 0; idx < ISLAND_COLLIDERS.length; idx++) {
    const col = ISLAND_COLLIDERS[idx];
    if (col.id.startsWith('bridge-pier')) continue;

    const isSmallIslet = col.radius < 5;
    const seed = (idx + 1) * 13.7;
    const visualHeight = col.id === 'karst-north-west' ? col.height * 0.78 : col.height;
    const cliffGeo = createCliffGeometry(
      col.radius * 1.04,
      visualHeight,
      isSmallIslet ? 14 : 24,
      isSmallIslet ? 10 : 16,
      seed,
      isSmallIslet,
    );
    const rock = new THREE.Mesh(cliffGeo, mats.cliffRock);
    rock.position.set(col.x, -0.45, col.z);
    rock.castShadow = !isSmallIslet && Math.hypot(col.x, col.z) < 65;
    rock.receiveShadow = true;
    scene.add(rock);

    // Coastal boulders plunging organically into waterline
    const buttressCount = isSmallIslet ? 2 : 4;
    for (let b = 0; b < buttressCount; b++) {
      const ba = (b / buttressCount) * Math.PI * 2 + rng() * 0.8;
      const br = col.radius * (isSmallIslet ? 0.62 : 0.74);
      const bRad = isSmallIslet ? 1.1 + rng() * 0.5 : col.radius * (0.26 + rng() * 0.14);
      const bH = isSmallIslet ? 1.0 + rng() * 0.45 : visualHeight * (0.24 + rng() * 0.18);
      const bGeo = createCliffGeometry(bRad, bH, 10, 7, seed + b * 7.1, true);
      const bMesh = new THREE.Mesh(bGeo, mats.cliffRock);
      bMesh.position.set(col.x + Math.cos(ba) * br, -0.38, col.z + Math.sin(ba) * br);
      bMesh.receiveShadow = true;
      scene.add(bMesh);
    }

    if (!isSmallIslet) {
      // Build fast vertex surface sampler so every tree roots EXACTLY on the ridged cliff surface
      const cliffPos = cliffGeo.attributes.position;
      const sampleCliffY = (lx: number, lz: number): number => {
        let bestY = 0;
        let bestD2 = Infinity;
        for (let vi = 0; vi < cliffPos.count; vi++) {
          const vy = cliffPos.getY(vi);
          if (vy < -0.5) continue;
          const dx = cliffPos.getX(vi) - lx;
          const dz = cliffPos.getZ(vi) - lz;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestY = vy;
          }
        }
        return bestY - 0.45;
      };

      const biome = col.biome || 'pine';
      const count = col.radius > 17 ? 15 : 11;
      for (let t = 0; t < count; t++) {
        const a = rng() * Math.PI * 2;
        const r = col.radius * (0.14 + rng() * 0.48);
        const lx = Math.cos(a) * r;
        const lz = Math.sin(a) * r;
        const surfaceY = sampleCliffY(lx, lz);
        let species: TreeSpecies = 'pine';
        const pick = rng();
        if (biome === 'sakura') species = pick > 0.25 ? 'sakura' : 'willow';
        else if (biome === 'maple') species = pick > 0.3 ? 'maple' : 'pine';
        else if (biome === 'willow') species = pick > 0.45 ? 'willow' : pick > 0.2 ? 'sakura' : 'pine';
        else if (biome === 'mixed') species = pick > 0.68 ? 'sakura' : pick > 0.4 ? 'maple' : 'pine';
        else species = pick > 0.82 ? 'maple' : 'pine';

        trees.push({
          x: col.x + lx,
          y: Math.max(0.35, surfaceY - 0.55),
          z: col.z + lz,
          scale: 0.92 + rng() * 0.56,
          rotY: rng() * Math.PI * 2,
          species,
        });
      }

      // Add graceful shoreline weeping willows draping organically near the waterline
      const willowCount = biome === 'sakura' || biome === 'willow' || biome === 'mixed' ? 2 : 1;
      for (let w = 0; w < willowCount; w++) {
        const wa = rng() * Math.PI * 2;
        const wr = col.radius * 0.72;
        const wx = Math.cos(wa) * wr;
        const wz = Math.sin(wa) * wr;
        const wy = sampleCliffY(wx, wz);
        trees.push({
          x: col.x + wx,
          y: Math.max(0.25, Math.min(wy - 0.45, 2.2)),
          z: col.z + wz,
          scale: 1.0 + rng() * 0.28,
          rotY: -wa + Math.PI / 2,
          species: 'willow',
        });
      }
    } else {
      // Swaying reeds around small islets
      for (let r = 0; r < 18; r++) {
        const ra = rng() * Math.PI * 2;
        const rr = col.radius * (0.95 + rng() * 0.45);
        reedPositions.push({
          x: col.x + Math.cos(ra) * rr,
          z: col.z + Math.sin(ra) * rr,
          scale: 0.75 + rng() * 0.6,
          rot: rng() * Math.PI,
        });
      }

      // Traditional mossy carved stone lantern (Tōrō)
      const tower = new THREE.Group();
      tower.position.set(col.x, col.height * 0.7, col.z);
      tower.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.55, 6), mats.stoneBridge));
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.15, 6), mats.stoneBridge);
      shaft.position.y = 0.78;
      tower.add(shaft);
      const firebox = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.44, 6), mats.lanternPaper);
      firebox.position.y = 1.48;
      tower.add(firebox);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.42, 6), mats.stoneBridge);
      roof.position.y = 1.88;
      tower.add(roof);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.softGlowTex,
          color: 0xffba6b,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.scale.set(2.9, 2.9, 1);
      glow.position.y = 1.48;
      tower.add(glow);
      lanternGlowSprites.push(glow);
      scene.add(tower);
    }
  }

  // Far outer misty alpine mountain ring enclosing the massive 440m archipelago
  const rimCount = 26;
  for (let i = 0; i < rimCount; i++) {
    const a = (i / rimCount) * Math.PI * 2;
    const dist = 275 + (i % 3) * 35;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    // Keep wide open golden sunset horizon band unobstructed behind the Torii & Bridge!
    const isSunsetHorizon = z < -150 && x > -120 && x < 180;
    const h = isSunsetHorizon ? 20 + (i % 3) * 7 : 34 + (i % 4) * 14;
    const r = 56 + (i % 3) * 16;
    const mGeo = createCliffGeometry(r, h, 16, 10, 400 + i * 21.7, false);
    const m = new THREE.Mesh(mGeo, mats.cliffRock);
    m.position.set(x, -2.5, z);
    m.rotation.y = a * 1.4;
    scene.add(m);
  }

  // --- TRUE SCULPTED BRANCHING TRUNKS + REAL PHOTO ALPHA-CUTOUT FOLIAGE ---
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // Organic curved root-flared trunks + forked limbs using REAL mossy cedar bark!
  const trunkGeo = createBranchingTrunkGeometry();
  const limbGeoA = createForkedLimbGeometry(-1.7, 3.6, 0.9, 0.095);
  const limbGeoB = createForkedLimbGeometry(1.65, 3.85, -0.8, 0.09);
  const limbGeoC = createForkedLimbGeometry(0.45, 4.1, 1.4, 0.08);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeBark, trees.length);
  const limbInstA = new THREE.InstancedMesh(limbGeoA, mats.treeBark, trees.length);
  const limbInstB = new THREE.InstancedMesh(limbGeoB, mats.treeBark, trees.length);
  const limbInstC = new THREE.InstancedMesh(limbGeoC, mats.treeBark, trees.length);

  trees.forEach((t, i) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.rotY, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    limbInstA.setMatrixAt(i, dummy.matrix);
    limbInstB.setMatrixAt(i, dummy.matrix);
    limbInstC.setMatrixAt(i, dummy.matrix);
  });
  [trunkInst, limbInstA, limbInstB, limbInstC].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
  });

  // Helper to populate ultra-lush arched botanical branch clusters for each species
  const buildSpeciesCanopy = (
    species: TreeSpecies,
    material: THREE.MeshStandardMaterial,
    cardW: number,
    cardH: number,
    archDepth: number,
    offsets: Array<[number, number, number, number, number, number]>, // [ox, oy, oz, pitch, yaw, scale]
    hslJitter: (i: number, p: number) => THREE.Color,
  ) => {
    const list = trees.filter((t) => t.species === species);
    if (list.length === 0) return;
    const geo = createCurvedBoughGeometry(cardW, cardH, archDepth, cardH * 0.25);
    const inst = new THREE.InstancedMesh(geo, material, list.length * offsets.length);
    let cursor = 0;
    list.forEach((t, i) => {
      const cosR = Math.cos(t.rotY);
      const sinR = Math.sin(t.rotY);
      offsets.forEach(([ox, oy, oz, pitch, yaw, sc], p) => {
        const wx = ox * cosR - oz * sinR;
        const wz = ox * sinR + oz * cosR;
        dummy.position.set(t.x + wx * t.scale, t.y + oy * t.scale, t.z + wz * t.scale);
        dummy.rotation.set(pitch, t.rotY + yaw, (p % 2 === 0 ? 1 : -1) * 0.08);
        dummy.scale.setScalar(t.scale * sc * (0.9 + ((i * 7 + p) % 5) * 0.05));
        dummy.updateMatrix();
        inst.setMatrixAt(cursor, dummy.matrix);
        inst.setColorAt(cursor, hslJitter(i, p));
        cursor++;
      });
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    swayFoliage.push({ obj: inst, phase: offsets.length * 0.7, amp: species === 'willow' ? 0.008 : 0.004 });
  };

  // 1. Towering Japanese Red Pine (dense layered spreading pads, NEVER spiky low-poly cones!)
  buildSpeciesCanopy(
    'pine',
    mats.pineBough,
    3.9,
    3.6,
    0.85,
    [
      [-1.5, 2.75, 0.7, -0.35, 0.2, 1.0],
      [1.45, 2.95, -0.6, -0.32, 2.3, 1.02],
      [0.35, 3.25, 1.2, -0.28, 4.1, 0.96],
      [-0.4, 3.65, -0.5, -0.22, 1.2, 0.95],
      [0.2, 4.35, 0.1, -0.1, 0.5, 0.9],
      [0.2, 4.35, 0.1, -0.1, 2.4, 0.88],
    ],
    (i, p) => tint.setHSL(0.33 + ((i * 5) % 4) * 0.008, 0.16, 0.82 + ((i + p) % 3) * 0.07),
  );

  // 2. Delicate Blooming Japanese Sakura Cherry Blossoms (airy sunlit rose-ivory sprigs!)
  buildSpeciesCanopy(
    'sakura',
    mats.sakuraBough,
    4.2,
    3.8,
    0.9,
    [
      [-1.6, 2.75, 0.65, -0.28, 0.4, 1.04],
      [1.55, 2.9, -0.55, -0.25, 2.6, 1.02],
      [0.4, 3.35, 1.2, -0.3, 4.5, 1.0],
      [-0.35, 3.75, -0.6, -0.18, 1.5, 0.96],
      [0.15, 4.2, 0.05, -0.12, 3.3, 0.95],
      [0.15, 4.2, 0.05, -0.12, 5.1, 0.9],
    ],
    (i, p) => tint.setHSL(0.97 + ((i * 3) % 3) * 0.01, 0.12, 0.92 + ((i + p) % 3) * 0.04),
  );

  // 3. Cascading Weeping Willows (graceful arching emerald fronds fanning wide over water!)
  buildSpeciesCanopy(
    'willow',
    mats.willowBough,
    4.2,
    4.1,
    1.1,
    [
      [-1.75, 2.35, 0.85, -0.26, -0.35, 1.04],
      [1.7, 2.55, -0.75, -0.24, 2.35, 1.0],
      [0.35, 2.45, 1.65, -0.28, 3.85, 0.96],
      [-0.55, 2.5, -1.5, -0.24, 5.15, 0.98],
      [-0.65, 3.25, 0.45, -0.38, 1.15, 0.92],
      [0.55, 3.35, -0.35, -0.36, 4.15, 0.9],
    ],
    (i, p) => tint.setHSL(0.26 + ((i * 7) % 4) * 0.009, 0.16, 0.8 + ((i + p) % 3) * 0.07),
  );

  // 4. Fiery Autumn Japanese Maples (warm crimson-gold star leaves framing Shrine & Coves!)
  buildSpeciesCanopy(
    'maple',
    mats.mapleBough,
    4.0,
    3.7,
    0.88,
    [
      [-1.5, 2.8, 0.65, -0.25, 0.3, 1.0],
      [1.48, 2.95, -0.58, -0.24, 2.4, 1.02],
      [0.35, 3.25, 1.15, -0.22, 4.3, 0.96],
      [-0.35, 3.7, -0.5, -0.18, 1.4, 0.95],
      [0.18, 4.25, 0.0, -0.1, 0.7, 0.92],
      [0.18, 4.25, 0.0, -0.1, 3.0, 0.9],
    ],
    (i, p) => tint.setHSL(0.05 + ((i * 5) % 4) * 0.015, 0.18, 0.88 + ((i + p) % 3) * 0.06),
  );

  // Slender lakeside shoreline reeds swaying softly
  if (reedPositions.length > 0) {
    const reedGeo = new THREE.ConeGeometry(0.045, 1.35, 4);
    reedGeo.translate(0, 0.55, 0);
    const reedInst = new THREE.InstancedMesh(reedGeo, mats.reed, reedPositions.length);
    reedPositions.forEach((r, i) => {
      dummy.position.set(r.x, -0.08, r.z);
      dummy.rotation.set((i % 5 - 2) * 0.06, r.rot, ((i * 3) % 5 - 2) * 0.06);
      dummy.scale.set(1, r.scale, 1);
      dummy.updateMatrix();
      reedInst.setMatrixAt(i, dummy.matrix);
    });
    reedInst.instanceMatrix.needsUpdate = true;
    reedInst.computeBoundingSphere();
    scene.add(reedInst);
  }

  // Drifting notched dark lotus lily pads across shallow coves
  const padGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.035, 12, 1, false, 0.16, Math.PI * 1.88);
  const padInst = new THREE.InstancedMesh(padGeo, mats.lotusPad, 64);
  for (let i = 0; i < 64; i++) {
    const cluster = i % 3;
    const baseCx = cluster === 0 ? -17 : cluster === 1 ? 18 : -78;
    const baseCz = cluster === 0 ? -12 : cluster === 1 ? 12 : -36;
    const a = i * 2.15;
    const r = 2.6 + (i % 6) * 1.4;
    dummy.position.set(baseCx + Math.cos(a) * r, 0.035, baseCz + Math.sin(a) * r);
    dummy.rotation.set(0, i * 1.4, 0);
    dummy.scale.setScalar(0.65 + (i % 4) * 0.25);
    dummy.updateMatrix();
    padInst.setMatrixAt(i, dummy.matrix);
  }
  padInst.instanceMatrix.needsUpdate = true;
  padInst.computeBoundingSphere();
  scene.add(padInst);

  return swayFoliage;
}

function buildLanternGates(mats: WorldMaterials, scene: THREE.Scene): GateVisual[] {
  const visuals: GateVisual[] = [];
  const padGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.03, 12, 1, false, 0.18, Math.PI * 1.85);
  const petalGeo = new THREE.SphereGeometry(0.15, 7, 6);
  petalGeo.scale(0.62, 1.35, 0.28);
  const flameGeo = new THREE.SphereGeometry(0.072, 6, 6);

  for (const def of LANTERN_GATES) {
    const group = new THREE.Group();
    group.position.set(def.x, 0.05, def.z);
    group.rotation.y = def.heading;

    const petals: THREE.Mesh[] = [];
    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const lx = Math.cos(a) * (def.radius - 0.65);
      const lz = Math.sin(a) * (def.radius - 0.65);

      const flower = new THREE.Group();
      flower.position.set(lx, 0.01, lz);
      group.add(flower);

      const pad = new THREE.Mesh(padGeo, mats.lotusPad);
      pad.rotation.y = a;
      flower.add(pad);

      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pMesh = new THREE.Mesh(petalGeo, mats.lotusPetal);
        pMesh.position.set(Math.cos(pa) * 0.16, 0.11, Math.sin(pa) * 0.16);
        pMesh.rotation.y = -pa + Math.PI / 2;
        pMesh.rotation.x = 0.62;
        flower.add(pMesh);
        if (p === 0) petals.push(pMesh);
      }

      const flame = new THREE.Mesh(flameGeo, mats.lanternFlame);
      flame.position.set(0, 0.16, 0);
      flower.add(flame);

      const miniGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.softGlowTex,
          color: 0xffba68,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      miniGlow.scale.set(1.65, 1.65, 1);
      miniGlow.position.set(0, 0.25, 0);
      flower.add(miniGlow);
    }

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color: 0xffcf82,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    glowSprite.scale.set(6.5, 2.2, 1);
    glowSprite.position.set(0, 0.6, 0);
    group.add(glowSprite);

    scene.add(group);
    visuals.push({ def, group, petals, glowSprite, completed: false });
  }
  return visuals;
}

export function createLanternMesh(
  mats: WorldMaterials,
  hue = 36,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const paperMat = mats.lanternPaper.clone();
  paperMat.emissive.setHSL(hue / 360, 0.85, 0.58);
  paperMat.emissiveIntensity = 1.65;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.54, 10), paperMat);
  body.position.y = 0.27;
  g.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 6, 12), mats.cedarDark);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: new THREE.Color().setHSL(hue / 360, 0.9, 0.72),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glow.scale.set(2.0, 2.0, 1);
  glow.position.y = 0.28;
  g.add(glow);

  g.scale.setScalar(scale);
  return g;
}

function buildAmbientLanterns(mats: WorldMaterials, scene: THREE.Scene): AmbientLantern[] {
  const lanterns: AmbientLantern[] = [];
  const seeds = [
    [-8, -12, 0.12, false],
    [10, -16, 0.12, false],
    [-12, 8, 0.12, false],
    [11, 16, 0.12, false],
    [4, -32, 0.12, false],
    [-6, 22, 0.12, false],
    [-68, -28, 0.12, false],
    [-86, -42, 0.12, false],
    [0, -94, 0.12, false],
    [68, 12, 0.12, false],
    [-22, 96, 0.12, false],
    [28, 92, 0.12, false],
    // Floating sky lanterns drifting gracefully across the vast archipelago
    [-6, -28, 9.5, true],
    [7, -34, 12.2, true],
    [14, -20, 8.2, true],
    [-14, -18, 13.8, true],
    [0, -40, 16.5, true],
    [22, -32, 11.4, true],
    [-82, -36, 12.0, true],
    [0, -112, 18.0, true],
    [94, 24, 15.0, true],
    [-20, 110, 13.5, true],
  ] as const;

  seeds.forEach(([x, z, y, isSky], idx) => {
    const group = createLanternMesh(mats, 30 + (idx % 4) * 5, isSky ? 1.25 : 0.92);
    group.position.set(x, y, z);
    scene.add(group);
    lanterns.push({
      group,
      baseX: x,
      baseZ: z,
      baseY: y,
      phase: idx * 1.15,
      rising: isSky,
      riseSpeed: 0.2 + (idx % 3) * 0.08,
      driftX: (idx % 2 === 0 ? 1 : -1) * 0.18,
      driftZ: -0.09,
    });
  });

  return lanterns;
}

function buildFireflies(mats: WorldMaterials, scene: THREE.Scene): {
  points: THREE.Points;
  basePositions: Float32Array;
} {
  const count = 160;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 7) * 0.5;
    const r = 6 + ((i * 19.3) % 165);
    const x = Math.cos(a) * r;
    const y = 0.8 + ((i * 2.1) % 8.5);
    const z = Math.sin(a) * r - 12;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.62,
    map: mats.softGlowTex,
    color: 0xffe29e,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, basePositions };
}

function createSakuraPetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  // Delicate curved sakura cherry blossom petal shape with soft blush gradient
  const grad = ctx.createRadialGradient(30, 28, 3, 32, 34, 28);
  grad.addColorStop(0, 'rgba(255, 232, 238, 0.98)');
  grad.addColorStop(0.55, 'rgba(248, 186, 202, 0.9)');
  grad.addColorStop(1, 'rgba(232, 148, 174, 0)');
  ctx.fillStyle = grad;

  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.45);
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.bezierCurveTo(-18, 10, -22, -14, -7, -20);
  ctx.lineTo(0, -14); // gentle petal notch
  ctx.lineTo(7, -20);
  ctx.bezierCurveTo(22, -14, 18, 10, 0, 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Softly fluttering falling pink Sakura petals over Blossom Cove & Starting Bay
 */
function buildSakuraPetals(scene: THREE.Scene): {
  points: THREE.Points;
  basePositions: Float32Array;
} {
  const count = 160;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const inCove = i % 2 === 0;
    const x = inCove ? -85 + (Math.random() - 0.5) * 62 : (Math.random() - 0.5) * 58;
    const y = 0.5 + Math.random() * 16;
    const z = inCove ? -36 + (Math.random() - 0.5) * 62 : -10 + (Math.random() - 0.5) * 54;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const petalTex = createSakuraPetalTexture();
  const mat = new THREE.PointsMaterial({
    size: 0.36,
    map: petalTex,
    color: 0xffd5de,
    transparent: true,
    opacity: 0.82,
    alphaTest: 0.05,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, basePositions };
}

/**
 * NEW: Graceful soaring white cranes gliding overhead in wide sunset circles!
 */
function buildSoaringBirds(mats: WorldMaterials, scene: THREE.Scene): BirdVisual[] {
  const birds: BirdVisual[] = [];
  const wingGeo = new THREE.PlaneGeometry(1.15, 0.36);
  wingGeo.translate(0.57, 0, 0);
  const bodyGeo = new THREE.ConeGeometry(0.12, 0.72, 5);
  bodyGeo.rotateX(Math.PI / 2);

  const wingMat = mats.fabricCream.clone();
  wingMat.side = THREE.DoubleSide;

  const orbits = [
    [0, -24, 28, 15, 0.12],
    [12, -32, 34, 19, 0.10],
    [-4, -10, 18, 9.5, 0.14],
    [-82, -38, 24, 16, 0.13],
    [-68, -28, 16, 11, 0.15],
    [0, -124, 32, 22, 0.10],
    [118, 24, 26, 20, 0.13],
    [-20, 108, 24, 14, 0.12],
    [42, 92, 22, 17, 0.11],
  ];

  orbits.forEach(([cx, cz, r, h, spd], idx) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, wingMat);
    group.add(body);

    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.rotation.y = Math.PI;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    group.add(rightWing);

    scene.add(group);
    birds.push({
      group,
      leftWing,
      rightWing,
      centerX: cx,
      centerZ: cz,
      radius: r,
      height: h,
      speed: spd,
      phase: idx * 1.4,
    });
  });

  return birds;
}

/**
 * Floating wooden flower-boat fishing pier on the west-south bay edge to enrich foreground depth.
 */
function buildFlowerBoatDock(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): void {
  const group = new THREE.Group();
  group.position.set(-14.2, 0, 4.8);
  group.rotation.y = 0.56;

  // Pilings into water
  const pilingPositions: Array<[number, number]> = [
    [-2.8, -1.6], [0, -1.6], [2.8, -1.6],
    [-2.8, 1.6], [0, 1.6], [2.8, 1.6],
  ];
  for (const [px, pz] of pilingPositions) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 3.8, 8), mats.cedarDark);
    post.position.set(px, 0.55, pz);
    post.castShadow = true;
    group.add(post);
  }

  // Slatted cedar deck
  for (let i = 0; i < 16; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 3.5), mats.cedarWood);
    plank.position.set(-2.9 + i * 0.39, 0.46, 0);
    plank.receiveShadow = true;
    plank.castShadow = true;
    group.add(plank);
  }

  // Bamboo awning roof over left half of pier
  const roofFrame = new THREE.Group();
  roofFrame.position.set(-1.3, 2.35, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 3.9), mats.cedarDark);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  roofFrame.add(roof);
  group.add(roofFrame);

  // Flower baskets with sakura/lotus blooms
  const bloomColors = ['#f5b8c6', '#ffd29e', '#f4a28f', '#fce1a6'];
  [
    [-2.1, -1.0], [-1.3, -1.1], [1.9, -1.1], [2.4, -0.5],
  ].forEach(([bx, bz], i) => {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.28, 8), mats.cedarDark);
    basket.position.set(bx, 0.64, bz);
    group.add(basket);
    const bloomMat = new THREE.MeshStandardMaterial({
      color: bloomColors[i % bloomColors.length],
      roughness: 0.62,
    });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), bloomMat);
      flower.position.set(bx + Math.cos(a) * 0.12, 0.8 + (k % 2) * 0.05, bz + Math.sin(a) * 0.12);
      group.add(flower);
    }
  });

  // Hanging warm lanterns along pier posts
  const pierLanternOffsets: Array<[number, number, number]> = [
    [-2.8, 2.15, 1.6], [0, 2.15, 1.6], [2.8, 1.95, 1.6],
  ];
  for (const [lx, ly, lz] of pierLanternOffsets) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 6), mats.cedarDark);
    pole.position.set(lx, 1.25, lz);
    group.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.lanternGlass);
    lamp.position.set(lx, ly, lz);
    group.add(lamp);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color: 0xffc77e,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sprite.scale.set(1.5, 1.5, 1);
    sprite.position.set(lx, ly, lz);
    group.add(sprite);
    lanternGlowSprites.push(sprite);
  }
  const dockLight = new THREE.PointLight(0xffb866, 3.2, 14, 1.5);
  dockLight.position.set(0, 2.2, 1.2);
  group.add(dockLight);
  lanternLights.push(dockLight);

  // Small moored flower skiff drifting softly beside the dock
  const skiff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.35, 3.2, 8),
    mats.cedarDark,
  );
  skiff.rotation.z = Math.PI / 2;
  skiff.scale.set(0.45, 1, 1.35);
  skiff.position.set(1.2, 0.06, 2.8);
  skiff.rotation.y = 0.25;
  group.add(skiff);

  scene.add(group);
}

/**
 * Soft volumetric golden sunbeam shafts slanting from the sunset sun across the karst bay.
 */
function buildGodRays(scene: THREE.Scene): {
  group: THREE.Group;
  materials: THREE.MeshBasicMaterial[];
} {
  const group = new THREE.Group();
  const materials: THREE.MeshBasicMaterial[] = [];

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(255, 224, 175, 0.0)');
    grad.addColorStop(0.28, 'rgba(255, 212, 152, 0.38)');
    grad.addColorStop(0.68, 'rgba(255, 198, 128, 0.16)');
    grad.addColorStop(1.0, 'rgba(255, 188, 118, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);

    // Taper side edges gently
    const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0, 'rgba(0,0,0,1)');
    hGrad.addColorStop(0.32, 'rgba(0,0,0,0)');
    hGrad.addColorStop(0.68, 'rgba(0,0,0,0)');
    hGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const rayTex = new THREE.CanvasTexture(canvas);
  rayTex.colorSpace = THREE.SRGBColorSpace;

  const specs: Array<[number, number, number, number, number, number]> = [
    [26, 22, -46, 18, 52, 0.085],
    [10, 20, -34, 14, 48, 0.068],
    [-12, 24, -56, 22, 58, 0.055],
  ];
  for (const [x, y, z, w, h, op] of specs) {
    const mat = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: 0xffd59c,
      transparent: true,
      opacity: op,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    materials.push(mat);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    plane.position.set(x, y, z);
    plane.rotation.set(0.18, -0.58, 0.42);
    group.add(plane);
  }

  scene.add(group);
  return { group, materials };
}

/**
 * Graceful pair of white swans gliding peacefully around the lotus pads near the starting bay.
 */
function buildSwans(mats: WorldMaterials, scene: THREE.Scene): SwanVisual[] {
  const swans: SwanVisual[] = [];
  const whiteMat = mats.fabricCream.clone();
  whiteMat.roughness = 0.55;
  const beakMat = new THREE.MeshStandardMaterial({ color: '#e28848', roughness: 0.45 });

  const configs = [
    { cx: -7.6, cz: -1.4, r: 4.6, spd: 0.14, phase: 0.32 },
    { cx: -4.2, cz: -3.6, r: 4.2, spd: 0.13, phase: 1.45 },
    { cx: 14.5, cz: -52.0, r: 5.5, spd: 0.12, phase: 2.1 },
    { cx: -48.0, cz: 88.0, r: 5.2, spd: 0.13, phase: 0.9 },
    { cx: -78.0, cz: -30.0, r: 5.0, spd: 0.14, phase: 3.4 },
  ];

  for (const cfg of configs) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), whiteMat);
    body.scale.set(0.85, 0.62, 1.38);
    body.position.y = 0.14;
    body.castShadow = true;
    g.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 6), whiteMat);
    tail.rotation.x = -0.95;
    tail.position.set(0, 0.25, 0.48);
    g.add(tail);

    [-0.22, 0.22].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), whiteMat);
      wing.scale.set(0.35, 0.72, 1.25);
      wing.position.set(wx, 0.26, 0.08);
      g.add(wing);
    });

    const neck = new THREE.Group();
    neck.position.set(0, 0.28, -0.34);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.24, -0.05),
      new THREE.Vector3(0, 0.46, 0.06),
      new THREE.Vector3(0, 0.56, -0.08),
    ]);
    const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.075, 7, false), whiteMat);
    neck.add(neckMesh);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), whiteMat);
    head.position.set(0, 0.56, -0.11);
    neck.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 6), beakMat);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.54, -0.24);
    neck.add(beak);
    g.add(neck);

    scene.add(g);
    swans.push({
      group: g,
      neck,
      centerX: cfg.cx,
      centerZ: cfg.cz,
      radius: cfg.r,
      speed: cfg.spd,
      phase: cfg.phase,
    });
  }

  return swans;
}

/**
 * Shimmering koi fish arching gracefully above the glassy lake every few seconds.
 */
function buildLeapingKoi(scene: THREE.Scene): LeapingFishVisual[] {
  const list: LeapingFishVisual[] = [];
  const colors = ['#f49b56', '#ffd080', '#e5ecf5'];
  const spots: Array<[number, number, number, number]> = [
    [6.5, -5.5, 0.2, 6.2],
    [-11.5, -10.0, 2.4, 7.6],
    [12.0, 3.0, 4.1, 8.4],
  ];

  spots.forEach(([bx, bz, phase, cycle], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      roughness: 0.28,
      metalness: 0.22,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat);
    mesh.scale.set(0.48, 0.72, 2.15);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), mat);
    tail.rotation.x = Math.PI / 2;
    tail.scale.set(0.35, 1, 1);
    tail.position.z = 0.24;
    mesh.add(tail);
    mesh.visible = false;
    scene.add(mesh);
    list.push({ mesh, baseX: bx, baseZ: bz, phase, cycle });
  });

  return list;
}

/**
 * Schools of colorful Koi & ornamental lake fish visibly swimming beneath the crystal-clear water!
 */
function buildSwimmingFish(scene: THREE.Scene): {
  fish: SwimmingFishVisual[];
  dispose: () => void;
} {
  const fish: SwimmingFishVisual[] = [];
  const bodyGeo = new THREE.SphereGeometry(0.13, 10, 8);
  bodyGeo.scale(0.45, 0.62, 1.85);
  const dorsalGeo = new THREE.ConeGeometry(0.06, 0.16, 4);
  dorsalGeo.rotateX(-Math.PI * 0.65);
  const pecGeo = new THREE.PlaneGeometry(0.13, 0.08);
  pecGeo.rotateX(-Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.11, 0.24, 4);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.scale(0.28, 1.0, 1.0);
  tailGeo.translate(0, 0, 0.12);
  const eyeGeo = new THREE.SphereGeometry(0.018, 5, 5);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#181a20' });

  const palettes = [
    { body: '#f07846', fin: '#fff5ea' }, // Kohaku orange-white koi
    { body: '#f5c768', fin: '#ffe8a8' }, // Golden Yamabuki koi
    { body: '#f4a8ba', fin: '#ffe3ec' }, // Sakura pink carp
    { body: '#66c9be', fin: '#b4f0e8' }, // Jade-turquoise spirit fish
    { body: '#e9eff7', fin: '#f49e72' }, // Pearl koi with coral fins
    { body: '#c4a8e8', fin: '#f0dcff' }, // Wisteria lavender fish
  ];
  const bodyMats = palettes.map(
    (p) =>
      new THREE.MeshStandardMaterial({
        color: p.body,
        roughness: 0.3,
        metalness: 0.14,
      }),
  );
  const finMats = palettes.map(
    (p) =>
      new THREE.MeshStandardMaterial({
        color: p.fin,
        roughness: 0.42,
        side: THREE.DoubleSide,
      }),
  );

  // Distribute 28 fish across starting bay, arch bridge, docks, & romantic coves
  const hubs: Array<[number, number, number]> = [
    [0, 11, 7.5],
    [-4.5, 6.0, 5.5],
    [5.5, 7.0, 6.0],
    [0, -24, 8.0],
    [-12, 4, 5.5],
    [15, -2, 6.0],
    [-16, -11, 5.0],
    [17, 10, 5.0],
    [-75, -34, 9.0],
    [0, -116, 8.5],
    [94, 18, 8.0],
    [-22, 108, 8.5],
  ];

  const fishCount = 28;
  for (let i = 0; i < fishCount; i++) {
    const [hx, hz, hRad] = hubs[i % hubs.length];
    const palIdx = i % palettes.length;
    const g = new THREE.Group();
    const scale = 0.78 + (i % 5) * 0.16;
    g.scale.setScalar(scale);

    const body = new THREE.Mesh(bodyGeo, bodyMats[palIdx]);
    g.add(body);

    const dorsal = new THREE.Mesh(dorsalGeo, finMats[palIdx]);
    dorsal.position.set(0, 0.08, 0.02);
    g.add(dorsal);

    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(pecGeo, finMats[palIdx]);
      pec.position.set(s * 0.085, -0.02, -0.04);
      pec.rotation.y = s * -0.45;
      g.add(pec);

      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(s * 0.042, 0.025, -0.17);
      g.add(eye);
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, 0.21);
    const tail = new THREE.Mesh(tailGeo, finMats[palIdx]);
    tailPivot.add(tail);
    g.add(tailPivot);

    const bedY = lakebedHeightAt(hx, hz);
    const depth = Math.max(bedY + 0.24, -0.32 - (i % 4) * 0.13);

    scene.add(g);
    fish.push({
      group: g,
      tailPivot,
      centerX: hx + ((i % 3) - 1) * 1.4,
      centerZ: hz + (((i * 2) % 3) - 1) * 1.4,
      depth,
      radiusX: hRad * (0.45 + (i % 4) * 0.14),
      radiusZ: hRad * (0.4 + ((i + 2) % 4) * 0.15),
      speed: 0.26 + (i % 5) * 0.06,
      phase: i * 1.37,
      figureEight: i % 3 === 0,
    });
  }

  return {
    fish,
    dispose: () => {
      bodyGeo.dispose();
      dorsalGeo.dispose();
      pecGeo.dispose();
      tailGeo.dispose();
      eyeGeo.dispose();
      eyeMat.dispose();
      bodyMats.forEach((m) => m.dispose());
      finMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Cozy Mandarin & Wood Ducks paddling in gentle pairs near reeds, lotus pads, and docks.
 */
function buildMandarinDucks(mats: WorldMaterials, scene: THREE.Scene): {
  ducks: DuckVisual[];
  dispose: () => void;
} {
  const ducks: DuckVisual[] = [];
  const bodyGeo = new THREE.SphereGeometry(0.22, 10, 8);
  bodyGeo.scale(0.84, 0.62, 1.32);
  const wingGeo = new THREE.SphereGeometry(0.15, 8, 6);
  wingGeo.scale(0.32, 0.65, 1.18);
  const tailGeo = new THREE.ConeGeometry(0.1, 0.24, 5);
  tailGeo.rotateX(-0.85);
  const neckGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.18, 8);
  const headGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const crestGeo = new THREE.ConeGeometry(0.06, 0.16, 5);
  crestGeo.rotateX(1.1);
  const beakGeo = new THREE.ConeGeometry(0.036, 0.11, 5);
  beakGeo.rotateX(-Math.PI / 2);

  const maleBodyMat = new THREE.MeshStandardMaterial({ color: '#d87a42', roughness: 0.68 });
  const femaleBodyMat = new THREE.MeshStandardMaterial({ color: '#8f7d6e', roughness: 0.72 });
  const headGreenMat = new THREE.MeshStandardMaterial({ color: '#2b6a64', roughness: 0.45, metalness: 0.15 });
  const crestMat = new THREE.MeshStandardMaterial({ color: '#e69b54', roughness: 0.58 });
  const beakMat = new THREE.MeshStandardMaterial({ color: '#e8684e', roughness: 0.45 });

  const pairs: Array<[number, number, number, number]> = [
    [-11.5, 8.2, 2.4, 0.22],
    [-12.2, 7.6, 2.2, 0.22],
    [13.8, -6.5, 2.8, 0.19],
    [14.6, -7.2, 2.6, 0.19],
    [-26.5, -14.0, 3.2, 0.2],
    [-25.6, -14.8, 3.0, 0.2],
    [-70.0, -30.0, 3.4, 0.18],
    [19.5, 14.0, 2.7, 0.21],
  ];

  pairs.forEach(([cx, cz, rad, spd], idx) => {
    const isMale = idx % 2 === 0;
    const g = new THREE.Group();
    const bMat = isMale ? maleBodyMat : femaleBodyMat;

    const body = new THREE.Mesh(bodyGeo, bMat);
    body.position.y = 0.08;
    body.castShadow = true;
    g.add(body);

    const tail = new THREE.Mesh(tailGeo, isMale ? crestMat : femaleBodyMat);
    tail.position.set(0, 0.17, 0.26);
    g.add(tail);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, isMale ? mats.fabricCream : femaleBodyMat);
      wing.position.set(s * 0.14, 0.15, 0.04);
      g.add(wing);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.16, -0.18);
    const neck = new THREE.Mesh(neckGeo, isMale ? mats.fabricCream : femaleBodyMat);
    neck.position.set(0, 0.07, 0);
    headGroup.add(neck);

    const head = new THREE.Mesh(headGeo, isMale ? headGreenMat : femaleBodyMat);
    head.position.set(0, 0.18, -0.02);
    headGroup.add(head);

    if (isMale) {
      const crest = new THREE.Mesh(crestGeo, crestMat);
      crest.position.set(0, 0.23, 0.06);
      headGroup.add(crest);
    }

    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.position.set(0, 0.165, -0.14);
    headGroup.add(beak);
    g.add(headGroup);

    scene.add(g);
    ducks.push({
      group: g,
      headGroup,
      centerX: cx,
      centerZ: cz,
      radius: rad,
      speed: spd,
      phase: idx * 0.9 + (isMale ? 0 : 0.45),
    });
  });

  return {
    ducks,
    dispose: () => {
      bodyGeo.dispose();
      wingGeo.dispose();
      tailGeo.dispose();
      neckGeo.dispose();
      headGeo.dispose();
      crestGeo.dispose();
      beakGeo.dispose();
      maleBodyMat.dispose();
      femaleBodyMat.dispose();
      headGreenMat.dispose();
      crestMat.dispose();
      beakMat.dispose();
    },
  };
}

/**
 * Pastel butterflies fluttering gently above lotus blooms, flower dock & sakura coves.
 */
function buildButterflies(scene: THREE.Scene): {
  butterflies: ButterflyVisual[];
  dispose: () => void;
} {
  const butterflies: ButterflyVisual[] = [];
  const bodyGeo = new THREE.CapsuleGeometry(0.014, 0.09, 3, 5);
  bodyGeo.rotateX(Math.PI / 2);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.09, 0.12, 0.18, 0.11, 0.16, 0.02);
  wingShape.bezierCurveTo(0.15, -0.05, 0.11, -0.11, 0.03, -0.09);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  wingGeo.rotateX(-Math.PI / 2);

  const wingColors = ['#f6b4c8', '#cbb2f0', '#ffdc8a', '#8ce0d4', '#f7c5a8'];
  const wingMats = wingColors.map(
    (c) =>
      new THREE.MeshBasicMaterial({
        color: c,
        side: THREE.DoubleSide,
      }),
  );
  const bodyMat = new THREE.MeshBasicMaterial({ color: '#2b2429' });

  const hotspots: Array<[number, number, number]> = [
    [-14.2, 4.8, 1.35], // flower boat dock
    [-17.0, -12.0, 0.95], // west lotus cluster
    [18.0, 12.0, 0.95], // east lotus cluster
    [17.5, -2.5, 1.35], // floating pavilion pier
    [-76.0, -34.0, 1.45], // sakura cove
    [-30.0, -16.0, 1.25], // willow arch
    [20.0, -56.0, 1.15], // lotus altar
    [-102.0, 10.0, 1.5], // wisteria tunnel
    [0.0, 10.5, 0.85], // near starting bay
  ];

  for (let i = 0; i < 18; i++) {
    const [hx, hz, hy] = hotspots[i % hotspots.length];
    const wMat = wingMats[i % wingMats.length];
    const g = new THREE.Group();

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    g.add(body);

    const rightWing = new THREE.Group();
    const rwMesh = new THREE.Mesh(wingGeo, wMat);
    rightWing.add(rwMesh);
    g.add(rightWing);

    const leftWing = new THREE.Group();
    const lwMesh = new THREE.Mesh(wingGeo, wMat);
    lwMesh.scale.x = -1;
    leftWing.add(lwMesh);
    g.add(leftWing);

    g.scale.setScalar(0.95 + (i % 3) * 0.2);
    scene.add(g);

    butterflies.push({
      group: g,
      leftWing,
      rightWing,
      centerX: hx + ((i % 3) - 1) * 1.8,
      centerZ: hz + (((i * 2) % 3) - 1) * 1.8,
      baseY: hy + (i % 4) * 0.22,
      radius: 1.6 + (i % 4) * 0.65,
      speed: 0.42 + (i % 5) * 0.08,
      flapSpeed: 8.5 + (i % 4) * 1.5,
      phase: i * 1.13,
    });
  }

  return {
    butterflies,
    dispose: () => {
      bodyGeo.dispose();
      wingGeo.dispose();
      bodyMat.dispose();
      wingMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Shimmering jade & amber dragonflies gliding above lily pads and shoreline reeds.
 */
function buildDragonflies(scene: THREE.Scene): {
  dragonflies: DragonflyVisual[];
  dispose: () => void;
} {
  const dragonflies: DragonflyVisual[] = [];
  const bodyGeo = new THREE.CylinderGeometry(0.012, 0.008, 0.26, 5);
  bodyGeo.rotateX(Math.PI / 2);
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.048);
  wingGeo.rotateX(-Math.PI / 2);

  const colors = ['#59d6c8', '#ffd27a', '#a8b8f5'];
  const bodyMats = colors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.65 }),
  );
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#eef9ff',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const spots: Array<[number, number]> = [
    [-16.5, -11.5],
    [17.5, 11.5],
    [-13.5, 5.5],
    [2.5, 8.5],
    [-5.5, 12.0],
    [-73.5, -32.0],
    [-29.0, -15.5],
    [19.0, -54.0],
    [0.5, -22.5],
    [-21.0, 106.0],
    [16.5, -3.5],
    [-8.5, -5.0],
  ];

  spots.forEach(([cx, cz], idx) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMats[idx % bodyMats.length]);
    g.add(body);

    const wingPairA = new THREE.Mesh(wingGeo, wingMat);
    wingPairA.position.set(0, 0.015, -0.02);
    g.add(wingPairA);

    const wingPairB = new THREE.Mesh(wingGeo, wingMat);
    wingPairB.position.set(0, 0.012, 0.035);
    wingPairB.scale.set(0.85, 1, 0.9);
    g.add(wingPairB);

    scene.add(g);
    dragonflies.push({
      group: g,
      wingPairA,
      wingPairB,
      centerX: cx,
      centerZ: cz,
      baseY: 0.42 + (idx % 3) * 0.18,
      radius: 2.2 + (idx % 3) * 0.7,
      speed: 0.65 + (idx % 4) * 0.12,
      phase: idx * 1.65,
    });
  });

  return {
    dragonflies,
    dispose: () => {
      bodyGeo.dispose();
      wingGeo.dispose();
      wingMat.dispose();
      bodyMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Cute pond turtles sunning gently on low waterside stepping stones.
 */
function buildTurtles(mats: WorldMaterials, scene: THREE.Scene): {
  turtles: TurtleVisual[];
  dispose: () => void;
} {
  const turtles: TurtleVisual[] = [];
  const rockGeo = new THREE.DodecahedronGeometry(0.65, 1);
  rockGeo.scale(1.25, 0.36, 1.05);
  const shellGeo = new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  shellGeo.scale(0.92, 0.68, 1.18);
  const headGeo = new THREE.SphereGeometry(0.075, 8, 6);
  const limbGeo = new THREE.CapsuleGeometry(0.032, 0.08, 3, 5);

  const shellMat = new THREE.MeshStandardMaterial({ color: '#4c5e42', roughness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#6b8259', roughness: 0.74 });

  const spots: Array<[number, number, number]> = [
    [-11.8, 3.2, 0.6],
    [-16.2, -10.2, 1.8],
    [17.2, 10.6, -1.1],
    [-27.8, -14.5, 0.9],
  ];

  spots.forEach(([bx, bz, heading], idx) => {
    const rock = new THREE.Mesh(rockGeo, mats.stoneBridge);
    rock.position.set(bx, 0.02, bz);
    rock.rotation.y = heading;
    rock.receiveShadow = true;
    scene.add(rock);

    const g = new THREE.Group();
    const turtleY = 0.22;
    g.position.set(bx, turtleY, bz);
    g.rotation.y = heading;

    const shell = new THREE.Mesh(shellGeo, shellMat);
    shell.castShadow = true;
    g.add(shell);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 0.08, -0.27);
    head.scale.set(0.9, 0.85, 1.2);
    g.add(head);

    [
      [-0.17, 0.03, -0.14],
      [0.17, 0.03, -0.14],
      [-0.16, 0.03, 0.14],
      [0.16, 0.03, 0.14],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(limbGeo, skinMat);
      leg.rotation.x = Math.PI / 2;
      leg.rotation.z = lx > 0 ? -0.5 : 0.5;
      leg.position.set(lx, ly, lz);
      g.add(leg);
    });

    scene.add(g);
    turtles.push({
      group: g,
      head,
      baseX: bx,
      baseY: turtleY,
      baseZ: bz,
      baseHeading: heading,
      phase: idx * 1.4,
    });
  });

  return {
    turtles,
    dispose: () => {
      rockGeo.dispose();
      shellGeo.dispose();
      headGeo.dispose();
      limbGeo.dispose();
      shellMat.dispose();
      skinMat.dispose();
    },
  };
}

/**
 * Pool of sleek shooting-star meteor streaks fired across the upper sky during night or stargaze.
 */
function buildShootingStars(scene: THREE.Scene): ShootingStarVisual[] {
  const stars: ShootingStarVisual[] = [];
  for (let i = 0; i < 6; i++) {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-14, 5.5, 2.5)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xfff3cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    scene.add(line);
    stars.push({
      line,
      active: false,
      age: 0,
      duration: 1.1,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3(),
    });
  }
  return stars;
}

/**
 * Build all 10 romantic Check-In landmarks scattered around the 440m archipelago lake.
 */
function buildCheckInLandmarks(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): {
  windmillSails: THREE.Group | null;
  checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }>;
} {
  let windmillSails: THREE.Group | null = null;
  const checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }> = [];

  const addBeacon = (spot: CheckInSpot, parent: THREE.Group, y = 4.6) => {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd584,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 24), ringMat);
    ring.position.set(0, y, 0);
    parent.add(ring);
    checkInBeacons.push({ spot, ring, baseY: y });
  };

  const addGlowLamp = (parent: THREE.Group, x: number, y: number, z: number, color = 0xffc77e, scale = 1.6) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.lanternGlass);
    bulb.position.set(x, y, z);
    parent.add(bulb);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sp.scale.set(scale, scale, 1);
    sp.position.set(x, y, z);
    parent.add(sp);
    lanternGlowSprites.push(sp);
  };

  const wisteriaMat = new THREE.MeshStandardMaterial({ color: '#b48fd9', roughness: 0.75 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#5c8459', roughness: 0.7 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.45, metalness: 0.04 });

  for (const spot of CHECKIN_SPOTS) {
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);

    if (spot.kind === 'willow_arch') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.24, 8, 22, Math.PI), mats.cedarDark);
      arch.position.y = 0.2;
      g.add(arch);
      [-3.8, 3.8].forEach((px) => addGlowLamp(g, px, 1.8, 0, 0xffd088, 1.8));
      addGlowLamp(g, 0, 4.0, 0, 0xffdf99, 2.0);
      addBeacon(spot, g, 5.2);
    } else if (spot.kind === 'lotus_altar') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.7, 8), mats.stoneBridge);
      base.position.y = 0.25;
      g.add(base);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 6), mats.lotusPetal);
        p.scale.set(0.8, 1.35, 0.5);
        p.position.set(Math.cos(a) * 2.1, 0.95, Math.sin(a) * 2.1);
        p.rotation.y = -a;
        p.rotation.x = 0.4;
        g.add(p);
      }
      addGlowLamp(g, 0, 1.8, 0, 0xffb8cc, 2.8);
      addBeacon(spot, g, 4.4);
    } else if (spot.kind === 'bell_island') {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.1, 0.55, 8), mats.cedarWood);
      deck.position.y = 0.22;
      g.add(deck);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.8, 8), mats.cedarDark);
        col.position.set(Math.cos(a) * 2.2, 2.1, Math.sin(a) * 2.2);
        g.add(col);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.7, 4), mats.roofTile);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.65;
      g.add(roof);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 0.95, 10), mats.brass);
      bell.position.y = 2.6;
      g.add(bell);
      addGlowLamp(g, 0, 1.9, 2.0, 0xffd28d, 1.9);
      addBeacon(spot, g, 6.4);
    } else if (spot.kind === 'wisteria_tunnel') {
      for (let z = -3.6; z <= 3.6; z += 2.4) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.18, 6, 18, Math.PI), mats.cedarDark);
        arch.position.set(0, 0.2, z);
        g.add(arch);
        for (let k = -2.2; k <= 2.2; k += 0.9) {
          const vine = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.8 + Math.abs(k) * 0.2, 6), wisteriaMat);
          vine.rotation.x = Math.PI;
          vine.position.set(k, 2.75 - Math.abs(k) * 0.16, z);
          g.add(vine);
        }
      }
      addGlowLamp(g, 0, 3.2, 0, 0xd9b3ff, 2.4);
      addBeacon(spot, g, 5.1);
    } else if (spot.kind === 'bamboo_teahouse') {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 5.2), mats.cedarWood);
      platform.position.y = 0.65;
      g.add(platform);
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 2.4, 3.2),
        new THREE.MeshBasicMaterial({ color: '#ffd99d' }),
      );
      house.position.y = 2.1;
      g.add(house);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.5, 4), mats.roofTile);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.95;
      g.add(roof);
      for (let i = 0; i < 6; i++) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.6 + (i % 2) * 1.4, 6), bambooMat);
        stalk.position.set(-2.6 + i * 0.4, 2.8, -2.0 + (i % 2) * 0.6);
        g.add(stalk);
      }
      addGlowLamp(g, 1.9, 2.2, 2.1, 0xffc878, 2.2);
      addBeacon(spot, g, 5.8);
    } else if (spot.kind === 'star_pier') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 9.6), mats.cedarWood);
      deck.position.y = 0.42;
      g.add(deck);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.55, 8), mats.brass);
      scope.rotation.x = 0.72;
      scope.position.set(0, 1.7, -3.2);
      g.add(scope);
      addGlowLamp(g, -1.1, 1.3, -4.4, 0xffdf99, 1.6);
      addGlowLamp(g, 1.1, 1.3, -4.4, 0xffdf99, 1.6);
      addBeacon(spot, g, 4.4);
    } else if (spot.kind === 'windmill_isle') {
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 1.2, 10), mats.stoneBridge);
      rock.position.y = 0.4;
      g.add(rock);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.35, 6.4, 10), mats.fabricCream);
      tower.position.y = 4.0;
      g.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.4, 10), mats.coatBurgundy);
      cap.position.y = 7.7;
      g.add(cap);
      windmillSails = new THREE.Group();
      windmillSails.position.set(0, 5.6, 1.75);
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i * Math.PI) / 2;
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.1), mats.cedarDark);
        spar.position.y = 2.1;
        arm.add(spar);
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 3.2), mats.fabricCream);
        sail.position.set(0.45, 2.3, 0.06);
        sail.material.side = THREE.DoubleSide;
        arm.add(sail);
        windmillSails.add(arm);
      }
      g.add(windmillSails);
      addGlowLamp(g, 0, 2.2, 2.4, 0xffca7a, 2.1);
      addBeacon(spot, g, 9.6);
    } else if (spot.kind === 'heart_reef') {
      for (const s of [-1, 1]) {
        const stackCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 3.8, -0.4, 0),
          new THREE.Vector3(s * 4.4, 3.2, 0),
          new THREE.Vector3(s * 1.9, 5.6, 0),
          new THREE.Vector3(0, 4.4, 0),
        ]);
        const arch = new THREE.Mesh(new THREE.TubeGeometry(stackCurve, 14, 0.92, 8, false), mats.stoneBridge);
        g.add(arch);
      }
      addGlowLamp(g, 0, 1.2, 0, 0xff9fb0, 2.6);
      addBeacon(spot, g, 7.2);
    } else if (spot.kind === 'swan_fountain') {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.45, 16), marbleMat);
      floor.position.y = 0.25;
      g.add(floor);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8), marbleMat);
        col.position.set(Math.cos(a) * 3.1, 2.2, Math.sin(a) * 3.1);
        g.add(col);
      }
      const dome = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.24, 8, 24), marbleMat);
      dome.rotation.x = Math.PI / 2;
      dome.position.y = 4.0;
      g.add(dome);
      addGlowLamp(g, 0, 1.4, 0, 0xffe09c, 2.6);
      addBeacon(spot, g, 5.8);
    } else if (spot.kind === 'rainbow_cliff') {
      const seaArch = new THREE.Mesh(new THREE.TorusGeometry(8.2, 1.85, 8, 22, Math.PI), mats.stoneBridge);
      seaArch.position.y = -0.2;
      g.add(seaArch);
      const rainbowColors = ['#f58e8e', '#f7cb88', '#8ad6a6', '#8ab8f5', '#c39cf2'];
      rainbowColors.forEach((col, i) => {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(5.6 - i * 0.28, 0.14, 6, 28, Math.PI),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.42 }),
        );
        arc.position.set(0, 0.1, 0.4);
        g.add(arc);
      });
      addGlowLamp(g, 0, 1.6, 0, 0xffd5a2, 2.6);
      addBeacon(spot, g, 10.6);
    }

    const ptLight = new THREE.PointLight(0xffcb82, 2.8, 18, 1.5);
    ptLight.position.set(0, 3.0, 0);
    g.add(ptLight);
    lanternLights.push(ptLight);

    scene.add(g);
  }

  return { windmillSails, checkInBeacons };
}

export function buildLakeWorld(mats: WorldMaterials, scene: THREE.Scene): WorldHandles {
  const lanternLights: THREE.PointLight[] = [];
  const lanternGlowSprites: THREE.Sprite[] = [];

  const boat = buildRowboat(mats, scene);
  lanternLights.push(boat.bowLight);
  lanternGlowSprites.push(boat.bowGlowSprite);

  buildStoneArchBridge(mats, scene, lanternLights, lanternGlowSprites);
  buildFloatingPavilionPier(mats, scene, lanternLights, lanternGlowSprites);
  buildFlowerBoatDock(mats, scene, lanternLights, lanternGlowSprites);
  buildToriiShrineLandmark(mats, scene, lanternLights, lanternGlowSprites);
  const lighthouseBeam = buildLighthouseLandmark(mats, scene, lanternLights, lanternGlowSprites);
  const waterfallData = buildWaterfallLandmark(mats, scene);
  const swayFoliage = buildKarstIslandsAndFoliage(mats, scene, lanternGlowSprites);
  const godRayData = buildGodRays(scene);
  const checkInData = buildCheckInLandmarks(mats, scene, lanternLights, lanternGlowSprites);

  const gates = buildLanternGates(mats, scene);
  const ambientLanterns = buildAmbientLanterns(mats, scene);
  const fireflyData = buildFireflies(mats, scene);
  const sakuraData = buildSakuraPetals(scene);
  const birds = buildSoaringBirds(mats, scene);
  const swans = buildSwans(mats, scene);
  const leapingFish = buildLeapingKoi(scene);
  const swimmingFishData = buildSwimmingFish(scene);
  const duckData = buildMandarinDucks(mats, scene);
  const butterflyData = buildButterflies(scene);
  const dragonflyData = buildDragonflies(scene);
  const turtleData = buildTurtles(mats, scene);
  const shootingStars = buildShootingStars(scene);

  return {
    boat,
    gates,
    ambientLanterns,
    lanternLights,
    lanternGlowSprites,
    fireflies: fireflyData.points,
    fireflyBasePositions: fireflyData.basePositions,
    sakuraPetals: sakuraData.points,
    sakuraBasePositions: sakuraData.basePositions,
    lighthouseBeam,
    waterfallMist: waterfallData.points,
    waterfallBasePositions: waterfallData.basePositions,
    birds,
    swans,
    leapingFish,
    swimmingFish: swimmingFishData.fish,
    ducks: duckData.ducks,
    butterflies: butterflyData.butterflies,
    dragonflies: dragonflyData.dragonflies,
    turtles: turtleData.turtles,
    shootingStars,
    godRays: godRayData.group,
    godRayMaterials: godRayData.materials,
    windmillSails: checkInData.windmillSails,
    checkInBeacons: checkInData.checkInBeacons,
    swayFoliage,
    dispose: () => {
      fireflyData.points.geometry.dispose();
      (fireflyData.points.material as THREE.Material).dispose();
      sakuraData.points.geometry.dispose();
      (sakuraData.points.material as THREE.Material).dispose();
      waterfallData.points.geometry.dispose();
      (waterfallData.points.material as THREE.Material).dispose();
      boat.fishingRig.line.geometry.dispose();
      (boat.fishingRig.line.material as THREE.Material).dispose();
      boat.heartBurst.geometry.dispose();
      (boat.heartBurst.material as THREE.Material).dispose();
      swimmingFishData.dispose();
      duckData.dispose();
      butterflyData.dispose();
      dragonflyData.dispose();
      turtleData.dispose();
    },
  };
}
