import * as THREE from 'three';
import {
  CHECKIN_SPOTS,
  DEFAULT_AVATAR_CUSTOMIZATION,
  ISLAND_COLLIDERS,
  LANTERN_GATES,
  islandWalkHeightAt,
  type CheckInSpot,
  type GateDefinition,
} from '../game/rules';
import {
  buildLakeNpcs,
  buildLoveCreatures,
  buildSlalomBuoys,
  createChibiPersonRig,
  type ChibiPersonRig,
  type LoveCreatureVisual,
  type NpcVisual,
  type SlalomBuoyVisual,
} from './creaturesAndNpcs';
import type { WorldMaterials } from './materials';
import { lakebedHeightAt } from './waterAndSky';

export const BOAT_SCALE = 1.42;

export const BOAT_METRICS = {
  deckFloorY: 0.06 * BOAT_SCALE,
  foredeckTopY: 0.64 * BOAT_SCALE,
  seatCushionTopY: 0.385 * BOAT_SCALE,
  seatZ: 0.24 * BOAT_SCALE,
  teaTableTopY: 0.34 * BOAT_SCALE,
  galleyTableTopY: 0.38 * BOAT_SCALE,
  berthCenterZ: 1.23 * BOAT_SCALE,
  berthPlatformTopY: 0.34 * BOAT_SCALE,
  berthMattressTopY: 0.43 * BOAT_SCALE,
  berthQuiltTopY: 0.472 * BOAT_SCALE,
  berthPillowTopY: 0.515 * BOAT_SCALE,
  berthPillowZ: 1.68 * BOAT_SCALE,
  pillowOffsetX: 0.22 * BOAT_SCALE,
};

export interface FishingRig {
  group: THREE.Group;
  rodPivot: THREE.Group;
  rodTipLocal: THREE.Vector3;
  bobber: THREE.Mesh;
  line: THREE.Line;
}

export interface CookingRig {
  group: THREE.Group;
  emberMesh: THREE.Mesh;
  emberLight: THREE.PointLight;
  pot: THREE.Mesh;
  steamPuffs: THREE.Sprite[];
}

export interface SleepingBerthRig {
  group: THREE.Group;
  canopyLight: THREE.PointLight;
  glowSprite: THREE.Sprite;
  curtains: THREE.Mesh[];
}

export interface BaitFishRig {
  group: THREE.Group;
  tailPivot: THREE.Group;
  dispose: () => void;
}

export type PersonRig = ChibiPersonRig;

export interface MusicRig {
  group: THREE.Group;
  glowSprite: THREE.Sprite;
}

export interface WishingBellRig {
  group: THREE.Group;
  bellPivot: THREE.Group;
}

export interface WaterPetalVisual {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  speed: number;
  yOffset: number;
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
  partnerOneRig: PersonRig;
  partnerTwoRig: PersonRig;
  partnerTwoVisibleGroup: THREE.Group;
  fishingRig: FishingRig;
  teaSet: THREE.Group;
  cookingRig: CookingRig;
  sleepingBerth: SleepingBerthRig;
  musicRig: MusicRig;
  wishingBell: WishingBellRig;
  waterPetals: THREE.Group;
  waterPetalItems: WaterPetalVisual[];
  feedRipples: THREE.Group;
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
  group: THREE.Group;
  tailPivot: THREE.Group;
  baseX: number;
  baseZ: number;
  heading: number;
  phase: number;
  cycle: number;
  jumpHeight: number;
  jumpSpan: number;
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

export interface FireworkBurstVisual {
  points: THREE.Points;
  velocities: Float32Array;
  origin: THREE.Vector3;
  active: boolean;
  age: number;
  duration: number;
}

export interface WorldHandles {
  boat: BoatRig;
  roamAvatarRig: ChibiPersonRig;
  loveCreatures: LoveCreatureVisual[];
  npcs: NpcVisual[];
  slalomBuoys: SlalomBuoyVisual[];
  diveBubbles: THREE.Points;
  swimRipples: THREE.Mesh[];
  swimFoam: THREE.Points;
  heartBirds: { group: THREE.Group; wings: THREE.Object3D[] };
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
  baitFish: BaitFishRig;
  ducks: DuckVisual[];
  butterflies: ButterflyVisual[];
  dragonflies: DragonflyVisual[];
  turtles: TurtleVisual[];
  shootingStars: ShootingStarVisual[];
  fireworks: FireworkBurstVisual[];
  interactiveObjects: THREE.Object3D[];
  godRays: THREE.Group;
  godRayMaterials: THREE.MeshBasicMaterial[];
  windmillSails: THREE.Group | null;
  checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }>;
  swings: Array<{ pivot: THREE.Group; seat: THREE.Mesh; spotId: string; phase: number; boostTimer: number }>;
  benches: Array<{ group: THREE.Group; seatY: number; spotId: string }>;
  collectibles: Array<{ group: THREE.Group; spotId: string; baseY: number; phase: number; collected: boolean }>;
  shoreBoats: Array<{ group: THREE.Group; phase: number }>;
  splashParticles: {
    points: THREE.Points;
    velocities: Float32Array;
    ages: Float32Array;
    maxAge: number;
    cursor: number;
  };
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

  // Enlarge boat hull & furniture proportionally while keeping chibi characters at natural 1:1 scale
  const hullScale = new THREE.Group();
  hullScale.scale.setScalar(BOAT_SCALE);
  hullTilt.add(hullScale);

  const hullGeo = buildCurvedHullGeometry();
  const hullMat = mats.cedarWood.clone();
  hullMat.side = THREE.DoubleSide;
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  hullScale.add(hull);

  for (let p = -3; p <= 3; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 2.8), mats.cedarDark);
    plank.position.set(p * 0.145, 0.04, 0.14);
    plank.receiveShadow = true;
    hullScale.add(plank);
  }

  for (let i = -3; i <= 3; i++) {
    const widthScale = 0.84 - Math.abs(i) * 0.085;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(widthScale, 0.026, 6, 18, Math.PI), mats.cedarDark);
    rib.position.set(0, 0.41, i * 0.54);
    rib.rotation.z = Math.PI;
    rib.scale.set(1, 0.62, 1);
    hullScale.add(rib);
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
    hullScale.add(rail);

    const brassInlay = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.017, 6, false), mats.brass);
    brassInlay.position.set(side * 0.046, -0.012, 0);
    hullScale.add(brassInlay);

    // Lower hull waterline brass accent strip
    const waterTrim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, -2.32),
      new THREE.Vector3(side * 0.7, 0.24, -1.2),
      new THREE.Vector3(side * 0.96, 0.19, 0),
      new THREE.Vector3(side * 0.82, 0.23, 1.32),
      new THREE.Vector3(0, 0.38, 2.34),
    ]);
    hullScale.add(new THREE.Mesh(new THREE.TubeGeometry(waterTrim, 22, 0.012, 5, false), mats.brass));
  }

  // Solid raised bow foredeck & curved solid stern quarter-deck + transom cap (zero hollow rear gap!)
  const foredeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.74, 0.08, 3), mats.cedarDark);
  foredeck.position.set(0, 0.6, -1.78);
  foredeck.rotation.y = Math.PI;
  foredeck.receiveShadow = true;
  hullScale.add(foredeck);

  const sternDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.44, 0.12, 16), mats.cedarDark);
  sternDeck.scale.set(1.02, 1, 0.68);
  sternDeck.position.set(0, 0.56, 2.04);
  sternDeck.receiveShadow = true;
  hullScale.add(sternDeck);

  const sternTransom = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 0.08), mats.cedarWood);
  sternTransom.position.set(0, 0.36, 2.38);
  sternTransom.rotation.x = 0.2;
  sternTransom.castShadow = true;
  hullScale.add(sternTransom);

  const sternBrassRail = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 6, 16, Math.PI), mats.brass);
  sternBrassRail.position.set(0, 0.76, 2.38);
  sternBrassRail.rotation.x = 0.25;
  hullScale.add(sternBrassRail);

  // Sculpted lotus/brass prow finial
  const prowBand = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 10), mats.brass);
  prowBand.position.set(0, 0.94, -2.52);
  prowBand.rotation.x = -0.34;
  hullScale.add(prowBand);

  const prowFinial = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), mats.brass);
  prowFinial.position.set(0, 1.13, -2.6);
  hullScale.add(prowFinial);

  // Shared grounded leg helper so every table, bench, and bed frame rests flush on floorboards (y = 0.06)
  const addGroundedLeg = (parent: THREE.Object3D, x: number, z: number, topY: number, bottomY = 0.06, radius = 0.022) => {
    const h = Math.max(0.05, topY - bottomY);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.92, h, 8), mats.cedarDark);
    leg.position.set(x, bottomY + h * 0.5, z);
    leg.castShadow = true;
    parent.add(leg);
  };

  // ========================================================================
  // ZONE 1: BOW FOREDECK (centered lantern hook flange, bell base, rope coil)
  // ========================================================================
  const hookFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.032, 10), mats.brass);
  hookFlange.position.set(0, 0.656, -1.94);
  hullScale.add(hookFlange);

  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.65, -1.94),
    new THREE.Vector3(0, 1.08, -2.24),
    new THREE.Vector3(0, 1.28, -2.56),
    new THREE.Vector3(0, 1.22, -2.78),
  ]);
  const hookPole = new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.018, 8, false), mats.wroughtIron);
  hookPole.castShadow = true;
  hullScale.add(hookPole);

  const ropeCoil = new THREE.Group();
  ropeCoil.position.set(0.24, 0.642, -1.58);
  for (let r = 0; r < 3; r++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.095 + r * 0.026, 0.016, 6, 18), mats.ropeMat);
    loop.rotation.x = Math.PI / 2;
    loop.position.y = 0.016 + r * 0.012;
    ropeCoil.add(loop);
  }
  hullScale.add(ropeCoil);

  for (const side of [-1, 1]) {
    const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.052, 0.14), mats.brass);
    cleat.position.set(side * 0.42, 0.665, -1.72);
    hullScale.add(cleat);
  }

  // Soft warm amber bow lantern (tuned so wood/water never blow out white)
  const bowLanternSwing = new THREE.Group();
  bowLanternSwing.position.set(0, 1.22, -2.78);
  hullScale.add(bowLanternSwing);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6), mats.brass);
  chain.position.y = -0.075;
  bowLanternSwing.add(chain);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 8), mats.wroughtIron);
  lanternCap.position.y = -0.18;
  bowLanternSwing.add(lanternCap);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.085, 0.21, 8),
    new THREE.MeshStandardMaterial({
      color: '#f2cb8a',
      emissive: '#e09b4b',
      emissiveIntensity: 0.68,
      roughness: 0.42,
      transparent: true,
      opacity: 0.88,
    }),
  );
  lanternGlass.position.y = -0.33;
  lanternGlass.renderOrder = 2;
  bowLanternSwing.add(lanternGlass);

  for (let m = 0; m < 4; m++) {
    const ma = (m / 4) * Math.PI * 2 + Math.PI / 4;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 5), mats.wroughtIron);
    rib.position.set(Math.cos(ma) * 0.092, -0.33, Math.sin(ma) * 0.092);
    bowLanternSwing.add(rib);
  }

  const lanternCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffcf86' }),
  );
  lanternCore.position.y = -0.35;
  bowLanternSwing.add(lanternCore);

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.078, 0.044, 8), mats.wroughtIron);
  lanternBase.position.y = -0.45;
  bowLanternSwing.add(lanternBase);

  const bowLight = new THREE.PointLight(0xf0a858, 2.8, 18, 1.7);
  bowLight.position.set(0, -0.34, 0);
  bowLanternSwing.add(bowLight);

  const bowGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xf5b86c,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  bowGlowSprite.scale.set(1.15, 1.15, 1);
  bowGlowSprite.position.set(0, -0.34, 0);
  bowLanternSwing.add(bowGlowSprite);

  // ========================================================================
  // ZONE 2: MIDSHIP ROWING & SIGHTSEEING LOUNGE (grounded bench, low tea table, wall lute cradle)
  // ========================================================================
  const rowBench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.052, 0.4), mats.cedarWood);
  rowBench.position.set(0, 0.30, 0.24);
  rowBench.castShadow = true;
  rowBench.receiveShadow = true;
  hullScale.add(rowBench);
  addGroundedLeg(hullScale, -0.58, 0.14, 0.275, 0.06, 0.025);
  addGroundedLeg(hullScale, 0.58, 0.14, 0.275, 0.06, 0.025);
  addGroundedLeg(hullScale, -0.58, 0.34, 0.275, 0.06, 0.025);
  addGroundedLeg(hullScale, 0.58, 0.34, 0.275, 0.06, 0.025);

  const rowCushionMat = new THREE.MeshStandardMaterial({ color: '#e6d8c3', roughness: 0.92 });
  const rowCushion = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.36), rowCushionMat);
  rowCushion.position.set(0, 0.355, 0.24);
  rowCushion.receiveShadow = true;
  hullScale.add(rowCushion);

  // Decorative side throw pillows tucked outside the seated characters' zone (±0.54)
  const pillow1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), mats.coatBurgundy);
  pillow1.rotation.z = Math.PI / 2;
  pillow1.rotation.y = 0.28;
  pillow1.position.set(-0.56, 0.425, 0.30);
  hullScale.add(pillow1);

  const pillow2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), mats.coatCamel);
  pillow2.rotation.z = Math.PI / 2;
  pillow2.rotation.y = -0.32;
  pillow2.position.set(0.56, 0.425, 0.30);
  hullScale.add(pillow2);

  // Forward starboard sightseeing bench (paired beside the port galley corner)
  const sideBench = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 0.38), mats.cedarWood);
  sideBench.position.set(0.32, 0.30, -0.82);
  sideBench.castShadow = true;
  sideBench.receiveShadow = true;
  hullScale.add(sideBench);
  addGroundedLeg(hullScale, 0.10, -0.68, 0.276, 0.06, 0.022);
  addGroundedLeg(hullScale, 0.54, -0.68, 0.276, 0.06, 0.022);
  addGroundedLeg(hullScale, 0.10, -0.96, 0.276, 0.06, 0.022);
  addGroundedLeg(hullScale, 0.54, -0.96, 0.276, 0.06, 0.022);

  const sideBenchCushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.056, 0.34), rowCushionMat);
  sideBenchCushion.position.set(0.32, 0.354, -0.82);
  sideBenchCushion.receiveShadow = true;
  hullScale.add(sideBenchCushion);

  const blanket = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), mats.coatBurgundy);
  blanket.rotation.y = Math.PI / 2;
  blanket.rotation.z = Math.PI / 2;
  blanket.scale.set(0.82, 1, 1.1);
  blanket.position.set(0.44, 0.425, -0.86);
  hullScale.add(blanket);

  // Low Cedar Tea Table planted flush on deck floorboards (surface top = 0.34)
  const teaTable = new THREE.Group();
  teaTable.position.set(0, 0, -0.26);
  const teaTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.34), mats.cedarWood);
  teaTop.position.y = 0.322;
  teaTop.castShadow = true;
  teaTop.receiveShadow = true;
  teaTable.add(teaTop);
  addGroundedLeg(teaTable, -0.23, -0.13, 0.304, 0.06, 0.02);
  addGroundedLeg(teaTable, 0.23, -0.13, 0.304, 0.06, 0.02);
  addGroundedLeg(teaTable, -0.23, 0.13, 0.304, 0.06, 0.02);
  addGroundedLeg(teaTable, 0.23, 0.13, 0.304, 0.06, 0.02);
  hullScale.add(teaTable);

  // Lotus porcelain vase seated flat on forward starboard corner coaster (y = 0.382)
  const vaseCoaster = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.014, 12), mats.cedarDark);
  vaseCoaster.position.set(0.18, 0.388, -0.74);
  hullScale.add(vaseCoaster);

  const vaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.062, 0.056),
    new THREE.Vector2(0.052, 0.12),
    new THREE.Vector2(0.030, 0.165),
    new THREE.Vector2(0.036, 0.185),
  ];
  const vase = new THREE.Mesh(new THREE.LatheGeometry(vaseProfile, 12), mats.fabricCream);
  vase.position.set(0.18, 0.395, -0.74);
  hullScale.add(vase);

  for (let p = 0; p < 5; p++) {
    const pa = (p / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.034, 7, 6), mats.lotusPetal);
    petal.scale.set(0.65, 1.3, 0.35);
    petal.position.set(0.18 + Math.cos(pa) * 0.026, 0.60, -0.74 + Math.sin(pa) * 0.026);
    petal.rotation.y = -pa;
    petal.rotation.x = 0.45;
    hullScale.add(petal);
  }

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
  hullScale.add(leftOarPivot);
  hullScale.add(rightOarPivot);

  const partnerOneRig = createChibiPersonRig(
    mats,
    { ...DEFAULT_AVATAR_CUSTOMIZATION, hairStyle: 'short_curl', outfitColor: '#2a3a4c', accessory: 'scarf' },
    -0.04,
  );
  const partnerOne = partnerOneRig.group;
  // Torso bottom rests flush on enlarged midship cushion top (BOAT_METRICS.seatCushionTopY)
  partnerOne.position.set(-BOAT_METRICS.pillowOffsetX, BOAT_METRICS.seatCushionTopY, BOAT_METRICS.seatZ);
  hullTilt.add(partnerOne);

  const partnerTwoVisibleGroup = new THREE.Group();
  const partnerTwoRig = createChibiPersonRig(
    mats,
    { ...DEFAULT_AVATAR_CUSTOMIZATION, hairStyle: 'long', outfitColor: '#c46f7b', accessory: 'flower_crown' },
    0.04,
  );
  const partnerTwo = partnerTwoRig.group;
  partnerTwo.position.set(BOAT_METRICS.pillowOffsetX, BOAT_METRICS.seatCushionTopY, BOAT_METRICS.seatZ);
  partnerTwoVisibleGroup.add(partnerTwo);
  partnerTwoVisibleGroup.visible = false;
  hullTilt.add(partnerTwoVisibleGroup);

  // Brass Gunwale Fishing Rod Socket mounted solidly to starboard rail (zero floating rod!)
  const rodHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.18, 10), mats.brass);
  rodHolder.position.set(0.95, 0.56, -0.10);
  rodHolder.rotation.set(0.32, 0, -0.22);
  hullScale.add(rodHolder);

  // 3D Bamboo Fishing Rig (pivots cleanly out of the brass gunwale socket!)
  const fishingGroup = new THREE.Group();
  fishingGroup.visible = false;
  const rodPivot = new THREE.Group();
  rodPivot.position.set(0.95, 0.62, -0.10);
  rodPivot.rotation.set(0.45, -0.35, -0.2);

  const rodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0),
    new THREE.Vector3(0.32, 0.52, -0.75),
    new THREE.Vector3(0.62, 0.88, -1.55),
    new THREE.Vector3(0.82, 1.0, -2.35),
  ]);
  const rodMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rodCurve, 18, 0.02, 6, false),
    mats.cedarDark,
  );
  rodMesh.castShadow = true;
  rodPivot.add(rodMesh);

  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.042, 10), mats.brass);
  reel.rotation.z = Math.PI / 2;
  reel.position.set(0.11, 0.18, -0.28);
  rodPivot.add(reel);

  fishingGroup.add(rodPivot);
  hullScale.add(fishingGroup);

  const rodTipLocal = new THREE.Vector3(0.82, 1.0, -2.35);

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

  // Lotus Tea Set resting flush on the low cedar tea table (y = 0.34)
  const teaSet = new THREE.Group();
  teaSet.position.set(0, 0.34, -0.26);
  teaSet.visible = true;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.28), mats.cedarDark);
  tray.position.y = 0.011;
  tray.castShadow = true;
  tray.receiveShadow = true;
  teaSet.add(tray);

  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.fabricCream);
  teapot.scale.set(1, 0.78, 1);
  teapot.position.set(-0.04, 0.074, -0.02);
  teaSet.add(teapot);
  const potLid = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mats.brass);
  potLid.position.set(-0.04, 0.132, -0.02);
  teaSet.add(potLid);
  const potSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.022, 0.068, 6), mats.fabricCream);
  potSpout.rotation.z = -0.78;
  potSpout.position.set(0.036, 0.082, -0.02);
  teaSet.add(potSpout);

  // Two ceramic cups resting cleanly inside the tray
  [-0.145, 0.145].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.023, 0.044, 10), mats.fabricCream);
    cup.position.set(cx, 0.044, 0.065);
    teaSet.add(cup);
    const teaLiquid = new THREE.Mesh(
      new THREE.CircleGeometry(0.025, 10),
      new THREE.MeshBasicMaterial({ color: '#d49a4e' }),
    );
    teaLiquid.rotation.x = -Math.PI / 2;
    teaLiquid.position.set(cx, 0.067, 0.065);
    teaSet.add(teaLiquid);
  });

  // Small ceramic honey/tea bottle grounded on tray back corner
  const teaBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.082, 10), mats.lotusPetal);
  teaBottle.position.set(0.14, 0.063, -0.06);
  teaSet.add(teaBottle);
  const bottleCork = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8), mats.cedarWood);
  bottleCork.position.set(0.14, 0.112, -0.06);
  teaSet.add(bottleCork);
  hullScale.add(teaSet);

  // ========================================================================
  // ZONE 3: GALLEY COOKING CORNER (4-legged table, iron-footed brazier, grounded pot+lid, spice bottles & wall-mounted knife rack!)
  // ========================================================================
  const cookingGroup = new THREE.Group();
  cookingGroup.position.set(-0.34, 0, -0.86);

  // Solid 4-legged cedar cooking table seated flush on floorboards (y = 0.06 -> top y = 0.38)
  const galleyTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, 0.44), mats.cedarWood);
  galleyTop.position.y = 0.362;
  galleyTop.castShadow = true;
  galleyTop.receiveShadow = true;
  cookingGroup.add(galleyTop);
  addGroundedLeg(cookingGroup, -0.23, -0.17, 0.344, 0.06, 0.022);
  addGroundedLeg(cookingGroup, 0.23, -0.17, 0.344, 0.06, 0.022);
  addGroundedLeg(cookingGroup, -0.23, 0.17, 0.344, 0.06, 0.022);
  addGroundedLeg(cookingGroup, 0.23, 0.17, 0.344, 0.06, 0.022);

  // Lower wooden storage shelf connecting galley legs (real structure & gravity!)
  const galleyShelf = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.024, 0.34), mats.cedarDark);
  galleyShelf.position.y = 0.17;
  cookingGroup.add(galleyShelf);

  const stoveMat = new THREE.MeshStandardMaterial({ color: '#453530', roughness: 0.85 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#bf7344', roughness: 0.36, metalness: 0.72 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#e86830',
    emissive: '#d84a16',
    emissiveIntensity: 0.42,
    roughness: 0.72,
  });

  // Charcoal brazier with 3 wrought-iron feet resting flush on tabletop (y = 0.38)
  const stoveX = -0.11;
  const stoveZ = -0.02;
  for (let f = 0; f < 3; f++) {
    const fa = (f / 3) * Math.PI * 2;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.036, 6), mats.wroughtIron);
    foot.position.set(stoveX + Math.cos(fa) * 0.095, 0.398, stoveZ + Math.sin(fa) * 0.095);
    cookingGroup.add(foot);
  }
  const stoveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.145, 0.125, 12), stoveMat);
  stoveBody.position.set(stoveX, 0.472, stoveZ);
  stoveBody.castShadow = true;
  cookingGroup.add(stoveBody);

  const ironGrate = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 14), mats.wroughtIron);
  ironGrate.rotation.x = Math.PI / 2;
  ironGrate.position.set(stoveX, 0.538, stoveZ);
  cookingGroup.add(ironGrate);

  const emberMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.028, 10), emberMat);
  emberMesh.position.set(stoveX, 0.528, stoveZ);
  cookingGroup.add(emberMesh);

  const emberLight = new THREE.PointLight(0xf07838, 0.34, 2.8, 1.8);
  emberLight.position.set(stoveX, 0.62, stoveZ);
  cookingGroup.add(emberLight);

  // Copper cooking pot/pan seated directly ON the iron grate (y = 0.538 + 0.05 = 0.588)
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.10, 14), copperMat);
  pot.position.set(stoveX, 0.588, stoveZ);
  pot.castShadow = true;
  cookingGroup.add(pot);

  // Pan handle firmly attached to the side of the pot
  const potHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 6), mats.cedarDark);
  potHandle.rotation.z = Math.PI / 2 - 0.18;
  potHandle.position.set(0.165, 0.02, 0);
  pot.add(potHandle);

  // Wooden lid seated DIRECTLY on pot rim (relative y = 0.062, NOT 0.345!)
  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.122, 0.042, 14), mats.cedarDark);
  lid.position.y = 0.068;
  pot.add(lid);
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mats.brass);
  lidKnob.position.y = 0.096;
  pot.add(lidKnob);

  // Wooden cutting board resting FLAT on galley tabletop (y = 0.38 + 0.01 = 0.39)
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), mats.cedarWood);
  board.position.set(0.14, 0.39, 0.09);
  board.rotation.y = 0.12;
  board.receiveShadow = true;
  cookingGroup.add(board);

  // Two grounded ceramic seasoning bottles on galley tabletop (y = 0.38)
  const spiceBottleA = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.09, 10), mats.fabricCream);
  spiceBottleA.position.set(0.13, 0.425, -0.11);
  cookingGroup.add(spiceBottleA);
  const spiceCapA = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), mats.cedarDark);
  spiceCapA.position.set(0.13, 0.478, -0.11);
  cookingGroup.add(spiceCapA);

  const spiceBottleB = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.072, 10), mats.coatBurgundy);
  spiceBottleB.position.set(0.205, 0.416, -0.08);
  cookingGroup.add(spiceBottleB);
  const spiceCapB = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 8), mats.brass);
  spiceCapB.position.set(0.205, 0.46, -0.08);
  cookingGroup.add(spiceCapB);

  // Wall-mounted Knife Rack bolted straight onto the port gunwale inner rail (zero floating knife!)
  const knifeRack = new THREE.Group();
  knifeRack.position.set(-0.74, 0.56, -0.84);
  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.075, 0.24), mats.cedarDark);
  knifeRack.add(rackBack);
  const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), mats.brass);
  rackBar.rotation.x = Math.PI / 2;
  rackBar.position.set(0.028, 0.01, 0);
  knifeRack.add(rackBar);
  const hookPin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.028, 6), mats.brass);
  hookPin.rotation.z = Math.PI / 2;
  hookPin.position.set(0.04, 0.01, 0.0);
  knifeRack.add(hookPin);
  // Chef knife hanging vertically DOWN from the brass hook on the rack
  const knifeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 0.026), mats.cedarWood);
  knifeHandle.position.set(0.046, -0.026, 0.0);
  knifeRack.add(knifeHandle);
  const knifeBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.13, 0.036),
    new THREE.MeshStandardMaterial({ color: '#d0d5dd', roughness: 0.24, metalness: 0.85 }),
  );
  knifeBlade.position.set(0.046, -0.125, 0.004);
  knifeRack.add(knifeBlade);
  hullScale.add(knifeRack);

  const steamPuffs: THREE.Sprite[] = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color: 0xfff3e6,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    sp.position.set(stoveX, 0.72 + i * 0.12, stoveZ);
    sp.scale.set(0.18 + i * 0.05, 0.18 + i * 0.05, 1);
    cookingGroup.add(sp);
    steamPuffs.push(sp);
  }
  hullScale.add(cookingGroup);

  const cookingRig: CookingRig = {
    group: cookingGroup,
    emberMesh,
    emberLight,
    pot,
    steamPuffs,
  };

  // ========================================================================
  // ZONE 4: COMPACT STERN SLEEPING BERTH (lowered canopy, grounded frame legs, rich matte linen, gentle amber lamp!)
  // ========================================================================
  const berthGroup = new THREE.Group();
  berthGroup.position.set(0, 0.34, 1.23);
  berthGroup.userData.interact = 'sleep';

  // Solid wooden bed platform + 4 sturdy corner legs seated flush on hull floorboards (y = 0.06)
  const bedPlatform = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 1.34), mats.cedarDark);
  bedPlatform.position.y = -0.03;
  bedPlatform.castShadow = true;
  bedPlatform.receiveShadow = true;
  berthGroup.add(bedPlatform);

  for (const [lx, lz] of [[-0.46, -0.58], [0.46, -0.58], [-0.42, 0.56], [0.42, 0.56]]) {
    // Platform bottom is at world 0.28, hull floor is 0.06 -> leg length 0.22
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.22, 8), mats.cedarDark);
    leg.position.set(lx, -0.17, lz);
    leg.castShadow = true;
    berthGroup.add(leg);
  }

  // Low wooden headboard & footboard rails giving comfortable full-body clearance
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 0.04), mats.cedarWood);
  headboard.position.set(0, 0.12, 0.68);
  berthGroup.add(headboard);
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.13, 0.04), mats.cedarWood);
  footboard.position.set(0, 0.065, -0.68);
  berthGroup.add(footboard);

  // Matte woven linen materials (roughness 0.92+ so fabric & wood never blow out white!)
  const mattressMat = new THREE.MeshStandardMaterial({ color: '#ddd0bd', roughness: 0.94, metalness: 0.0 });
  const quiltMat = new THREE.MeshStandardMaterial({ color: '#9c5664', roughness: 0.92, metalness: 0.0 });
  const silkCanopyMat = new THREE.MeshStandardMaterial({
    color: '#e0ccb6',
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
  });

  // Mattress: top is local 0.09 -> world 0.34 + 0.09 = 0.43 (matches BOAT_METRICS.berthMattressTopY)
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 1.32), mattressMat);
  mattress.position.y = 0.045;
  mattress.receiveShadow = true;
  berthGroup.add(mattress);

  // Folded quilt over lower half: top local 0.132 -> world 0.472 (matches BOAT_METRICS.berthQuiltTopY)
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.044, 0.62), quiltMat);
  quilt.position.set(0, 0.11, -0.31);
  quilt.receiveShadow = true;
  berthGroup.add(quilt);

  // Two plump pillows at stern end (local z = 0.45 -> world z = 1.68, top world = 0.515)
  [-0.22, 0.22].forEach((px, idx) => {
    const sleepPillow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.21, 6, 10),
      idx === 0 ? mattressMat : mats.lotusPetal,
    );
    sleepPillow.rotation.z = Math.PI / 2;
    sleepPillow.position.set(px, 0.12, 0.45);
    berthGroup.add(sleepPillow);
  });

  // Compact lowered cedar canopy posts (ONLY 0.76m tall — fits snugly inside hull width!)
  const postCoords: Array<[number, number]> = [
    [-0.50, -0.58],
    [0.50, -0.58],
    [-0.46, 0.56],
    [0.46, 0.56],
  ];
  for (const [cx, cz] of postCoords) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.78, 8), mats.cedarDark);
    post.position.set(cx, 0.39, cz);
    post.castShadow = true;
    berthGroup.add(post);
  }

  for (const rz of [-0.58, -0.01, 0.56]) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.49, 0.016, 6, 18, Math.PI),
      mats.cedarDark,
    );
    hoop.position.set(0, 0.76, rz);
    hoop.scale.set(1.0, 0.28, 1.0);
    berthGroup.add(hoop);
  }

  const canopyRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.50, 0.50, 1.18, 16, 1, true, -Math.PI / 2, Math.PI),
    silkCanopyMat,
  );
  canopyRoof.rotation.x = Math.PI / 2;
  canopyRoof.position.set(0, 0.76, -0.01);
  canopyRoof.scale.set(1.0, 1.0, 0.28);
  berthGroup.add(canopyRoof);

  const curtains: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.66), silkCanopyMat);
    curtain.position.set(side * 0.48, 0.43, -0.01);
    curtain.rotation.y = Math.PI / 2;
    curtain.rotation.z = side * 0.06;
    berthGroup.add(curtain);
    curtains.push(curtain);
  }

  // Gentle amber bedside lantern hanging from rear hoop (zero blown-out white glare!)
  const bedLampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), mats.brass);
  bedLampCord.position.set(0, 0.82, 0.48);
  berthGroup.add(bedLampCord);

  const bedLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 8, 8),
    new THREE.MeshStandardMaterial({
      color: '#ebb878',
      emissive: '#cc823a',
      emissiveIntensity: 0.55,
      roughness: 0.55,
    }),
  );
  bedLamp.position.set(0, 0.76, 0.48);
  berthGroup.add(bedLamp);

  const canopyLight = new THREE.PointLight(0xeda458, 0.52, 3.2, 1.8);
  canopyLight.position.set(0, 0.72, 0.22);
  berthGroup.add(canopyLight);

  const berthGlowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xf5b568,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  berthGlowSprite.scale.set(0.42, 0.42, 1);
  berthGlowSprite.position.set(0, 0.76, 0.48);
  berthGroup.add(berthGlowSprite);

  hullScale.add(berthGroup);

  const sleepingBerth: SleepingBerthRig = {
    group: berthGroup,
    canopyLight,
    glowSprite: berthGlowSprite,
    curtains,
  };

  // Starboard wall shelf & grounded wooden cradle holding the Pipa/Lute (zero floating instrument!)
  const luteShelf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.42), mats.cedarDark);
  luteShelf.position.set(0.68, 0.38, -0.24);
  hullScale.add(luteShelf);
  addGroundedLeg(hullScale, 0.64, -0.38, 0.366, 0.08, 0.016);
  addGroundedLeg(hullScale, 0.64, -0.10, 0.366, 0.08, 0.016);

  const musicGroup = new THREE.Group();
  musicGroup.position.set(0.66, 0.44, -0.24);
  musicGroup.rotation.set(0.08, -0.12, -0.24);
  musicGroup.userData.interact = 'music';
  const luteBody = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mats.cedarWood);
  luteBody.scale.set(0.85, 0.34, 1.24);
  musicGroup.add(luteBody);
  const luteNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 6), mats.cedarDark);
  luteNeck.rotation.x = Math.PI / 2;
  luteNeck.position.set(0, 0.018, -0.22);
  musicGroup.add(luteNeck);
  const musicGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xf5c878,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  musicGlow.scale.set(0.75, 0.75, 1);
  musicGlow.position.set(0, 0.14, 0);
  musicGroup.add(musicGlow);
  hullScale.add(musicGroup);
  const musicRig: MusicRig = { group: musicGroup, glowSprite: musicGlow };

  // Interactive Bow Brass Wishing Chime Bell bolted solidly to foredeck (y = 0.64)
  const bellRigGroup = new THREE.Group();
  bellRigGroup.position.set(-0.28, 0.64, -1.56);
  bellRigGroup.userData.interact = 'chime';
  const bellBasePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.026, 10), mats.brass);
  bellBasePlate.position.y = 0.013;
  bellRigGroup.add(bellBasePlate);
  const bellPost = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.025, 0.62, 8), mats.cedarDark);
  bellPost.position.y = 0.32;
  bellRigGroup.add(bellPost);
  const bellArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), mats.brass);
  bellArm.rotation.z = Math.PI / 2;
  bellArm.position.set(0.11, 0.61, 0);
  bellRigGroup.add(bellArm);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.20, 0.61, 0);
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.08, 0.14, 10), mats.brass);
  bellBody.position.y = -0.125;
  bellPivot.add(bellBody);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), mats.brass);
  bellClapper.position.y = -0.205;
  bellPivot.add(bellClapper);
  bellRigGroup.add(bellPivot);
  hullScale.add(bellRigGroup);
  const wishingBell: WishingBellRig = { group: bellRigGroup, bellPivot };

  // Tag clickable props on the boat
  cookingGroup.userData.interact = 'cook';
  teaSet.userData.interact = 'tea';
  bowLanternSwing.userData.interact = 'lanternSpark';
  fishingGroup.userData.interact = 'fishing';

  // Floating Rose Petals pool around boat (activated by scatter_petals)
  const waterPetals = new THREE.Group();
  waterPetals.visible = false;
  const waterPetalItems: WaterPetalVisual[] = [];
  const petalMat = new THREE.MeshStandardMaterial({
    color: '#ff9ebb',
    emissive: '#f27298',
    emissiveIntensity: 0.38,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const petalGeo = new THREE.CircleGeometry(0.095, 6);
  petalGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 36; i++) {
    const mesh = new THREE.Mesh(petalGeo, petalMat);
    mesh.scale.set(1.25, 1, 0.85);
    waterPetals.add(mesh);
    waterPetalItems.push({
      mesh,
      angle: (i / 36) * Math.PI * 2,
      radius: 2.65 + (i % 5) * 0.62,
      speed: 0.28 + (i % 4) * 0.08,
      yOffset: (i % 3) * 0.015,
    });
  }
  scene.add(waterPetals);

  // Golden bait ripples on water (activated by feed_fish)
  const feedRipples = new THREE.Group();
  feedRipples.visible = false;
  for (let i = 0; i < 5; i++) {
    const pellet = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 + i * 0.22, 0.02, 6, 18),
      new THREE.MeshBasicMaterial({ color: '#ffd985', transparent: true, opacity: 0.65 }),
    );
    pellet.rotation.x = -Math.PI / 2;
    feedRipples.add(pellet);
  }
  scene.add(feedRipples);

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
  hullScale.add(heartBurst);

  const wakeMat = new THREE.MeshBasicMaterial({
    map: mats.wakeRingTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wakeRings: BoatRig['wakeRings'] = [];
  for (let i = 0; i < 8; i++) {
    const ringGeo = new THREE.PlaneGeometry(4.8, 4.8);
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
    partnerOneRig,
    partnerTwoRig,
    partnerTwoVisibleGroup,
    fishingRig,
    teaSet,
    cookingRig,
    sleepingBerth,
    musicRig,
    wishingBell,
    waterPetals,
    waterPetalItems,
    feedRipples,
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

  // Multi-tiered Shrine Sanctuary Hall perched majestically on the northern island behind the Torii gate
  const hall = new THREE.Group();
  hall.position.set(0, 11.2, -34);

  // Tiered granite foundation plinth + 5 approach steps facing the lake
  const hallSubBase = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.3, 11.0), mats.stoneBridge);
  hallSubBase.position.y = -0.3;
  hall.add(hallSubBase);
  const hallBase = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.5, 9.6), mats.stoneBridge);
  hallBase.position.y = 0.85;
  hall.add(hallBase);
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.72), mats.stoneBridge);
    step.position.set(0, 0.12 + s * 0.32, 6.4 - s * 0.56);
    hall.add(step);
  }

  // Wrap-around cedar veranda deck & perimeter timber columns
  const veranda = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.24, 9.0), mats.cedarDark);
  veranda.position.y = 1.72;
  hall.add(veranda);
  const hallWalls = new THREE.Mesh(new THREE.BoxGeometry(9.4, 4.8, 6.4), mats.vermilionLacquer);
  hallWalls.position.y = 4.1;
  hall.add(hallWalls);

  for (const px of [-5.2, -2.6, 2.6, 5.2]) {
    for (const pz of [-3.9, 3.9]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.9, 10), mats.vermilionLacquer);
      col.position.set(px, 4.25, pz);
      hall.add(col);
      const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.28, 8), mats.stoneBridge);
      colBase.position.set(px, 1.88, pz);
      hall.add(colBase);
    }
  }

  // Warm recessed Shoji sliding screen doors with dark cedar lattice framing
  const shojiBack = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.1), mats.lanternPaper);
  shojiBack.position.set(0, 3.55, 3.24);
  hall.add(shojiBack);
  for (const mx of [-2.1, -0.7, 0.7, 2.1]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.25, 0.12), mats.cedarDark);
    mullion.position.set(mx, 3.55, 3.29);
    hall.add(mullion);
  }
  for (const my of [2.5, 3.5, 4.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.1, 0.12), mats.cedarDark);
    rail.position.set(0, my, 3.29);
    hall.add(rail);
  }

  // Double-tiered tiled roof + brass roof ridge ornaments + front offering box & brass bell
  const lowerEaves = new THREE.Mesh(new THREE.ConeGeometry(9.6, 2.4, 4), mats.roofTile);
  lowerEaves.position.y = 7.45;
  lowerEaves.rotation.y = Math.PI / 4;
  lowerEaves.scale.set(1.32, 0.85, 1.02);
  hall.add(lowerEaves);
  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.8, 4), mats.roofTile);
  hallRoof.position.y = 9.45;
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(1.24, 1.0, 0.92);
  hall.add(hallRoof);
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 0.56), mats.brass);
  ridgeCap.position.y = 11.35;
  hall.add(ridgeCap);

  const offeringBox = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.75, 0.88), mats.cedarDark);
  offeringBox.position.set(0, 2.2, 4.15);
  hall.add(offeringBox);
  const templeBell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mats.brass);
  templeBell.position.set(0, 5.15, 3.9);
  hall.add(templeBell);

  // Flanking stone Tōrō lanterns at shrine entrance
  for (const sx of [-4.2, 4.2]) {
    const lPed = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.4, 6), mats.stoneBridge);
    lPed.position.set(sx, 1.85, 5.1);
    hall.add(lPed);
    const lBox = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.46, 6), mats.lanternPaper);
    lBox.position.set(sx, 2.75, 5.1);
    hall.add(lBox);
    const lRoof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.42, 6), mats.stoneBridge);
    lRoof.position.set(sx, 3.16, 5.1);
    hall.add(lRoof);
  }
  torii.add(hall);

  scene.add(torii);
}

/**
 * Antique Stone Lighthouse with terraced plinth, mullioned glass lantern cage, & rotating sunset beam
 */
function buildLighthouseLandmark(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): THREE.Group {
  const lh = new THREE.Group();
  lh.position.set(126, 12.2, 24);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.4, 1.8, 12), mats.stoneBridge);
  plinth.position.y = -1.3;
  lh.add(plinth);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 3.5, 12), mats.stoneBridge);
  lh.add(base);

  // Stone entry staircase & arched maritime doorway facing the lake
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.8), mats.stoneBridge);
    step.position.set(-4.6 - s * 0.65, -0.6 - s * 0.42, 0);
    lh.add(step);
  }
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.6, 1.6), mats.cedarDark);
  doorFrame.position.set(-3.7, 1.2, 0);
  lh.add(doorFrame);
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), mats.lanternPaper);
  doorGlow.rotation.y = -Math.PI / 2;
  doorGlow.position.set(-3.95, 1.25, 0);
  lh.add(doorGlow);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.6, 22, 16), mats.lighthousePlaster);
  tower.position.y = 12.2;
  lh.add(tower);

  // Decorative vermilion maritime stripe band + recessed window slit
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.98, 4.0, 16), mats.vermilionLacquer);
  band.position.y = 15.8;
  lh.add(band);
  const midWindow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.9), mats.lanternPaper);
  midWindow.position.set(-2.95, 11.4, 0);
  lh.add(midWindow);

  // Iron gallery railing deck + perimeter balustrade stanchions & top rail ring
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 2.8, 0.9, 14), mats.wroughtIron);
  balcony.position.y = 23.4;
  lh.add(balcony);
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6), mats.wroughtIron);
    post.position.set(Math.cos(a) * 3.25, 24.35, Math.sin(a) * 3.25);
    lh.add(post);
  }
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.055, 6, 24), mats.wroughtIron);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 24.85;
  lh.add(railRing);

  // Glass lantern housing with dark iron frame mullions
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.2, 12), mats.lanternPaper);
  lanternRoom.position.y = 25.4;
  lh.add(lanternRoom);
  for (let m = 0; m < 8; m++) {
    const a = (m / 8) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 6), mats.wroughtIron);
    mullion.position.set(Math.cos(a) * 2.06, 25.4, Math.sin(a) * 2.06);
    lh.add(mullion);
  }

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
 * Multi-layered Cascading Waterfall with stepped cliff ledges, curved foam ribbons, splash ring & mist spray
 */
function buildWaterfallLandmark(mats: WorldMaterials, scene: THREE.Scene): {
  points: THREE.Points;
  basePositions: Float32Array;
} {
  const wf = new THREE.Group();
  wf.position.set(52, 0, 114);
  wf.rotation.y = -0.65;

  // Flanking mossy cliff ledges framing the gorge
  const rockOffsets: Array<[number, number, number, number]> = [
    [-4.8, 3.2, -1.2, 2.2],
    [4.8, 3.6, -1.0, 2.4],
    [-4.1, 10.5, -2.4, 2.6],
    [4.2, 11.2, -2.2, 2.5],
    [-3.2, 18.0, -3.4, 2.2],
    [3.3, 18.2, -3.3, 2.2],
  ];
  for (const [rx, ry, rz, rad] of rockOffsets) {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), mats.stoneBridge);
    boulder.scale.set(1.1, 1.35, 0.9);
    boulder.position.set(rx, ry, rz);
    wf.add(boulder);
  }

  // Stepped dark slate backplate behind cascade
  const gorgeWall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 23.0, 2.8), mats.stoneBridge);
  gorgeWall.position.set(0, 11.0, -2.4);
  gorgeWall.rotation.x = 0.2;
  wf.add(gorgeWall);

  // Curved dual-layer cascading water & inner foam ribbons
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xd4eaf7,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const foamVeilMat = new THREE.MeshBasicMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 4.1, 23.6, 12, 1, true, -0.82, 1.64),
    ribbonMat,
  );
  ribbon.position.set(0, 11.2, -2.6);
  ribbon.rotation.x = 0.18;
  wf.add(ribbon);

  const innerRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.7, 23.4, 10, 1, true, -0.7, 1.4),
    foamVeilMat,
  );
  innerRibbon.position.set(0.15, 11.2, -1.6);
  innerRibbon.rotation.x = 0.19;
  wf.add(innerRibbon);

  // Frothy white-foam splash pool ring where the waterfall meets the lagoon
  const splashPool = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.65, 8, 22), foamVeilMat);
  splashPool.rotation.x = Math.PI / 2;
  splashPool.scale.set(1.25, 0.9, 0.35);
  splashPool.position.set(0, 0.08, 1.8);
  wf.add(splashPool);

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

  // Drifting notched lotus lily pads + pink/cream lotus blossoms across romantic coves
  const padGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.035, 12, 1, false, 0.16, Math.PI * 1.88);
  const padInst = new THREE.InstancedMesh(padGeo, mats.lotusPad, 112);
  const padClusters: Array<[number, number]> = [
    [-17, -12],
    [18, 12],
    [-78, -36],
    [-24, 36],
    [34, 22],
    [-50, 92],
    [44, 50],
  ];
  const bloomPetalGeo = new THREE.SphereGeometry(0.11, 6, 5);
  bloomPetalGeo.scale(0.65, 1.35, 0.35);
  for (let i = 0; i < 112; i++) {
    const [baseCx, baseCz] = padClusters[i % padClusters.length];
    const a = i * 2.15;
    const r = 2.4 + (i % 7) * 1.35;
    const px = baseCx + Math.cos(a) * r;
    const pz = baseCz + Math.sin(a) * r;
    dummy.position.set(px, 0.035, pz);
    dummy.rotation.set(0, i * 1.4, 0);
    dummy.scale.setScalar(0.65 + (i % 4) * 0.25);
    dummy.updateMatrix();
    padInst.setMatrixAt(i, dummy.matrix);

    if (i % 3 === 0) {
      const bloom = new THREE.Group();
      bloom.position.set(px, 0.06, pz);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(bloomPetalGeo, mats.lotusPetal);
        pet.position.set(Math.cos(pa) * 0.11, 0.05, Math.sin(pa) * 0.11);
        pet.rotation.y = -pa + Math.PI / 2;
        pet.rotation.x = 0.58;
        bloom.add(pet);
      }
      scene.add(bloom);
    }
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
    [34, 22, 10.5, true],
    [-24, 36, 0.12, false],
    [-90, -18, 11.8, true],
    [42, -138, 14.5, true],
    [-92, 126, 0.12, false],
    [-6, 136, 9.6, true],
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
  const count = 230;
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 7) * 0.5;
    const r = 6 + ((i * 19.3) % 175);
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
 * Detailed ornamental Koi & silver carp leaping gently in slow romantic arcs above the glassy lake.
 */
function buildLeapingKoi(scene: THREE.Scene): {
  fish: LeapingFishVisual[];
  dispose: () => void;
} {
  const fish: LeapingFishVisual[] = [];
  const bodyGeo = new THREE.SphereGeometry(0.16, 10, 8);
  bodyGeo.scale(0.46, 0.68, 2.05);
  const dorsalGeo = new THREE.ConeGeometry(0.075, 0.2, 4);
  dorsalGeo.rotateX(-Math.PI * 0.65);
  const pecGeo = new THREE.PlaneGeometry(0.16, 0.09);
  pecGeo.rotateX(-Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.14, 0.3, 4);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.scale(0.28, 1.0, 1.0);
  tailGeo.translate(0, 0, 0.14);

  const palettes = [
    { body: '#f58b4e', fin: '#fff4e6' },
    { body: '#ffd276', fin: '#fff0c4' },
    { body: '#f7a5b8', fin: '#ffe6ee' },
    { body: '#e5ecf6', fin: '#f7a37e' },
    { body: '#6ecbc0', fin: '#bff4ec' },
  ];
  const bodyMats = palettes.map(
    (p) => new THREE.MeshStandardMaterial({ color: p.body, roughness: 0.26, metalness: 0.24 }),
  );
  const finMats = palettes.map(
    (p) => new THREE.MeshStandardMaterial({ color: p.fin, roughness: 0.38, side: THREE.DoubleSide }),
  );

  // 42 gentle leaping koi distributed evenly across the entire lake (bay, bridge & all quadrants)
  const spots: Array<[number, number, number, number, number]> = [
    [6.5, -5.5, 0.2, 7.4, 0.4],
    [-11.5, -10.0, 2.1, 8.2, -0.8],
    [12.0, 3.0, 4.1, 7.8, 1.1],
    [-6.2, 8.2, 1.3, 8.6, 2.2],
    [8.8, -17.5, 3.2, 9.0, -1.6],
    [-16.0, -19.5, 5.1, 8.4, 0.7],
  ];
  const goldenAngle = 2.399963229728653;
  let leapAttempt = 0;
  while (spots.length < 42 && leapAttempt < 260) {
    leapAttempt++;
    const f = leapAttempt / 46;
    const r = 18 + Math.sqrt(Math.min(1, f)) * 165;
    const a = leapAttempt * goldenAngle + 0.5;
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r;
    const blocked = ISLAND_COLLIDERS.some((c) => Math.hypot(lx - c.x, lz - c.z) < c.radius + 4.0);
    if (blocked) continue;
    spots.push([lx, lz, (leapAttempt * 1.73) % 6.28, 6.8 + (leapAttempt % 5) * 0.65, a + Math.PI * 0.5]);
  }

  spots.forEach(([bx, bz, phase, cycle, heading], i) => {
    const pal = i % palettes.length;
    const g = new THREE.Group();
    g.scale.setScalar(0.88 + (i % 4) * 0.14);

    const body = new THREE.Mesh(bodyGeo, bodyMats[pal]);
    g.add(body);

    const dorsal = new THREE.Mesh(dorsalGeo, finMats[pal]);
    dorsal.position.set(0, 0.1, 0.02);
    g.add(dorsal);

    for (const s of [-1, 1]) {
      const pec = new THREE.Mesh(pecGeo, finMats[pal]);
      pec.position.set(s * 0.1, -0.02, -0.04);
      pec.rotation.y = s * -0.45;
      g.add(pec);
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, 0.28);
    tailPivot.add(new THREE.Mesh(tailGeo, finMats[pal]));
    g.add(tailPivot);

    g.visible = false;
    scene.add(g);
    fish.push({
      group: g,
      tailPivot,
      baseX: bx,
      baseZ: bz,
      heading,
      phase,
      cycle,
      jumpHeight: 0.95 + (i % 4) * 0.18,
      jumpSpan: 2.2 + (i % 3) * 0.35,
    });
  });

  return {
    fish,
    dispose: () => {
      bodyGeo.dispose();
      dorsalGeo.dispose();
      pecGeo.dispose();
      tailGeo.dispose();
      bodyMats.forEach((m) => m.dispose());
      finMats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Visible underwater bait/target fish that swims to the hook when fishing!
 */
function buildBaitFish(scene: THREE.Scene): BaitFishRig {
  const g = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.16, 12, 9);
  bodyGeo.scale(0.44, 0.64, 1.95);
  const dorsalGeo = new THREE.ConeGeometry(0.075, 0.2, 4);
  dorsalGeo.rotateX(-Math.PI * 0.65);
  const pecGeo = new THREE.PlaneGeometry(0.16, 0.09);
  pecGeo.rotateX(-Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.14, 0.28, 4);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.scale(0.28, 1.0, 1.0);
  tailGeo.translate(0, 0, 0.14);
  const eyeGeo = new THREE.SphereGeometry(0.02, 6, 6);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#f59858',
    emissive: '#ffb870',
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.18,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: '#fff4ea',
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#181a20' });

  g.add(new THREE.Mesh(bodyGeo, bodyMat));
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0, 0.095, 0.02);
  g.add(dorsal);

  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(pecGeo, finMat);
    pec.position.set(s * 0.095, -0.02, -0.04);
    pec.rotation.y = s * -0.45;
    g.add(pec);

    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(s * 0.048, 0.03, -0.2);
    g.add(eye);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, 0.25);
  tailPivot.add(new THREE.Mesh(tailGeo, finMat));
  g.add(tailPivot);

  g.scale.setScalar(1.22);
  g.visible = false;
  scene.add(g);

  return {
    group: g,
    tailPivot,
    dispose: () => {
      bodyGeo.dispose();
      dorsalGeo.dispose();
      pecGeo.dispose();
      tailGeo.dispose();
      eyeGeo.dispose();
      bodyMat.dispose();
      finMat.dispose();
      eyeMat.dispose();
    },
  };
}

/**
 * Schools of 46 colorful Koi & ornamental lake fish visibly swimming beneath the deep crystal-clear water!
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
    { body: '#f07846', fin: '#fff5ea' },
    { body: '#f5c768', fin: '#ffe8a8' },
    { body: '#f4a8ba', fin: '#ffe3ec' },
    { body: '#66c9be', fin: '#b4f0e8' },
    { body: '#e9eff7', fin: '#f49e72' },
    { body: '#c4a8e8', fin: '#f0dcff' },
  ];
  const bodyMats = palettes.map(
    (p) =>
      new THREE.MeshStandardMaterial({
        color: p.body,
        emissive: p.body,
        emissiveIntensity: 0.24,
        roughness: 0.28,
        metalness: 0.16,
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

  // Even golden-angle scattering across the entire 440m lake + friendly bay school around the starting dock
  const hubs: Array<[number, number, number]> = [
    [0, 11, 7.5],
    [-5.5, 6.0, 5.5],
    [6.5, 7.0, 6.0],
    [0, -24, 8.0],
    [-12, 4, 5.5],
    [15, -2, 6.0],
    [-16, -11, 5.5],
    [17, 10, 5.5],
    [0, 24, 7.0],
    [-8, 19, 6.0],
    [9, 18, 6.0],
  ];
  const fishGolden = 2.399963229728653;
  const fishTotal = 160;
  let scatterIdx = 0;
  while (hubs.length < 72 && scatterIdx < 420) {
    scatterIdx++;
    const u = scatterIdx / 80;
    const rad = 16 + Math.sqrt(Math.min(1, u)) * 176;
    const ang = scatterIdx * fishGolden;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const blocked = ISLAND_COLLIDERS.some((c) => Math.hypot(sx - c.x, sz - c.z) < c.radius + 3.2);
    if (blocked) continue;
    hubs.push([sx, sz, 5.5 + (scatterIdx % 5) * 1.4]);
  }

  for (let i = 0; i < fishTotal; i++) {
    const [hx, hz, hRad] = hubs[i % hubs.length];
    const palIdx = i % palettes.length;
    const g = new THREE.Group();
    const scale = 0.88 + (i % 5) * 0.16;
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

    // Keep fish near the upper surface layer so vibrant silhouettes glint gently beneath deep opaque water
    const bedY = lakebedHeightAt(hx, hz);
    const depth = Math.max(bedY + 0.35, -0.14 - (i % 5) * 0.055);
    const jAng = i * fishGolden;
    const jDist = ((i % 4) + 1) * 1.15;

    scene.add(g);
    fish.push({
      group: g,
      tailPivot,
      centerX: hx + Math.cos(jAng) * jDist,
      centerZ: hz + Math.sin(jAng) * jDist,
      depth,
      radiusX: hRad * (0.48 + (i % 4) * 0.15),
      radiusZ: hRad * (0.44 + ((i + 2) % 4) * 0.15),
      speed: 0.24 + (i % 5) * 0.06,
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
 * Build all 50 romantic Check-In landmarks scattered around the 440m archipelago lake.
 * Pools PointLights strategically (13 regional lights instead of 50), shares materials/geometries,
 * grounds every water-borne pier/deck with seabed pilings, and registers animated swings & GPU disposables.
 */
function buildCheckInLandmarks(
  mats: WorldMaterials,
  scene: THREE.Scene,
  lanternLights: THREE.PointLight[],
  lanternGlowSprites: THREE.Sprite[],
): {
  windmillSails: THREE.Group | null;
  checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }>;
  extraSwings: Array<{ pivot: THREE.Group; seat: THREE.Mesh; spotId: string; phase: number; boostTimer: number }>;
  extraInteractives: THREE.Object3D[];
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
} {
  let windmillSails: THREE.Group | null = null;
  const checkInBeacons: Array<{ spot: CheckInSpot; ring: THREE.Mesh; baseY: number }> = [];
  const extraSwings: Array<{ pivot: THREE.Group; seat: THREE.Mesh; spotId: string; phase: number; boostTimer: number }> = [];
  const extraInteractives: THREE.Object3D[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared geometries across all 50 landmarks to minimize VRAM and draw-state churn
  const sharedBeaconGeo = trackGeo(new THREE.TorusGeometry(0.85, 0.065, 8, 24));
  const sharedBulbGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
  const sharedPilingGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.0, 6));
  const sharedCushionGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.09, 10));
  const sharedCupGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 8));
  const sharedPostGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 1.25, 6));
  const sharedLockGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.2, 0.14));
  const sharedLanternBoxGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.34, 6));
  const sharedLanternCapGeo = trackGeo(new THREE.ConeGeometry(0.34, 0.22, 6));
  const sharedLanternPedGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 6));
  const sharedHarpStringGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 4));
  const sharedSwanBodyGeo = trackGeo(new THREE.SphereGeometry(0.32, 10, 8));
  const sharedSwanNeckGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 0.56, 7));

  // Shared materials across landmarks
  const wisteriaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#b48fd9', roughness: 0.75 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c8459', roughness: 0.7 }));
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.42, metalness: 0.05 }));
  const shrineMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c8504b', roughness: 0.55 }));
  const redRibbonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d44c54', roughness: 0.65 }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f3c1b0', roughness: 0.75 }));
  const crystalMatA = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5b2cc',
      emissive: '#d6789c',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.25,
    }),
  );
  const crystalMatB = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8ce3da',
      emissive: '#45ada3',
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.25,
    }),
  );
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9ee8df',
      emissive: '#58c4b8',
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.25,
    }),
  );
  const moonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff1b8',
      emissive: '#ffd278',
      emissiveIntensity: 0.65,
      roughness: 0.35,
    }),
  );
  const waterPoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#63cfc7',
      emissive: '#287a7a',
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const cushionRoseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#c47482', roughness: 0.82 }));
  const cushionJadeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5b8a7a', roughness: 0.82 }));
  const rainbowColors = ['#f58e8e', '#f7cb88', '#8ad6a6', '#8ab8f5', '#c39cf2'];
  const rainbowMats = rainbowColors.map((col) =>
    trackMat(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.44 })),
  );

  // Cache glow SpriteMaterial by hex color so we only create a handful of SpriteMaterials
  const glowMatCache = new Map<number, THREE.SpriteMaterial>();
  const getGlowMat = (color: number): THREE.SpriteMaterial => {
    const existing = glowMatCache.get(color);
    if (existing) return existing;
    const mat = trackMat(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    glowMatCache.set(color, mat);
    return mat;
  };

  const addBeacon = (spot: CheckInSpot, parent: THREE.Group, y = 4.6) => {
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f5b8c6',
        emissive: '#f08ea8',
        emissiveIntensity: 0.95,
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    const ring = new THREE.Mesh(sharedBeaconGeo, ringMat);
    ring.position.set(0, y, 0);
    ring.userData.interact = 'checkin';
    ring.userData.spotId = spot.id;
    parent.add(ring);
    checkInBeacons.push({ spot, ring, baseY: y });
  };

  const addGlowLamp = (parent: THREE.Group, x: number, y: number, z: number, color = 0xffc77e, scale = 1.6) => {
    const bulb = new THREE.Mesh(sharedBulbGeo, mats.lanternGlass);
    bulb.position.set(x, y, z);
    parent.add(bulb);
    const sp = new THREE.Sprite(getGlowMat(color));
    sp.scale.set(scale, scale, 1);
    sp.position.set(x, y, z);
    parent.add(sp);
    lanternGlowSprites.push(sp);
  };

  // Place cedar pilings beneath water-borne piers/decks down into the real seabed so nothing ever floats
  const addSeabedPilings = (
    parent: THREE.Group,
    spotX: number,
    spotZ: number,
    coords: Array<[number, number]>,
    deckY: number,
    mat: THREE.Material = mats.cedarDark,
  ) => {
    for (const [lx, lz] of coords) {
      const wx = spotX + lx;
      const wz = spotZ + lz;
      const groundY = islandWalkHeightAt(wx, wz);
      const bottomY = groundY >= 0.05 ? groundY - 0.18 : lakebedHeightAt(wx, wz) - 0.35;
      const height = Math.max(0.7, deckY - bottomY);
      const pile = new THREE.Mesh(sharedPilingGeo, mat);
      pile.scale.set(1, height, 1);
      pile.position.set(lx, bottomY + height * 0.5, lz);
      parent.add(pile);
    }
  };

  const addStoneToro = (parent: THREE.Group, x: number, y: number, z: number, color = 0xffd088) => {
    const ped = new THREE.Mesh(sharedLanternPedGeo, mats.stoneBridge);
    ped.position.set(x, y + 0.45, z);
    const box = new THREE.Mesh(sharedLanternBoxGeo, mats.lanternPaper);
    box.position.set(x, y + 1.07, z);
    const cap = new THREE.Mesh(sharedLanternCapGeo, mats.stoneBridge);
    cap.position.set(x, y + 1.35, z);
    parent.add(ped, box, cap);
    const sp = new THREE.Sprite(getGlowMat(color));
    sp.scale.set(1.3, 1.3, 1);
    sp.position.set(x, y + 1.07, z);
    parent.add(sp);
    lanternGlowSprites.push(sp);
  };

  const addTeaTrayProps = (parent: THREE.Group, x: number, y: number, z: number) => {
    const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.48)), mats.cedarDark);
    tray.position.set(x, y + 0.02, z);
    const pot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), marbleMat);
    pot.scale.set(1, 0.82, 1);
    pot.position.set(x - 0.12, y + 0.12, z);
    const cupA = new THREE.Mesh(sharedCupGeo, marbleMat);
    cupA.position.set(x + 0.14, y + 0.09, z - 0.09);
    const cupB = new THREE.Mesh(sharedCupGeo, marbleMat);
    cupB.position.set(x + 0.14, y + 0.09, z + 0.1);
    parent.add(tray, pot, cupA, cupB);
  };

  const addHarpStrings = (parent: THREE.Group, centerX: number, baseY: number, z: number, height: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const frac = i / Math.max(1, count - 1) - 0.5;
      const sh = height * (0.68 + (1 - Math.abs(frac)) * 0.28);
      const str = new THREE.Mesh(sharedHarpStringGeo, mats.brass);
      str.scale.set(1, sh, 1);
      str.position.set(centerX + frac * 0.65, baseY + sh * 0.5, z);
      parent.add(str);
    }
  };

  CHECKIN_SPOTS.forEach((spot, idx) => {
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);

    if (spot.kind === 'willow_arch') {
      const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.8, 0.24, 8, 22, Math.PI)), mats.cedarDark);
      arch.position.y = 0.2;
      g.add(arch);
      const innerArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.45, 0.1, 6, 20, Math.PI)), mats.cedarWood);
      innerArch.position.y = 0.2;
      g.add(innerArch);
      addSeabedPilings(g, spot.x, spot.z, [[-3.8, 0], [3.8, 0]], 0.35);
      [-3.8, 3.8].forEach((px) => addGlowLamp(g, px, 1.8, 0, 0xffd088, 1.8));
      addGlowLamp(g, 0, 4.0, 0, 0xffdf99, 2.0);
      addBeacon(spot, g, 5.2);
    } else if (spot.kind === 'lotus_altar') {
      const subBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.9, 5.4, 0.55, 8)), mats.stoneBridge);
      subBase.position.y = 0.05;
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.6, 0.55, 8)), mats.stoneBridge);
      base.position.y = 0.42;
      const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 0.1, 16)), waterPoolMat);
      pool.position.y = 0.69;
      g.add(subBase, base, pool);
      addSeabedPilings(g, spot.x, spot.z, [[-3.6, -2.1], [3.6, -2.1], [-3.6, 2.1], [3.6, 2.1]], 0.25, mats.stoneBridge);
      const petalGeo = trackGeo(new THREE.SphereGeometry(0.62, 8, 6));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(petalGeo, mats.lotusPetal);
        p.scale.set(0.8, 1.35, 0.5);
        p.position.set(Math.cos(a) * 2.15, 1.05, Math.sin(a) * 2.15);
        p.rotation.y = -a;
        p.rotation.x = 0.42;
        g.add(p);
      }
      addGlowLamp(g, 0, 1.75, 0, 0xffb8cc, 2.8);
      addBeacon(spot, g, 4.6);
    } else if (spot.kind === 'bell_island') {
      const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.1, 0.52, 8)), mats.cedarWood);
      deck.position.y = 0.28;
      g.add(deck);
      addSeabedPilings(
        g,
        spot.x,
        spot.z,
        [
          [-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8],
          [0, -3.5], [0, 3.5],
        ],
        0.22,
      );
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const cx = Math.cos(a) * 2.25;
        const cz = Math.sin(a) * 2.25;
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 3.85, 8)), mats.cedarDark);
        col.position.set(cx, 2.2, cz);
        const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8)), mats.stoneBridge);
        plinth.position.set(cx, 0.62, cz);
        g.add(col, plinth);
      }
      const railRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.35, 0.06, 6, 8)), mats.cedarDark);
      railRing.rotation.x = Math.PI / 2;
      railRing.rotation.z = Math.PI / 8;
      railRing.position.y = 1.15;
      g.add(railRing);
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.8, 1.8, 4)), mats.roofTile);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.75;
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 8)), mats.brass);
      finial.position.y = 5.65;
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.2, 0.2)), mats.cedarDark);
      beam.position.y = 3.55;
      const bell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.56, 0.98, 12)), mats.brass);
      bell.position.y = 2.65;
      g.add(roof, finial, beam, bell);
      addStoneToro(g, -2.5, 0.52, 2.5, 0xffd28d);
      addStoneToro(g, 2.5, 0.52, 2.5, 0xffd28d);
      addGlowLamp(g, 0, 1.9, 2.0, 0xffd28d, 1.9);
      addBeacon(spot, g, 6.6);
    } else if (spot.kind === 'wisteria_tunnel') {
      const vineGeo = trackGeo(new THREE.ConeGeometry(0.22, 1.95, 6));
      for (let z = -3.8; z <= 3.8; z += 1.9) {
        const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.4, 0.18, 6, 18, Math.PI)), mats.cedarDark);
        arch.position.set(0, 0.2, z);
        g.add(arch);
        for (let k = -2.2; k <= 2.2; k += 0.88) {
          const vine = new THREE.Mesh(vineGeo, wisteriaMat);
          vine.rotation.x = Math.PI;
          vine.scale.set(1, 0.85 + Math.abs(Math.sin(k + z)) * 0.45, 1);
          vine.position.set(k, 2.75 - Math.abs(k) * 0.16, z);
          g.add(vine);
        }
      }
      addSeabedPilings(g, spot.x, spot.z, [[-3.4, -3.8], [3.4, -3.8], [-3.4, 3.8], [3.4, 3.8]], 0.35);
      addGlowLamp(g, 0, 3.2, -1.9, 0xd9b3ff, 2.0);
      addGlowLamp(g, 0, 3.2, 1.9, 0xd9b3ff, 2.0);
      addBeacon(spot, g, 5.1);
    } else if (spot.kind === 'bamboo_teahouse') {
      // Upgraded timber & shoji teahouse pavilion grounded on seabed pilings (replaces flat yellow cube!)
      const platform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.42, 5.8)), mats.cedarWood);
      platform.position.y = 0.58;
      g.add(platform);
      const verandaTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.14, 6.0)), mats.cedarDark);
      verandaTrim.position.y = 0.34;
      g.add(verandaTrim);
      addSeabedPilings(
        g,
        spot.x,
        spot.z,
        [[-2.8, -2.4], [2.8, -2.4], [-2.8, 2.4], [2.8, 2.4], [0, -2.4], [0, 2.4]],
        0.34,
      );
      // Four corner timber columns + dark cedar base sill
      for (const sx of [-1.85, 1.85]) {
        for (const sz of [-1.55, 1.55]) {
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 2.65, 8)), mats.cedarDark);
          post.position.set(sx, 2.1, sz);
          g.add(post);
        }
      }
      // Warm backlit shoji screen back & side walls with crisp cedar lattice mullions
      const backShoji = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 2.25, 0.12)), mats.lanternPaper);
      backShoji.position.set(0, 1.95, -1.55);
      g.add(backShoji);
      for (const sx of [-1.85, 1.85]) {
        const sideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.25, 3.0)), mats.lanternPaper);
        sideWall.position.set(sx, 1.95, 0);
        g.add(sideWall);
      }
      for (let mx = -1.2; mx <= 1.2; mx += 0.6) {
        const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.3, 0.16)), mats.cedarDark);
        m.position.set(mx, 1.95, -1.55);
        g.add(m);
      }
      for (const my of [1.4, 2.1, 2.8]) {
        const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 0.08, 0.16)), mats.cedarDark);
        hBar.position.set(0, my, -1.55);
        g.add(hBar);
      }
      // Low cedar tea table, ceramic tea set & twin woven floor cushions
      const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.28, 0.95)), mats.cedarDark);
      table.position.set(0, 0.93, 0.2);
      g.add(table);
      addTeaTrayProps(g, 0, 1.07, 0.2);
      const cushL = new THREE.Mesh(sharedCushionGeo, cushionRoseMat);
      cushL.position.set(-0.98, 0.84, 0.2);
      const cushR = new THREE.Mesh(sharedCushionGeo, cushionJadeMat);
      cushR.position.set(0.98, 0.84, 0.2);
      g.add(cushL, cushR);
      // Flared hipped roof & bamboo grove framing the rear terrace
      const lowerEaves = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.3, 1.05, 4)), mats.roofTile);
      lowerEaves.rotation.y = Math.PI / 4;
      lowerEaves.scale.set(1.2, 0.78, 1.0);
      lowerEaves.position.y = 3.72;
      const topRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, 1.2, 4)), mats.roofTile);
      topRoof.rotation.y = Math.PI / 4;
      topRoof.position.y = 4.45;
      g.add(lowerEaves, topRoof);
      for (let i = 0; i < 7; i++) {
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 5.4 + (i % 3) * 1.1, 6)), bambooMat);
        stalk.position.set(-2.75 + i * 0.34, 2.7, -2.3 + (i % 2) * 0.45);
        g.add(stalk);
      }
      addGlowLamp(g, 0, 2.85, 0.3, 0xffd088, 2.1);
      addStoneToro(g, 2.65, 0.79, 2.25, 0xffc878);
      addBeacon(spot, g, 6.2);
    } else if (spot.kind === 'star_pier') {
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.32, 10.2)), mats.cedarWood);
      deck.position.y = 0.44;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-1.25, -4.4], [1.25, -4.4], [-1.25, -1.5], [1.25, -1.5], [-1.25, 1.5], [1.25, 1.5], [-1.25, 4.4], [1.25, 4.4]], 0.32);
      for (const sx of [-1.25, 1.25]) {
        for (const sz of [-4.4, -1.5, 1.5, 4.4]) {
          const post = new THREE.Mesh(sharedPostGeo, mats.cedarDark);
          post.position.set(sx, 1.18, sz);
          g.add(post);
        }
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.08, 9.0)), mats.cedarDark);
        rail.position.set(sx, 1.55, 0);
        g.add(rail);
      }
      // Tripod telescope with brass rings
      const tripodCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 1.18, 6)), mats.wroughtIron);
      tripodCol.position.set(0, 1.18, -3.2);
      const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.17, 1.65, 10)), mats.brass);
      scope.rotation.x = 0.72;
      scope.position.set(0, 1.85, -3.2);
      const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.04, 2.0)), cushionRoseMat);
      rug.position.set(0, 0.62, -0.4);
      g.add(tripodCol, scope, rug);
      addGlowLamp(g, -1.25, 1.88, -4.4, 0xffdf99, 1.6);
      addGlowLamp(g, 1.25, 1.88, -4.4, 0xffdf99, 1.6);
      addBeacon(spot, g, 4.6);
    } else if (spot.kind === 'windmill_isle') {
      const rock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.4, 5.4, 1.35, 10)), mats.stoneBridge);
      rock.position.y = 0.4;
      const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 2.38, 6.4, 12)), mats.fabricCream);
      tower.position.y = 4.0;
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.85, 0.28)), mats.cedarDark);
      door.position.set(0, 1.95, 2.2);
      const win = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.75, 0.9)), mats.lanternPaper);
      win.position.set(0, 4.2, 1.92);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.95, 1.45, 12)), mats.coatBurgundy);
      cap.position.y = 7.75;
      g.add(rock, tower, door, win, cap);
      windmillSails = new THREE.Group();
      windmillSails.position.set(0, 5.65, 1.8);
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i * Math.PI) / 2;
        const spar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 4.2, 0.1)), mats.cedarDark);
        spar.position.y = 2.1;
        arm.add(spar);
        const sail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.85, 3.2)), mats.fabricCream);
        sail.position.set(0.45, 2.3, 0.06);
        sail.material.side = THREE.DoubleSide;
        arm.add(sail);
        windmillSails.add(arm);
      }
      g.add(windmillSails);
      addGlowLamp(g, 0, 2.4, 2.5, 0xffca7a, 2.1);
      addBeacon(spot, g, 9.6);
    } else if (spot.kind === 'heart_reef') {
      for (const s of [-1, 1]) {
        const stackCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 3.8, -0.5, 0),
          new THREE.Vector3(s * 4.4, 3.2, 0),
          new THREE.Vector3(s * 1.9, 5.6, 0),
          new THREE.Vector3(0, 4.4, 0),
        ]);
        const arch = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(stackCurve, 14, 0.92, 8, false)), mats.stoneBridge);
        g.add(arch);
      }
      addGlowLamp(g, 0, 1.2, 0, 0xff9fb0, 2.6);
      addBeacon(spot, g, 7.2);
    } else if (spot.kind === 'swan_fountain') {
      // Tiered marble basin with shimmering water pool & twin sculpted marble swans
      const outer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 4.9, 0.52, 16)), marbleMat);
      outer.position.y = 0.24;
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.05, 0.24, 8, 24)), marbleMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.62;
      const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.85, 3.85, 0.14, 20)), waterPoolMat);
      pool.position.y = 0.52;
      const centerPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.92, 1.35, 12)), marbleMat);
      centerPed.position.y = 1.05;
      const topBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 0.52, 0.38, 14)), marbleMat);
      topBowl.position.y = 1.78;
      g.add(outer, rim, pool, centerPed, topBowl);
      addSeabedPilings(g, spot.x, spot.z, [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]], 0.24, marbleMat);
      // Twin marble swans arching necks toward each other in a subtle heart silhouette
      for (const s of [-1, 1]) {
        const swanBody = new THREE.Mesh(sharedSwanBodyGeo, marbleMat);
        swanBody.scale.set(0.85, 0.68, 1.25);
        swanBody.position.set(s * 0.56, 2.08, 0);
        swanBody.rotation.y = s * (Math.PI * 0.5);
        const swanNeck = new THREE.Mesh(sharedSwanNeckGeo, marbleMat);
        swanNeck.position.set(s * 0.22, 2.48, 0);
        swanNeck.rotation.z = s * 0.42;
        g.add(swanBody, swanNeck);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8)), marbleMat);
        col.position.set(Math.cos(a) * 3.15, 2.2, Math.sin(a) * 3.15);
        g.add(col);
      }
      const dome = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.15, 0.24, 8, 24)), marbleMat);
      dome.rotation.x = Math.PI / 2;
      dome.position.y = 4.0;
      g.add(dome);
      addGlowLamp(g, 0, 2.65, 0, 0xffe09c, 2.5);
      addBeacon(spot, g, 6.0);
    } else if (spot.kind === 'rainbow_cliff') {
      const seaArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(8.2, 1.85, 8, 22, Math.PI)), mats.stoneBridge);
      seaArch.position.y = -0.2;
      g.add(seaArch);
      rainbowMats.forEach((rmat, i) => {
        const arc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.6 - i * 0.28, 0.14, 6, 28, Math.PI)), rmat);
        arc.position.set(0, 0.1, 0.4);
        g.add(arc);
      });
      addGlowLamp(g, 0, 1.6, 0, 0xffd5a2, 2.6);
      addBeacon(spot, g, 10.6);
    } else if (spot.kind === 'rose_gazebo') {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.1, 0.45, 12)), mats.cedarWood);
      base.position.y = 0.22;
      g.add(base);
      addSeabedPilings(g, spot.x, spot.z, [[-2.9, -2.0], [2.9, -2.0], [-2.9, 2.0], [2.9, 2.0]], 0.22);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 3.4, 8)), mats.fabricCream);
        post.position.set(Math.cos(a) * 2.9, 1.9, Math.sin(a) * 2.9);
        g.add(post);
      }
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(3.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.lotusPetal,
      );
      dome.position.y = 3.5;
      dome.scale.set(1, 0.62, 1);
      g.add(dome);
      const roseGeo = trackGeo(new THREE.SphereGeometry(0.32, 7, 6));
      for (let r = 0; r < 10; r++) {
        const ra = (r / 10) * Math.PI * 2;
        const rose = new THREE.Mesh(roseGeo, mats.lotusPetal);
        rose.position.set(Math.cos(ra) * 2.95, 3.25 + (r % 2) * 0.25, Math.sin(ra) * 2.95);
        g.add(rose);
      }
      const tbl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.45, 10)), marbleMat);
      tbl.position.y = 0.67;
      g.add(tbl);
      addTeaTrayProps(g, 0, 0.9, 0);
      addGlowLamp(g, 0, 3.1, 0, 0xffb3c8, 2.5);
      addBeacon(spot, g, 6.2);
    } else if (spot.kind === 'lantern_bridge') {
      // Continuous arched timber bridge with curved TubeGeometry handrails & grounded seabed piers
      const railPtsL: THREE.Vector3[] = [];
      const railPtsR: THREE.Vector3[] = [];
      const archPts: THREE.Vector3[] = [];
      for (let s = -4; s <= 4; s++) {
        const z = s * 1.15;
        const y = 0.62 + (1 - (s * s) / 18) * 1.65;
        const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.14, 0.98)), mats.cedarWood);
        plank.position.set(0, y, z);
        g.add(plank);
        archPts.push(new THREE.Vector3(0, y - 0.12, z));
        railPtsL.push(new THREE.Vector3(-1.18, y + 1.15, z));
        railPtsR.push(new THREE.Vector3(1.18, y + 1.15, z));
        if (Math.abs(s) % 2 === 0) {
          for (const px of [-1.18, 1.18]) {
            const post = new THREE.Mesh(sharedPostGeo, mats.cedarDark);
            post.position.set(px, y + 0.62, z);
            g.add(post);
            addGlowLamp(g, px, y + 1.38, z, 0xffc67d, 1.45);
          }
        }
      }
      const railGeoL = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsL), 18, 0.055, 6, false));
      const railGeoR = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsR), 18, 0.055, 6, false));
      const archBeam = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 18, 0.14, 6, false));
      g.add(new THREE.Mesh(railGeoL, mats.cedarDark), new THREE.Mesh(railGeoR, mats.cedarDark), new THREE.Mesh(archBeam, mats.cedarDark));
      addSeabedPilings(g, spot.x, spot.z, [[-1.18, -4.6], [1.18, -4.6], [-1.18, 0], [1.18, 0], [-1.18, 4.6], [1.18, 4.6]], 0.65);
      addBeacon(spot, g, 5.2);
    } else if (spot.kind === 'cherry_swing') {
      const rock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 4.1, 0.9, 10)), mats.stoneBridge);
      rock.position.y = 0.35;
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.56, 4.4, 8)), mats.cedarDark);
      trunk.position.set(-1.1, 2.5, 0);
      trunk.rotation.z = -0.25;
      const branch = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 3.6, 8)), mats.cedarDark);
      branch.position.set(0.4, 4.3, 0);
      branch.rotation.z = Math.PI / 2 - 0.14;
      const crown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 12, 10)), mats.lotusPetal);
      crown.scale.set(1.35, 0.72, 1.15);
      crown.position.set(0.1, 5.2, 0);
      g.add(rock, trunk, branch, crown);

      const swingPivot = new THREE.Group();
      swingPivot.position.set(0.95, 4.25, 0);
      for (const sz of [-0.42, 0.42]) {
        const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.45, 5)), mats.ropeMat);
        rope.position.set(0, -1.22, sz);
        swingPivot.add(rope);
      }
      const swingSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.09, 1.12)), mats.cedarWood);
      swingSeat.position.set(0, -2.45, 0);
      swingPivot.add(swingSeat);
      swingPivot.userData.interact = 'swing';
      swingPivot.userData.spotId = spot.id;
      g.add(swingPivot);
      extraInteractives.push(swingPivot);
      extraSwings.push({ pivot: swingPivot, seat: swingSeat, spotId: spot.id, phase: idx * 0.7, boostTimer: 0 });
      addGlowLamp(g, 1.8, 3.8, 0.8, 0xffc0d2, 2.2);
      addBeacon(spot, g, 7.2);
    } else if (spot.kind === 'firefly_cove') {
      const rock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.9, 4.5, 0.65, 10)), mats.stoneBridge);
      rock.position.y = 0.25;
      g.add(rock);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 2.5;
        const pz = Math.sin(a) * 2.5;
        const h = 1.6 + (i % 2) * 0.9;
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, h, 6)), mats.stoneBridge);
        pillar.position.set(px, 0.55 + h * 0.5, pz);
        g.add(pillar);
        addGlowLamp(g, px, 0.7 + h, pz, 0xffe48f, 1.7);
      }
      addBeacon(spot, g, 4.8);
    } else if (spot.kind === 'wish_tree') {
      const mound = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.8, 0.8, 10)), mats.stoneBridge);
      mound.position.y = 0.3;
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.72, 4.6, 9)), mats.cedarDark);
      trunk.position.y = 2.6;
      const crown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.75, 12, 10)), foliageMat);
      crown.scale.set(1.3, 0.78, 1.3);
      crown.position.y = 5.1;
      g.add(mound, trunk, crown);
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.85, 0.04));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const ribbon = new THREE.Mesh(ribGeo, redRibbonMat);
        ribbon.position.set(Math.cos(a) * 2.2, 3.85 - (i % 3) * 0.2, Math.sin(a) * 2.2);
        g.add(ribbon);
      }
      addStoneToro(g, -2.6, 0.7, 2.2, 0xffaa7a);
      addStoneToro(g, 2.6, 0.7, 2.2, 0xffaa7a);
      addGlowLamp(g, 0, 3.2, 1.6, 0xffaa7a, 2.3);
      addBeacon(spot, g, 7.6);
    } else if (spot.kind === 'maple_pagoda') {
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.7, 5.2)), mats.stoneBridge);
      plinth.position.y = 0.32;
      g.add(plinth);
      for (let s = 0; s < 3; s++) {
        const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.22, 0.48)), mats.stoneBridge);
        st.position.set(0, 0.1 + s * 0.2, 3.15 - s * 0.35);
        g.add(st);
      }
      addSeabedPilings(g, spot.x, spot.z, [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]], 0.25, mats.stoneBridge);
      for (let tier = 0; tier < 3; tier++) {
        const w = 2.8 - tier * 0.56;
        const y = 1.48 + tier * 1.92;
        const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 1.38, w)), mats.cedarWood);
        wall.position.y = y;
        const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.48, 0.68, w + 0.05)), mats.lanternPaper);
        win.position.y = y;
        const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(w * 1.02, 1.0, 4)), mats.roofTile);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = y + 1.04;
        g.add(wall, win, roof);
      }
      const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.09, 1.65, 8)), mats.brass);
      spire.position.y = 7.45;
      g.add(spire);
      addStoneToro(g, -2.1, 0.67, 2.1, 0xffc670);
      addStoneToro(g, 2.1, 0.67, 2.1, 0xffc670);
      addGlowLamp(g, 0, 1.9, 1.75, 0xffc670, 2.2);
      addBeacon(spot, g, 8.8);
    } else if (spot.kind === 'sunset_pier') {
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.34, 11.4)), mats.cedarWood);
      deck.position.y = 0.44;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-1.4, -4.8], [1.4, -4.8], [-1.4, -1.6], [1.4, -1.6], [-1.4, 1.6], [1.4, 1.6], [-1.4, 4.8], [1.4, 4.8]], 0.32);
      for (const sx of [-0.68, 0.68]) {
        const chair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.32, 1.38)), mats.fabricCream);
        chair.position.set(sx, 0.74, -3.6);
        const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.68, 0.14)), mats.cedarDark);
        back.position.set(sx, 1.08, -3.0);
        back.rotation.x = 0.28;
        g.add(chair, back);
      }
      const sideTbl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.46)), mats.cedarDark);
      sideTbl.position.set(0, 0.82, -3.6);
      g.add(sideTbl);
      addTeaTrayProps(g, 0, 1.03, -3.6);
      addGlowLamp(g, -1.45, 1.6, -5.2, 0xffcf80, 1.8);
      addGlowLamp(g, 1.45, 1.6, -5.2, 0xffcf80, 1.8);
      addBeacon(spot, g, 4.6);
    } else if (spot.kind === 'crystal_grotto') {
      const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.6, 1.05, 8, 20, Math.PI)), mats.stoneBridge);
      arch.position.y = -0.1;
      g.add(arch);
      const spireGeo = trackGeo(new THREE.ConeGeometry(0.38, 1.75, 5));
      for (let i = 0; i < 8; i++) {
        const a = (i / 7) * Math.PI;
        const spire = new THREE.Mesh(spireGeo, i % 2 === 0 ? crystalMatA : crystalMatB);
        spire.scale.y = 0.9 + (i % 3) * 0.25;
        spire.position.set(Math.cos(a) * 4.1, Math.sin(a) * 4.1, (i % 2 === 0 ? 1 : -1) * 0.45);
        spire.rotation.z = a - Math.PI / 2;
        g.add(spire);
      }
      addGlowLamp(g, 0, 2.2, 0, 0x9ef0e6, 2.6);
      addBeacon(spot, g, 7.0);
    } else if (spot.kind === 'moon_swing') {
      const rock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 4.2, 0.72, 10)), mats.stoneBridge);
      rock.position.y = 0.25;
      const crescent = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.9, 0.42, 10, 26, Math.PI * 1.45)), moonMat);
      crescent.position.y = 3.35;
      crescent.rotation.z = 0.65;
      g.add(rock, crescent);
      // Animated hanging moon swing seat registered for sitting & boosting!
      const swingPivot = new THREE.Group();
      swingPivot.position.set(0, 4.2, 0.2);
      for (const sx of [-0.46, 0.46]) {
        const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 2.55, 5)), mats.ropeMat);
        rope.position.set(sx, -1.27, 0);
        swingPivot.add(rope);
      }
      const swingSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.09, 0.46)), mats.fabricCream);
      swingSeat.position.set(0, -2.55, 0);
      swingPivot.add(swingSeat);
      swingPivot.userData.interact = 'swing';
      swingPivot.userData.spotId = spot.id;
      g.add(swingPivot);
      extraInteractives.push(swingPivot);
      extraSwings.push({ pivot: swingPivot, seat: swingSeat, spotId: spot.id, phase: idx * 0.85, boostTimer: 0 });
      addGlowLamp(g, 0, 3.0, 0.4, 0xffe49c, 2.8);
      addBeacon(spot, g, 6.8);
    } else if (spot.kind === 'music_pavilion') {
      const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.1, 4.5, 0.5, 8)), mats.cedarWood);
      deck.position.y = 0.24;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-3.1, -2.2], [3.1, -2.2], [-3.1, 2.2], [3.1, 2.2]], 0.22);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.45, 7)), mats.cedarDark);
        post.position.set(Math.cos(a) * 2.85, 1.95, Math.sin(a) * 2.85);
        g.add(post);
      }
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 1.7, 8)), mats.roofTile);
      roof.position.y = 4.4;
      const harpFrame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.88, 0.085, 7, 16, Math.PI * 1.2)), mats.brass);
      harpFrame.position.y = 1.65;
      harpFrame.rotation.z = 0.35;
      g.add(roof, harpFrame);
      addHarpStrings(g, 0, 0.85, 0, 1.45, 6);
      addGlowLamp(g, 0, 1.85, 0, 0xffd592, 2.3);
      addBeacon(spot, g, 6.4);
    } else if (spot.kind === 'floral_arch') {
      const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.9, 0.28, 8, 24, Math.PI)), mats.fabricCream);
      arch.position.y = 0.2;
      g.add(arch);
      const bloomGeo = trackGeo(new THREE.SphereGeometry(0.42, 7, 6));
      for (let i = 0; i < 11; i++) {
        const a = (i / 10) * Math.PI;
        const bloom = new THREE.Mesh(bloomGeo, mats.lotusPetal);
        bloom.position.set(Math.cos(a) * 3.9, 0.3 + Math.sin(a) * 3.9, (i % 2 === 0 ? 1 : -1) * 0.22);
        g.add(bloom);
      }
      addSeabedPilings(g, spot.x, spot.z, [[-3.9, 0], [3.9, 0]], 0.3);
      addGlowLamp(g, 0, 4.15, 0, 0xffc2d2, 2.5);
      addBeacon(spot, g, 5.4);
    } else if (spot.kind === 'floating_stage') {
      const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.6, 4.9, 0.48, 8)), mats.cedarWood);
      deck.position.y = 0.24;
      const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.62, 0.08, 6, 8)), mats.brass);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.46;
      const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 0.06, 16)), cushionRoseMat);
      rug.position.y = 0.5;
      g.add(deck, trim, rug);
      addSeabedPilings(g, spot.x, spot.z, [[-3.6, -2.5], [3.6, -2.5], [-3.6, 2.5], [3.6, 2.5]], 0.2);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        addGlowLamp(g, Math.cos(a) * 3.95, 0.88, Math.sin(a) * 3.95, 0xffd58f, 1.5);
      }
      addBeacon(spot, g, 4.5);
    } else if (spot.kind === 'love_lock_pier') {
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.32, 9.2)), mats.cedarWood);
      deck.position.y = 0.42;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-1.2, -3.6], [1.2, -3.6], [-1.2, 0], [1.2, 0], [-1.2, 3.6], [1.2, 3.6]], 0.32);
      for (const sx of [-1.22, 1.22]) {
        for (const sz of [-3.4, 0, 3.4]) {
          const post = new THREE.Mesh(sharedPostGeo, mats.cedarDark);
          post.position.set(sx, 1.12, sz);
          g.add(post);
        }
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 7.2)), mats.cedarDark);
        rail.position.set(sx, 1.55, 0);
        g.add(rail);
        for (let l = -2.4; l <= 2.4; l += 0.8) {
          const lock = new THREE.Mesh(sharedLockGeo, mats.brass);
          lock.position.set(sx, 1.38, l);
          g.add(lock);
        }
      }
      addGlowLamp(g, 0, 1.9, -4.1, 0xffb8ca, 2.2);
      addBeacon(spot, g, 4.7);
    } else if (spot.kind === 'sakura_shrine') {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.1, 4.7, 0.55, 8)), mats.stoneBridge);
      base.position.y = 0.28;
      g.add(base);
      addSeabedPilings(g, spot.x, spot.z, [[-3.1, -2.1], [3.1, -2.1], [-3.1, 2.1], [3.1, 2.1]], 0.25, mats.stoneBridge);
      for (const sx of [-1.7, 1.7]) {
        const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.32, 8)), mats.stoneBridge);
        plinth.position.set(sx, 0.65, 0);
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.23, 4.2, 8)), shrineMat);
        pillar.position.set(sx, 2.65, 0);
        g.add(plinth, pillar);
      }
      const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.7, 0.22, 0.26)), shrineMat);
      nuki.position.y = 3.92;
      const kasagiCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.0, 4.95, 0),
        new THREE.Vector3(-1.4, 4.65, 0),
        new THREE.Vector3(0, 4.58, 0),
        new THREE.Vector3(1.4, 4.65, 0),
        new THREE.Vector3(3.0, 4.95, 0),
      ]);
      const kasagi = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(kasagiCurve, 16, 0.22, 6, false)), shrineMat);
      const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 8, 8)), mats.brass);
      bell.position.set(0, 3.62, 0);
      g.add(nuki, kasagi, bell);
      addStoneToro(g, -2.8, 0.55, 2.1, 0xffd088);
      addStoneToro(g, 2.8, 0.55, 2.1, 0xffd088);
      addGlowLamp(g, 0, 4.15, 0, 0xffd088, 2.3);
      addBeacon(spot, g, 6.4);
    } else if (spot.kind === 'crystal_fountain') {
      const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.1, 4.6, 0.55, 14)), marbleMat);
      basin.position.y = 0.26;
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.85, 0.2, 8, 22)), marbleMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.56;
      const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.7, 3.7, 0.12, 18)), waterPoolMat);
      pool.position.y = 0.49;
      const centerSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.58, 3.85, 6)), crystalMat);
      centerSpire.position.y = 2.4;
      g.add(basin, rim, pool, centerSpire);
      addSeabedPilings(g, spot.x, spot.z, [[-3.1, -3.1], [3.1, -3.1], [-3.1, 3.1], [3.1, 3.1]], 0.22, marbleMat);
      const shardGeo = trackGeo(new THREE.ConeGeometry(0.42, 2.45, 5));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(shardGeo, i % 2 === 0 ? crystalMat : crystalMatB);
        shard.scale.y = 0.8 + (i % 2) * 0.38;
        shard.position.set(Math.cos(a) * 1.28, 1.55, Math.sin(a) * 1.28);
        shard.rotation.z = Math.cos(a) * 0.26;
        shard.rotation.x = -Math.sin(a) * 0.22;
        g.add(shard);
      }
      addGlowLamp(g, 0, 2.7, 0, 0xa8f5eb, 2.6);
      addBeacon(spot, g, 5.6);
    } else if (spot.kind === 'crescent_gazebo') {
      const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.9, 4.3, 0.48, 12)), marbleMat);
      deck.position.y = 0.24;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]], 0.2, marbleMat);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 8)), marbleMat);
        col.position.set(Math.cos(a) * 2.5, 1.95, Math.sin(a) * 2.5);
        g.add(col);
      }
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.9, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mats.fabricCream,
      );
      dome.position.y = 3.6;
      dome.scale.set(1, 0.55, 1);
      const tbl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 0.42, 10)), marbleMat);
      tbl.position.y = 0.69;
      g.add(dome, tbl);
      addTeaTrayProps(g, 0, 0.9, 0);
      addGlowLamp(g, 0, 2.6, 0, 0xffe4a0, 2.4);
      addBeacon(spot, g, 6.2);
    } else if (spot.kind === 'bamboo_bridge') {
      const railL: THREE.Vector3[] = [];
      const railR: THREE.Vector3[] = [];
      for (let s = -4; s <= 4; s++) {
        const z = s * 1.1;
        const y = 0.48 + (1 - (s * s) / 18) * 1.45;
        const span = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.14, 0.92)), bambooMat);
        span.position.set(0, y, z);
        g.add(span);
        railL.push(new THREE.Vector3(-1.08, y + 0.95, z));
        railR.push(new THREE.Vector3(1.08, y + 0.95, z));
        if (Math.abs(s) % 2 === 0) {
          for (const px of [-1.08, 1.08]) {
            const p = new THREE.Mesh(sharedPostGeo, bambooMat);
            p.scale.y = 0.85;
            p.position.set(px, y + 0.48, z);
            g.add(p);
          }
        }
      }
      g.add(
        new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railL), 16, 0.055, 6, false)), bambooMat),
        new THREE.Mesh(trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railR), 16, 0.055, 6, false)), bambooMat),
      );
      addSeabedPilings(g, spot.x, spot.z, [[-1.08, -4.4], [1.08, -4.4], [-1.08, 0], [1.08, 0], [-1.08, 4.4], [1.08, 4.4]], 0.52, bambooMat);
      addGlowLamp(g, -1.08, 2.05, 0, 0xffd584, 1.85);
      addGlowLamp(g, 1.08, 2.05, 0, 0xffd584, 1.85);
      addBeacon(spot, g, 4.9);
    } else if (spot.kind === 'tea_pavilion') {
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.42, 5.8)), mats.cedarWood);
      deck.position.y = 0.44;
      g.add(deck);
      addSeabedPilings(g, spot.x, spot.z, [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]], 0.25);
      for (const sx of [-2.25, 2.25]) {
        for (const sz of [-2.25, 2.25]) {
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.25, 7)), mats.cedarDark);
          post.position.set(sx, 2.15, sz);
          g.add(post);
        }
      }
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.5, 1.55, 4)), mats.roofTile);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.4;
      const table = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.4, 10)), mats.cedarDark);
      table.position.y = 0.85;
      const cushA = new THREE.Mesh(sharedCushionGeo, cushionRoseMat);
      cushA.position.set(-1.12, 0.7, 0);
      const cushB = new THREE.Mesh(sharedCushionGeo, cushionJadeMat);
      cushB.position.set(1.12, 0.7, 0);
      g.add(roof, table, cushA, cushB);
      addTeaTrayProps(g, 0, 1.06, 0);
      addGlowLamp(g, 0, 2.8, 0, 0xffc878, 2.3);
      addBeacon(spot, g, 6.2);
    } else if (spot.kind === 'harp_dock') {
      const dock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 3.9, 0.45, 10)), mats.cedarWood);
      dock.position.y = 0.26;
      const harp = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.38, 0.1, 8, 20, Math.PI * 1.25)), mats.brass);
      harp.position.y = 1.95;
      harp.rotation.z = 0.35;
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 1.1, 0.28, 10)), mats.cedarDark);
      ped.position.y = 0.6;
      g.add(dock, harp, ped);
      addHarpStrings(g, 0, 0.72, 0, 2.15, 7);
      addSeabedPilings(g, spot.x, spot.z, [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]], 0.22);
      addGlowLamp(g, 0, 2.2, 0, 0xffe094, 2.4);
      addBeacon(spot, g, 5.1);
    } else if (spot.kind === 'sky_observatory') {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.9, 4.5, 0.72, 12)), mats.stoneBridge);
      base.position.y = 0.3;
      const brassRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.25, 0.12, 8, 24)), mats.brass);
      brassRing.position.y = 2.6;
      brassRing.rotation.x = 0.48;
      const eqRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.85, 0.08, 6, 22)), mats.brass);
      eqRing.position.y = 2.6;
      eqRing.rotation.y = Math.PI / 3;
      const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 2.45, 10)), mats.brass);
      scope.position.set(0, 2.45, 0);
      scope.rotation.x = 0.78;
      g.add(base, brassRing, eqRing, scope);
      addStoneToro(g, -2.6, 0.65, 2.2, 0xfff0b2);
      addStoneToro(g, 2.6, 0.65, 2.2, 0xfff0b2);
      addGlowLamp(g, 0, 3.2, 0, 0xfff0b2, 2.5);
      addBeacon(spot, g, 5.8);
    }

    // Strategic regional PointLight pooling (~13 lights instead of 50!) cuts fragment shader cost dramatically
    if (idx % 4 === 0) {
      const ptLight = new THREE.PointLight(0xffcb82, 2.8, 22, 1.5);
      ptLight.position.set(0, 3.2, 0);
      g.add(ptLight);
      lanternLights.push(ptLight);
    }

    g.userData.interact = 'checkin';
    g.userData.spotId = spot.id;
    scene.add(g);
  });

  return { windmillSails, checkInBeacons, extraSwings, extraInteractives, disposableGeos, disposableMats };
}

function buildFireworks(mats: WorldMaterials, scene: THREE.Scene): FireworkBurstVisual[] {
  const colors = [0xffc77d, 0xff9ec2, 0x95f0e2];
  const bursts: FireworkBurstVisual[] = [];
  for (let b = 0; b < 3; b++) {
    const count = 48;
    const pos = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 7.5 + Math.random() * 5.5;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed * 0.8 + 1.5;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 1.15,
      map: mats.softGlowTex,
      color: colors[b % colors.length],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.visible = false;
    scene.add(points);
    bursts.push({
      points,
      velocities,
      origin: new THREE.Vector3(),
      active: false,
      age: 0,
      duration: 2.1,
    });
  }
  return bursts;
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
  const leapingFishData = buildLeapingKoi(scene);
  const swimmingFishData = buildSwimmingFish(scene);
  const baitFish = buildBaitFish(scene);
  const duckData = buildMandarinDucks(mats, scene);
  const butterflyData = buildButterflies(scene);
  const dragonflyData = buildDragonflies(scene);
  const turtleData = buildTurtles(mats, scene);
  const shootingStars = buildShootingStars(scene);
  const fireworks = buildFireworks(mats, scene);

  const interactiveObjects: THREE.Object3D[] = [
    boat.cookingRig.group,
    boat.sleepingBerth.group,
    boat.teaSet,
    boat.musicRig.group,
    boat.wishingBell.group,
    boat.bowLanternSwing,
    ...checkInData.checkInBeacons.map((b) => b.ring),
    ...checkInData.extraInteractives,
  ];

  const roamAvatarRig = createChibiPersonRig(mats, DEFAULT_AVATAR_CUSTOMIZATION, 0);
  roamAvatarRig.group.visible = false;
  scene.add(roamAvatarRig.group);

  const loveCreatureData = buildLoveCreatures(scene, interactiveObjects);
  const npcs = buildLakeNpcs(mats, scene, interactiveObjects);
  const slalomBuoys = buildSlalomBuoys(mats, scene);

  // Underwater oxygen & bioluminescent bubble trail particles for diving
  const bubbleCount = 42;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    size: 0.24,
    map: mats.softGlowTex,
    color: '#9cf6ff',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const diveBubbles = new THREE.Points(bubbleGeo, bubbleMat);
  diveBubbles.visible = false;
  diveBubbles.frustumCulled = false;
  scene.add(diveBubbles);

  // Swim / wading soft feathered water ripple rings & crisp white splash droplets
  const swimRipples: THREE.Mesh[] = [];
  const swimRippleGeo = new THREE.PlaneGeometry(1.05, 1.05);
  swimRippleGeo.rotateX(-Math.PI / 2);
  const rippleMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      map: mats.wakeRingTex,
      color: '#e6f5ff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    rippleMats.push(rMat);
    const rMesh = new THREE.Mesh(swimRippleGeo, rMat);
    rMesh.visible = false;
    scene.add(rMesh);
    swimRipples.push(rMesh);
  }

  const foamDropCanvas = document.createElement('canvas');
  foamDropCanvas.width = 64;
  foamDropCanvas.height = 64;
  const fCtx = foamDropCanvas.getContext('2d');
  if (fCtx) {
    const grad = fCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.42, 'rgba(225, 245, 255, 0.58)');
    grad.addColorStop(1, 'rgba(210, 240, 255, 0)');
    fCtx.fillStyle = grad;
    fCtx.fillRect(0, 0, 64, 64);
  }
  const foamDropTex = new THREE.CanvasTexture(foamDropCanvas);
  foamDropTex.colorSpace = THREE.SRGBColorSpace;

  const foamCount = 24;
  const foamPos = new Float32Array(foamCount * 3);
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPos, 3));
  const foamMat = new THREE.PointsMaterial({
    size: 0.14,
    map: foamDropTex,
    color: '#f2fbff',
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const swimFoam = new THREE.Points(foamGeo, foamMat);
  swimFoam.visible = false;
  swimFoam.frustumCulled = false;
  scene.add(swimFoam);

  // Pooled splash droplet burst for oar strokes & dive entries (zero per-frame allocations)
  const splashCount = 48;
  const splashPos = new Float32Array(splashCount * 3);
  const splashVelocities = new Float32Array(splashCount * 3);
  const splashAges = new Float32Array(splashCount);
  splashAges.fill(99);
  for (let i = 0; i < splashCount; i++) splashPos[i * 3 + 1] = -50;
  const splashGeo = new THREE.BufferGeometry();
  splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
  const splashMat = new THREE.PointsMaterial({
    size: 0.28,
    map: mats.softGlowTex,
    color: '#eef9ff',
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const splashPoints = new THREE.Points(splashGeo, splashMat);
  splashPoints.frustumCulled = false;
  scene.add(splashPoints);

  // Romantic flock of 12 doves gliding in an iconic Heart Formation across the sky
  const heartBirdsGroup = new THREE.Group();
  const heartBirdWings: THREE.Object3D[] = [];
  const hBirdMat = new THREE.MeshStandardMaterial({ color: '#fff8f2', roughness: 0.55 });
  const hWingGeo = new THREE.BoxGeometry(0.62, 0.04, 0.22);
  const hBodyGeo = new THREE.CapsuleGeometry(0.11, 0.28, 4, 6);
  for (let i = 0; i < 12; i++) {
    const u = (i / 12) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(u), 3) * 0.42;
    const hy = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 0.34;
    const bird = new THREE.Group();
    bird.position.set(hx, hy, (i % 3 - 1) * 0.7);
    const body = new THREE.Mesh(hBodyGeo, hBirdMat);
    body.rotation.x = Math.PI / 2;
    bird.add(body);
    const lw = new THREE.Mesh(hWingGeo, hBirdMat);
    lw.position.x = -0.3;
    const rw = new THREE.Mesh(hWingGeo, hBirdMat);
    rw.position.x = 0.3;
    bird.add(lw, rw);
    heartBirdWings.push(lw, rw);
    heartBirdsGroup.add(bird);
  }
  heartBirdsGroup.position.set(0, 26, -34);
  scene.add(heartBirdsGroup);

  // Grounded multi-layer environmental dressing around check-in islets & coves
  // (Every prop sits flush on islandWalkHeightAt or on a wooden pontoon deck with seabed pilings!)
  const swings: Array<{ pivot: THREE.Group; seat: THREE.Mesh; spotId: string; phase: number; boostTimer: number }> = [
    ...checkInData.extraSwings,
  ];
  const benches: Array<{ group: THREE.Group; seatY: number; spotId: string }> = [];
  const collectibles: Array<{ group: THREE.Group; spotId: string; baseY: number; phase: number; collected: boolean }> = [];
  const shoreBoats: Array<{ group: THREE.Group; phase: number }> = [];
  const disposableGeos: THREE.BufferGeometry[] = [...checkInData.disposableGeos, hBodyGeo, splashGeo];
  const disposableMats: THREE.Material[] = [...checkInData.disposableMats, ...rippleMats, splashMat];

  const pontoonDeckGeo = new THREE.CylinderGeometry(1.45, 1.5, 0.16, 10);
  const pontoonPilingGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6);
  const lanternPostGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.95, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.24, 0.18, 6);
  const lanternBodyGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 6);
  const lanternWarmMat = new THREE.MeshStandardMaterial({
    color: '#ffe3a8',
    emissive: '#f5b45e',
    emissiveIntensity: 0.72,
    roughness: 0.45,
  });
  disposableGeos.push(pontoonDeckGeo, pontoonPilingGeo, lanternPostGeo, lanternCapGeo, lanternBodyGeo);
  disposableMats.push(lanternWarmMat);

  const addGroundedPontoon = (px: number, pz: number, radiusScale = 1): number => {
    const gy = islandWalkHeightAt(px, pz);
    if (gy >= 0.05) return gy;
    const deck = new THREE.Mesh(pontoonDeckGeo, mats.cedarWood);
    deck.position.set(px, 0.08, pz);
    deck.scale.set(radiusScale, 1, radiusScale);
    scene.add(deck);
    const bedY = lakebedHeightAt(px, pz);
    const pileH = Math.max(1.0, 0.08 - bedY);
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + 0.3;
      const pr = 1.15 * radiusScale;
      const pile = new THREE.Mesh(pontoonPilingGeo, mats.cedarDark);
      pile.scale.y = pileH / 2.2;
      pile.position.set(px + Math.cos(ang) * pr, 0.08 - pileH * 0.5, pz + Math.sin(ang) * pr);
      scene.add(pile);
    }
    return 0.16;
  };

  const decorCount = CHECKIN_SPOTS.length * 4;
  const flowerGeo = new THREE.SphereGeometry(0.14, 6, 5);
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#f7b2c8', roughness: 0.6 });
  const shellGeo = new THREE.ConeGeometry(0.12, 0.16, 6);
  const shellMat = new THREE.MeshStandardMaterial({ color: '#f5e6d8', roughness: 0.45 });
  const grassGeo = new THREE.ConeGeometry(0.16, 0.52, 5);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#5c8f68', roughness: 0.85 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, decorCount);
  const shellInst = new THREE.InstancedMesh(shellGeo, shellMat, decorCount);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, decorCount * 2);
  disposableGeos.push(flowerGeo, shellGeo, grassGeo);
  disposableMats.push(flowerMat, shellMat, grassMat);

  const dummy = new THREE.Object3D();
  let fi = 0;
  let si = 0;
  let gi = 0;

  // Underwater coral reefs seated flush on lakebedHeightAt
  const coralColors = ['#e8839c', '#5eb8b0', '#ebb16d', '#c78ec9', '#df7668'];
  const coralGeo = new THREE.DodecahedronGeometry(0.38, 1);
  const coralMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.02 });
  const coralTotal = 180;
  const coralInst = new THREE.InstancedMesh(coralGeo, coralMat, coralTotal);
  disposableGeos.push(coralGeo);
  disposableMats.push(coralMat);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < coralTotal; i++) {
    const clusterIdx = i % 30;
    const spot = CHECKIN_SPOTS[(clusterIdx * 17) % CHECKIN_SPOTS.length];
    const ang = (i * 2.39996) % (Math.PI * 2);
    const dist = 6 + (i % 6) * 2.3;
    const cx = spot.x + Math.cos(ang) * dist;
    const cz = spot.z + Math.sin(ang) * dist;
    const bedY = lakebedHeightAt(cx, cz);
    if (bedY < -0.55) {
      const sx = 0.7 + ((i * 7) % 10) * 0.14;
      const sy = 0.55 + ((i * 5) % 9) * 0.18;
      dummy.position.set(cx, bedY + sy * 0.28, cz);
      dummy.rotation.set(((i * 3) % 5) * 0.12, ang, ((i * 2) % 4) * 0.08);
      dummy.scale.set(sx, sy, sx);
    } else {
      dummy.position.set(0, -40, 0);
      dummy.scale.setScalar(0.001);
    }
    dummy.updateMatrix();
    coralInst.setMatrixAt(i, dummy.matrix);
    tmpColor.set(coralColors[i % coralColors.length]);
    coralInst.setColorAt(i, tmpColor);
  }
  coralInst.instanceMatrix.needsUpdate = true;
  if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
  coralInst.computeBoundingSphere();
  scene.add(coralInst);

  // Mossy shoreline boulders & stepping stones encircling karst islands for organic waterfront silhouette
  const boulderGeo = new THREE.DodecahedronGeometry(0.9, 1);
  const boulderMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02 });
  const bouldersPerIsland = 7;
  const shoreBoulderCount = ISLAND_COLLIDERS.length * bouldersPerIsland;
  const shoreBoulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, shoreBoulderCount);
  disposableGeos.push(boulderGeo);
  disposableMats.push(boulderMat);
  const boulderTones = ['#5e6664', '#6d7569', '#535e5a', '#7c7e73'];
  let bi = 0;
  ISLAND_COLLIDERS.forEach((isl, iIdx) => {
    for (let k = 0; k < bouldersPerIsland; k++) {
      const ang = (k / bouldersPerIsland) * Math.PI * 2 + iIdx * 0.61;
      const dist = isl.radius * (0.94 + ((iIdx + k) % 3) * 0.06);
      const bx = isl.x + Math.cos(ang) * dist;
      const bz = isl.z + Math.sin(ang) * dist;
      const scX = 0.85 + ((iIdx * 3 + k * 5) % 8) * 0.16;
      const scY = 0.45 + ((iIdx * 5 + k * 3) % 6) * 0.13;
      const scZ = 0.8 + ((iIdx * 7 + k * 2) % 7) * 0.15;
      dummy.position.set(bx, -0.05 + scY * 0.25, bz);
      dummy.rotation.set(((k * 3) % 5) * 0.08, ang, ((iIdx + k) % 4) * 0.09);
      dummy.scale.set(scX, scY, scZ);
      dummy.updateMatrix();
      shoreBoulderInst.setMatrixAt(bi, dummy.matrix);
      tmpColor.set(boulderTones[(iIdx + k) % boulderTones.length]);
      shoreBoulderInst.setColorAt(bi, tmpColor);
      bi++;
    }
  });
  shoreBoulderInst.instanceMatrix.needsUpdate = true;
  if (shoreBoulderInst.instanceColor) shoreBoulderInst.instanceColor.needsUpdate = true;
  shoreBoulderInst.computeBoundingSphere();
  scene.add(shoreBoulderInst);

  CHECKIN_SPOTS.forEach((spot, idx) => {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + idx * 0.45;
      const dist = 2.6 + (k % 2) * 1.1;
      const fx = spot.x + Math.cos(a) * dist;
      const fz = spot.z + Math.sin(a) * dist;
      const fGy = islandWalkHeightAt(fx, fz);
      if (fGy >= 0.05) {
        dummy.position.set(fx, fGy + 0.11, fz);
        dummy.scale.setScalar(0.85 + ((idx + k) % 3) * 0.25);
      } else {
        // Floating lotus petal cluster on open water
        dummy.position.set(fx, 0.03, fz);
        dummy.scale.set(1.15, 0.35, 1.15);
      }
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(fi++, dummy.matrix);

      const sx = spot.x + Math.cos(a + 0.35) * (dist + 0.7);
      const sz = spot.z + Math.sin(a + 0.35) * (dist + 0.7);
      const sGy = islandWalkHeightAt(sx, sz);
      if (sGy >= 0.05) {
        dummy.position.set(sx, sGy + 0.06, sz);
        dummy.scale.setScalar(0.8 + (k % 2) * 0.3);
      } else {
        dummy.position.set(sx, lakebedHeightAt(sx, sz) + 0.06, sz);
        dummy.scale.setScalar(0.9 + (k % 2) * 0.3);
      }
      dummy.rotation.set(Math.PI * 0.45, a, 0);
      dummy.updateMatrix();
      shellInst.setMatrixAt(si++, dummy.matrix);

      // Shoreline grass tufts seated strictly on land above water
      for (let g = 0; g < 2; g++) {
        const ga = a + g * 0.8 + 0.2;
        const gd = 3.6 + g * 1.4;
        const gx = spot.x + Math.cos(ga) * gd;
        const gz = spot.z + Math.sin(ga) * gd;
        const gGy = islandWalkHeightAt(gx, gz);
        if (gGy >= 0.05) {
          dummy.position.set(gx, gGy + 0.22, gz);
          dummy.rotation.set(Math.sin(idx + g) * 0.1, ga, Math.cos(k + g) * 0.1);
          dummy.scale.set(0.8 + (g % 2) * 0.3, 0.75 + ((idx + k + g) % 3) * 0.28, 0.8);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        grassInst.setMatrixAt(gi++, dummy.matrix);
      }
    }

    // Shoreline swaying grass/reed cluster (real wind animation via swayFoliage!)
    if (idx % 2 === 0) {
      const gx = spot.x + 3.2 * Math.cos(idx * 1.3);
      const gz = spot.z + 3.2 * Math.sin(idx * 1.3);
      const gGy = islandWalkHeightAt(gx, gz);
      if (gGy >= 0.05) {
        const tuft = new THREE.Group();
        tuft.position.set(gx, gGy, gz);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(grassGeo, grassMat);
          blade.position.set((b - 1) * 0.14, 0.24, (b % 2) * 0.08);
          blade.rotation.z = (b - 1) * 0.16;
          tuft.add(blade);
        }
        scene.add(tuft);
        swayFoliage.push({ obj: tuft, phase: idx * 0.7, amp: 0.09 });
      }
    }

    // Shoreline glowing wooden lantern post every 5th check-in spot
    if (idx % 5 === 3) {
      const lx = spot.x - 2.6;
      const lz = spot.z - 1.9;
      const lBaseY = addGroundedPontoon(lx, lz, 0.52);
      const postG = new THREE.Group();
      postG.position.set(lx, lBaseY, lz);
      const post = new THREE.Mesh(lanternPostGeo, mats.cedarDark);
      post.position.y = 0.975;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.07), mats.cedarDark);
      arm.position.set(0.2, 1.85, 0);
      const body = new THREE.Mesh(lanternBodyGeo, lanternWarmMat);
      body.position.set(0.38, 1.62, 0);
      const cap = new THREE.Mesh(lanternCapGeo, mats.wroughtIron);
      cap.position.set(0.38, 1.79, 0);
      postG.add(post, arm, body, cap);
      scene.add(postG);
    }

    // Interactive wooden bench grounded cleanly on land or wooden pontoon
    if (idx % 4 === 1) {
      const bx = spot.x + 2.8;
      const bz = spot.z + 1.8;
      const bBaseY = addGroundedPontoon(bx, bz, 0.88);
      const benchG = new THREE.Group();
      benchG.position.set(bx, bBaseY, bz);
      benchG.rotation.y = idx * 0.6;
      benchG.userData.interact = 'sit_bench';
      benchG.userData.spotId = spot.id;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.48), mats.cedarWood);
      seat.position.y = 0.42;
      benchG.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.08), mats.cedarDark);
      back.position.set(0, 0.68, -0.2);
      benchG.add(back);
      for (const sx of [-0.6, 0.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.44), mats.cedarDark);
        leg.position.set(sx, 0.21, 0);
        benchG.add(leg);
      }
      scene.add(benchG);
      interactiveObjects.push(benchG);
      benches.push({ group: benchG, seatY: bBaseY + 0.48, spotId: spot.id });
    }

    // Interactive animated garden swing grounded cleanly with swinging pivot!
    if (idx % 6 === 2) {
      const swx = spot.x - 3.0;
      const swz = spot.z + 2.2;
      const swBaseY = addGroundedPontoon(swx, swz, 1.15);
      const swingG = new THREE.Group();
      swingG.position.set(swx, swBaseY, swz);
      swingG.rotation.y = idx * 0.4;
      swingG.userData.interact = 'swing';
      swingG.userData.spotId = spot.id;
      for (const sx of [-1.05, 1.05]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), mats.cedarDark);
        p.position.set(sx, 1.3, 0);
        swingG.add(p);
      }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.35, 6), mats.cedarDark);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0, 2.58, 0);
      swingG.add(beam);
      const swingPivot = new THREE.Group();
      swingPivot.position.set(0, 2.58, 0);
      const sSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.42), mats.cedarWood);
      sSeat.position.set(0, -1.9, 0);
      swingPivot.add(sSeat);
      for (const rx of [-0.42, 0.42]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 5), mats.ropeMat);
        rope.position.set(rx, -0.95, 0);
        swingPivot.add(rope);
      }
      swingG.add(swingPivot);
      scene.add(swingG);
      interactiveObjects.push(swingG);
      swings.push({ pivot: swingPivot, seat: sSeat, spotId: spot.id, phase: idx * 0.9, boostTimer: 0 });
    }

    // Glowing one-time collectible blossom/seashell grounded cleanly above real surface
    if (idx % 5 === 0) {
      const cx = spot.x + 1.8;
      const cz = spot.z - 2.4;
      const cBaseY = islandWalkHeightAt(cx, cz);
      const orbBaseY = Math.max(0.45, cBaseY + 0.55);
      const itemG = new THREE.Group();
      itemG.position.set(cx, orbBaseY, cz);
      itemG.userData.interact = 'gather_item';
      itemG.userData.spotId = spot.id;
      const orbMat = new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? '#ffd0e0' : '#b2f0eb',
        emissive: idx % 2 === 0 ? '#f082a8' : '#66d6cc',
        emissiveIntensity: 0.72,
        roughness: 0.28,
      });
      const orbGeo = new THREE.OctahedronGeometry(0.24, 0);
      const orb = new THREE.Mesh(orbGeo, orbMat);
      itemG.add(orb);
      scene.add(itemG);
      interactiveObjects.push(itemG);
      disposableGeos.push(orbGeo);
      disposableMats.push(orbMat);
      collectibles.push({
        group: itemG,
        spotId: spot.id,
        baseY: orbBaseY,
        phase: idx * 0.7,
        collected: false,
      });
    }
  });

  // 6 moored small wooden rowboats gently bobbing near coves
  const hullMiniGeo = new THREE.BoxGeometry(1.15, 0.34, 2.5);
  const benchMiniGeo = new THREE.BoxGeometry(0.95, 0.08, 0.26);
  const prowMiniGeo = new THREE.ConeGeometry(0.65, 0.7, 4);
  disposableGeos.push(hullMiniGeo, benchMiniGeo, prowMiniGeo);
  for (let b = 0; b < 6; b++) {
    const spot = CHECKIN_SPOTS[(b * 8 + 3) % CHECKIN_SPOTS.length];
    const mbX = spot.x + 5.8 * Math.cos(b * 1.1);
    const mbZ = spot.z + 5.8 * Math.sin(b * 1.1);
    if (islandWalkHeightAt(mbX, mbZ) > -0.25) continue;
    const g = new THREE.Group();
    g.position.set(mbX, 0.02, mbZ);
    g.rotation.y = b * 1.3;
    const hull = new THREE.Mesh(hullMiniGeo, mats.cedarWood);
    hull.position.y = 0.06;
    const prow = new THREE.Mesh(prowMiniGeo, mats.cedarDark);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 0.14, -1.55);
    const seatA = new THREE.Mesh(benchMiniGeo, mats.cedarDark);
    seatA.position.set(0, 0.2, -0.35);
    const seatB = new THREE.Mesh(benchMiniGeo, mats.cedarDark);
    seatB.position.set(0, 0.2, 0.45);
    g.add(hull, prow, seatA, seatB);
    scene.add(g);
    shoreBoats.push({ group: g, phase: b * 1.4 });
  }

  flowerInst.instanceMatrix.needsUpdate = true;
  shellInst.instanceMatrix.needsUpdate = true;
  grassInst.instanceMatrix.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  shellInst.computeBoundingSphere();
  grassInst.computeBoundingSphere();
  scene.add(flowerInst);
  scene.add(shellInst);
  scene.add(grassInst);

  return {
    boat,
    roamAvatarRig,
    loveCreatures: loveCreatureData.creatures,
    npcs,
    slalomBuoys,
    diveBubbles,
    swimRipples,
    swimFoam,
    heartBirds: { group: heartBirdsGroup, wings: heartBirdWings },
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
    leapingFish: leapingFishData.fish,
    swimmingFish: swimmingFishData.fish,
    baitFish,
    ducks: duckData.ducks,
    butterflies: butterflyData.butterflies,
    dragonflies: dragonflyData.dragonflies,
    turtles: turtleData.turtles,
    shootingStars,
    fireworks,
    interactiveObjects,
    godRays: godRayData.group,
    godRayMaterials: godRayData.materials,
    windmillSails: checkInData.windmillSails,
    checkInBeacons: checkInData.checkInBeacons,
    swings,
    benches,
    collectibles,
    shoreBoats,
    splashParticles: {
      points: splashPoints,
      velocities: splashVelocities,
      ages: splashAges,
      maxAge: 0.72,
      cursor: 0,
    },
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
      bubbleGeo.dispose();
      bubbleMat.dispose();
      swimRippleGeo.dispose();
      rippleMats.forEach((m) => m.dispose());
      foamDropTex.dispose();
      foamGeo.dispose();
      foamMat.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      hBirdMat.dispose();
      hWingGeo.dispose();
      boat.partnerOneRig.dispose();
      boat.partnerTwoRig.dispose();
      roamAvatarRig.dispose();
      loveCreatureData.dispose();
      fireworks.forEach((fw) => {
        fw.points.geometry.dispose();
        (fw.points.material as THREE.Material).dispose();
      });
      leapingFishData.dispose();
      swimmingFishData.dispose();
      baitFish.dispose();
      duckData.dispose();
      butterflyData.dispose();
      dragonflyData.dispose();
      turtleData.dispose();
    },
  };
}
