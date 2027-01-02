import * as THREE from 'three';
import type { AvatarCustomization } from '../game/protocol';
import {
  DEFAULT_AVATAR_CUSTOMIZATION,
  LAKE_NPCS,
  LOVE_CREATURES,
  SLALOM_BUOYS,
  islandWalkHeightAt,
  type LoveCreatureDef,
  type NpcDef,
  type SlalomBuoyDef,
} from '../game/rules';
import type { WorldMaterials } from './materials';
import { lakebedHeightAt } from './waterAndSky';

export const CHIBI_STANDING_FOOT_OFFSET = 0.38;
export const CHIBI_SUPINE_HALF_DEPTH = 0.215;

export interface ChibiPersonRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  legsPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  eyelidLeft: THREE.Mesh;
  eyelidRight: THREE.Mesh;
  blushLeft: THREE.Mesh;
  blushRight: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  applyCustomization: (custom: AvatarCustomization) => void;
  dispose: () => void;
}

export interface LoveCreatureVisual {
  def: LoveCreatureDef;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  wingLeft?: THREE.Object3D;
  wingRight?: THREE.Object3D;
  tailPivot?: THREE.Object3D;
  heartSprite: THREE.Sprite;
  baseY: number;
  phase: number;
  animTimer: number;
  animReaction: 'love' | 'happy' | 'dislike' | null;
}

export interface NpcVisual {
  def: NpcDef;
  group: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  indicatorRing: THREE.Mesh;
  waveTimer: number;
}

export interface SlalomBuoyVisual {
  def: SlalomBuoyDef;
  group: THREE.Group;
  ring: THREE.Mesh;
  passed: boolean;
}

function createChibiFaceTexture(skinHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle soft forehead glow
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1, 'rgba(0,0,0,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Soft rosy blush gradient
    for (const bx of [82, 174]) {
      const bg = ctx.createRadialGradient(bx, 152, 2, bx, 152, 24);
      bg.addColorStop(0, 'rgba(244, 128, 148, 0.36)');
      bg.addColorStop(1, 'rgba(244, 128, 148, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, 152, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle arched eyebrows
    ctx.strokeStyle = '#332421';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(74, 98);
    ctx.quadraticCurveTo(92, 91, 108, 97);
    ctx.moveTo(148, 97);
    ctx.quadraticCurveTo(164, 91, 182, 98);
    ctx.stroke();

    // Large sparkly chibi eyes
    for (const ex of [92, 164]) {
      ctx.fillStyle = '#221719';
      ctx.beginPath();
      ctx.ellipse(ex, 124, 14, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, 118, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 4, 129, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute warm smile
    ctx.strokeStyle = '#b45c5a';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(116, 162);
    ctx.quadraticCurveTo(128, 173, 140, 162);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChibiPersonRig(
  mats: WorldMaterials,
  initialCustom: AvatarCustomization = DEFAULT_AVATAR_CUSTOMIZATION,
  leanX = 0,
): ChibiPersonRig {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';

  const skinMat = new THREE.MeshStandardMaterial({ color: initialCustom.skinTone, roughness: 0.66 });
  const coatMat = new THREE.MeshStandardMaterial({ color: initialCustom.outfitColor, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f6ebd9', roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: initialCustom.hairColor, roughness: 0.56, metalness: 0.08 });
  const accMat = new THREE.MeshStandardMaterial({ color: '#f59bb6', roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#2b252c', roughness: 0.85 });
  const blushMat = new THREE.MeshBasicMaterial({ color: '#ff82a4', transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  const faceTex = createChibiFaceTexture(initialCustom.skinTone);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.68 });

  // Cute round chibi torso (~0.52m tall so ~1:2.1 chibi ratio with expressive head)
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.205, 0.03),
    new THREE.Vector2(0.22, 0.16),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.155, 0.46),
    new THREE.Vector2(0.075, 0.51),
    new THREE.Vector2(0.0, 0.51),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), coatMat);
  torso.scale.set(1.04, 1.0, 0.84);
  torso.rotation.z = leanX;
  torso.castShadow = true;
  group.add(torso);

  // Cute sailor collar / kimono sash detail
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 8, 16), trimMat);
  collar.rotation.x = Math.PI / 2 + 0.18;
  collar.position.set(-leanX * 0.14, 0.46, 0.01);
  group.add(collar);

  const explorerBelt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 6, 16), mats.cedarDark);
  explorerBelt.rotation.x = Math.PI / 2;
  explorerBelt.position.set(0, 0.21, 0);
  group.add(explorerBelt);

  const sundressHem = new THREE.Mesh(new THREE.ConeGeometry(0.245, 0.2, 16, 1, true), coatMat);
  sundressHem.position.set(0, 0.11, 0);
  group.add(sundressHem);

  // Chibi legs with articulated hip + knee joints
  const legsPivot = new THREE.Group();
  legsPivot.position.set(0, 0.07, -0.02);
  group.add(legsPivot);

  const kneePivots: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const thighGeo = new THREE.CapsuleGeometry(0.062, 0.15, 6, 10);
    thighGeo.rotateX(Math.PI / 2);
    const thigh = new THREE.Mesh(thighGeo, coatMat);
    thigh.position.set(side * 0.095, 0, -0.11);
    legsPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(side * 0.095, -0.01, -0.22);
    kneePivot.rotation.x = -Math.PI / 2 + 0.14;

    const shinGeo = new THREE.CapsuleGeometry(0.048, 0.16, 6, 10);
    shinGeo.rotateX(Math.PI / 2);
    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.set(0, 0, -0.11);
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.wroughtIron);
    shoe.scale.set(0.95, 0.72, 1.3);
    shoe.position.set(0, -0.02, -0.22);
    kneePivot.add(shoe);

    legsPivot.add(kneePivot);
    kneePivots.push(kneePivot);
  }

  // Expressive oversized chibi headGroup
  const headGroup = new THREE.Group();
  headGroup.rotation.order = 'YXZ';
  headGroup.position.set(-leanX * 0.25, 0.52, 0.01);
  headGroup.rotation.z = leanX * 1.2;
  group.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.08, 10), skinMat);
  neck.position.set(0, 0.02, 0);
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), skinMat);
  head.scale.set(1.02, 0.96, 0.98);
  head.position.set(0, 0.19, 0);
  head.castShadow = true;
  headGroup.add(head);

  const faceShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.167, 22, 16, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.25, Math.PI * 0.5),
    faceMat,
  );
  faceShell.rotation.y = Math.PI;
  faceShell.scale.set(1.025, 0.96, 0.985);
  faceShell.position.set(0, 0.19, -0.002);
  headGroup.add(faceShell);

  // Blink eyelids & blush micro-expression meshes
  const eyelidGeo = new THREE.SphereGeometry(0.026, 8, 8);
  eyelidGeo.scale(1.2, 0.25, 0.4);
  const eyelidLeft = new THREE.Mesh(eyelidGeo, skinMat);
  eyelidLeft.position.set(-0.054, 0.205, -0.155);
  eyelidLeft.visible = false;
  headGroup.add(eyelidLeft);
  const eyelidRight = new THREE.Mesh(eyelidGeo, skinMat);
  eyelidRight.position.set(0.054, 0.205, -0.155);
  eyelidRight.visible = false;
  headGroup.add(eyelidRight);

  const blushGeo = new THREE.CircleGeometry(0.028, 10);
  const blushLeft = new THREE.Mesh(blushGeo, blushMat);
  blushLeft.position.set(-0.088, 0.162, -0.142);
  blushLeft.rotation.y = Math.PI - 0.36;
  headGroup.add(blushLeft);
  const blushRight = new THREE.Mesh(blushGeo, blushMat);
  blushRight.position.set(0.088, 0.162, -0.142);
  blushRight.rotation.y = Math.PI + 0.36;
  headGroup.add(blushRight);

  const mouthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#c45b68' }),
  );
  mouthMesh.position.set(0, 0.132, -0.158);
  mouthMesh.visible = false;
  headGroup.add(mouthMesh);

  for (const es of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.72);
    ear.position.set(es * 0.158, 0.18, 0);
    headGroup.add(ear);
  }

  // Hair cap + bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.176, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.set(0, 0.215, 0.016);
  hairCap.rotation.x = -0.2;
  headGroup.add(hairCap);

  const bangs = [
    [-0.072, 0.275, -0.135, 0.036, 0.095, 0.28],
    [-0.014, 0.285, -0.148, 0.034, 0.088, 0.04],
    [0.055, 0.278, -0.138, 0.036, 0.092, -0.24],
  ];
  for (const [bx, by, bz, br, bl, rz] of bangs) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(br * 0.72, bl * 0.6, 5, 8), hairMat);
    strand.position.set(bx, by, bz);
    strand.rotation.set(0.32, 0, rz);
    headGroup.add(strand);
  }

  // Selectable hair style groups
  const hairLongGroup = new THREE.Group();
  const longBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.24, 6, 12), hairMat);
  longBack.scale.set(1.18, 1.0, 0.52);
  longBack.position.set(0, 0.05, 0.115);
  hairLongGroup.add(longBack);
  headGroup.add(hairLongGroup);

  const hairBobGroup = new THREE.Group();
  const bobBack = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), hairMat);
  bobBack.scale.set(1.06, 0.92, 0.82);
  bobBack.position.set(0, 0.14, 0.068);
  hairBobGroup.add(bobBack);
  headGroup.add(hairBobGroup);

  const hairBunGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
    bun.position.set(s * 0.125, 0.34, 0.035);
    hairBunGroup.add(bun);
  }
  headGroup.add(hairBunGroup);

  const hairTwinGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.26, 10), hairMat);
    tail.position.set(s * 0.165, 0.1, 0.055);
    tail.rotation.z = s * 0.26;
    hairTwinGroup.add(tail);
  }
  headGroup.add(hairTwinGroup);

  const hairCurlGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI + Math.PI * 0.1;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), hairMat);
    puff.position.set(Math.cos(a) * 0.14, 0.16, Math.sin(a) * 0.11 + 0.04);
    hairCurlGroup.add(puff);
  }
  headGroup.add(hairCurlGroup);

  // Accessories
  const accFlowerCrown = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), i % 2 === 0 ? mats.lotusPetal : accMat);
    fl.position.set(Math.cos(a) * 0.16, 0.31, Math.sin(a) * 0.145);
    accFlowerCrown.add(fl);
  }
  headGroup.add(accFlowerCrown);

  const accBeret = new THREE.Group();
  const beretMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.065, 16), accMat);
  beretMesh.position.set(0.03, 0.355, 0.01);
  beretMesh.rotation.z = -0.18;
  accBeret.add(beretMesh);
  headGroup.add(accBeret);

  const accRibbon = new THREE.Group();
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 6), accMat);
    wing.rotation.z = s * Math.PI * 0.42;
    wing.position.set(s * 0.055, 0.33, 0.11);
    accRibbon.add(wing);
  }
  headGroup.add(accRibbon);

  const accScarf = new THREE.Group();
  const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 8, 16), accMat);
  neckScarf.rotation.x = Math.PI / 2;
  neckScarf.position.set(0, 0.47, 0.01);
  accScarf.add(neckScarf);
  group.add(accScarf);

  const accStarPin = new THREE.Group();
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.brass);
  star.position.set(0.105, 0.285, -0.095);
  accStarPin.add(star);
  headGroup.add(accStarPin);

  // Cute Chibi Arms
  const armPivots: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.rotation.order = 'YXZ';
    pivot.position.set(side * 0.19 - leanX * 0.15, 0.43, 0.01);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), coatMat);
    pivot.add(shoulder);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.045, -0.1, -0.06),
      new THREE.Vector3(side * 0.04, -0.19, -0.16),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.042, 8, false), coatMat);
    pivot.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    hand.position.set(side * 0.04, -0.19, -0.16);
    pivot.add(hand);

    group.add(pivot);
    armPivots.push(pivot);
  }

  const applyCustomization = (c: AvatarCustomization) => {
    coatMat.color.set(c.outfitColor);
    hairMat.color.set(c.hairColor);
    skinMat.color.set(c.skinTone);

    hairLongGroup.visible = c.hairStyle === 'long';
    hairBobGroup.visible = c.hairStyle === 'bob';
    hairBunGroup.visible = c.hairStyle === 'bun';
    hairTwinGroup.visible = c.hairStyle === 'twin_tails';
    hairCurlGroup.visible = c.hairStyle === 'short_curl';

    sundressHem.visible = c.outfitStyle === 'sundress' || c.outfitStyle === 'kimono';
    explorerBelt.visible = c.outfitStyle === 'explorer' || c.outfitStyle === 'kimono';
    collar.visible = c.outfitStyle === 'sailor' || c.outfitStyle === 'cardigan';

    accFlowerCrown.visible = c.accessory === 'flower_crown';
    accBeret.visible = c.accessory === 'beret';
    accRibbon.visible = c.accessory === 'ribbon';
    accScarf.visible = c.accessory === 'scarf';
    accStarPin.visible = c.accessory === 'star_pin';
  };

  applyCustomization(initialCustom);

  return {
    group,
    headGroup,
    legsPivot,
    leftKneePivot: kneePivots[0],
    rightKneePivot: kneePivots[1],
    leftArmPivot: armPivots[0],
    rightArmPivot: armPivots[1],
    eyelidLeft,
    eyelidRight,
    blushLeft,
    blushRight,
    mouthMesh,
    applyCustomization,
    dispose: () => {
      faceTex.dispose();
      skinMat.dispose();
      coatMat.dispose();
      trimMat.dispose();
      hairMat.dispose();
      accMat.dispose();
      pantsMat.dispose();
      blushMat.dispose();
      faceMat.dispose();
    },
  };
}

function createHeartSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ff7da4';
    ctx.beginPath();
    ctx.moveTo(32, 52);
    ctx.bezierCurveTo(8, 36, 6, 16, 20, 12);
    ctx.bezierCurveTo(28, 10, 32, 18, 32, 20);
    ctx.bezierCurveTo(32, 18, 36, 10, 44, 12);
    ctx.bezierCurveTo(58, 16, 56, 36, 32, 52);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildLoveCreatures(
  scene: THREE.Scene,
  interactiveObjects: THREE.Object3D[],
): { creatures: LoveCreatureVisual[]; dispose: () => void } {
  const heartTex = createHeartSpriteTexture();
  const creatures: LoveCreatureVisual[] = [];

  const dockPadGeo = new THREE.CylinderGeometry(0.92, 0.98, 0.14, 10);
  const dockPilingGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.0, 6);
  const dockWoodMat = new THREE.MeshStandardMaterial({ color: '#7a5840', roughness: 0.85 });
  const dockDarkMat = new THREE.MeshStandardMaterial({ color: '#4d3627', roughness: 0.9 });

  LOVE_CREATURES.forEach((def, idx) => {
    const group = new THREE.Group();
    let baseY = def.y;
    if (def.habitat === 'land') {
      const gy = islandWalkHeightAt(def.x, def.z);
      if (gy >= 0.05) {
        baseY = gy;
      } else {
        // Creature positioned over open water: seat flush on a grounded wooden pier pad with pilings!
        baseY = 0.14;
        const pad = new THREE.Mesh(dockPadGeo, dockWoodMat);
        pad.position.set(def.x, 0.07, def.z);
        scene.add(pad);
        const bedY = lakebedHeightAt(def.x, def.z);
        const pH = Math.max(0.8, 0.07 - bedY);
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + 0.4;
          const pile = new THREE.Mesh(dockPilingGeo, dockDarkMat);
          pile.scale.y = pH;
          pile.position.set(def.x + Math.cos(ang) * 0.72, 0.07 - pH * 0.5, def.z + Math.sin(ang) * 0.72);
          scene.add(pile);
        }
      }
    }
    group.position.set(def.x, baseY, def.z);
    group.scale.setScalar(def.scale);
    group.userData.interact = 'creature';
    group.userData.creatureId = def.id;

    const bodyPivot = new THREE.Group();
    const headPivot = new THREE.Group();
    group.add(bodyPivot);

    const mainMat = new THREE.MeshStandardMaterial({
      color: def.primaryColor,
      roughness: 0.58,
      emissive: def.habitat === 'sky' && def.id.includes('firefly') ? def.primaryColor : '#000000',
      emissiveIntensity: def.id.includes('firefly') || def.id.includes('jelly') ? 0.65 : 0.08,
      transparent: def.id.includes('jelly'),
      opacity: def.id.includes('jelly') ? 0.8 : 1.0,
    });
    const accMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.5 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1416' });

    let wingLeft: THREE.Object3D | undefined;
    let wingRight: THREE.Object3D | undefined;
    let tailPivot: THREE.Object3D | undefined;

    if (def.habitat === 'land') {
      // Adorable stylized quadruped / sitting woodland pal
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 10), mainMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 0.28;
      bodyPivot.add(torso);

      headPivot.position.set(0, 0.44, -0.26);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mainMat);
      headPivot.add(head);

      // Cute twin ears
      for (const s of [-1, 1]) {
        const earH = def.id.includes('bunny') ? 0.28 : 0.14;
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, earH, 7), s === 1 ? accMat : mainMat);
        ear.position.set(s * 0.11, 0.22, -0.02);
        ear.rotation.z = s * -0.18;
        headPivot.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeMat);
        eye.position.set(s * 0.08, 0.04, -0.175);
        headPivot.add(eye);
      }

      // Antlers for deer
      if (def.id.includes('deer')) {
        for (const s of [-1, 1]) {
          const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.26, 6), accMat);
          antler.position.set(s * 0.11, 0.28, 0);
          antler.rotation.z = s * -0.3;
          headPivot.add(antler);
        }
      }

      // Accent tail
      const tailG = new THREE.Group();
      tailG.position.set(0, 0.3, 0.24);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), accMat);
      tail.scale.set(0.85, 0.85, 1.45);
      tail.position.z = 0.08;
      tailG.add(tail);
      bodyPivot.add(tailG);
      tailPivot = tailG;

      // 4 short legs
      for (const sx of [-0.12, 0.12]) {
        for (const sz of [-0.15, 0.15]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.22, 6), accMat);
          leg.position.set(sx, 0.11, sz);
          bodyPivot.add(leg);
        }
      }
      bodyPivot.add(headPivot);
    } else if (def.habitat === 'water') {
      if (def.id.includes('jelly')) {
        const bell = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          mainMat,
        );
        bodyPivot.add(bell);
        for (let t = 0; t < 5; t++) {
          const a = (t / 5) * Math.PI * 2;
          const tentacle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.008, 0.45, 6), accMat);
          tentacle.position.set(Math.cos(a) * 0.14, -0.22, Math.sin(a) * 0.14);
          bodyPivot.add(tentacle);
        }
      } else if (def.id.includes('starfish')) {
        for (let a = 0; a < 5; a++) {
          const arm = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 6), mainMat);
          const ang = (a / 5) * Math.PI * 2;
          arm.rotation.z = -Math.PI / 2;
          arm.rotation.y = ang;
          arm.position.set(Math.cos(ang) * 0.16, 0.04, Math.sin(ang) * 0.16);
          bodyPivot.add(arm);
        }
      } else {
        // Aquatic swimmers (swan, koi, dolphin, seal, turtle, narwhal, seahorse, duck)
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.38, 6, 10), mainMat);
        body.rotation.x = Math.PI / 2;
        bodyPivot.add(body);

        headPivot.position.set(0, 0.12, -0.26);
        const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mainMat);
        headPivot.add(hMesh);
        for (const s of [-1, 1]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
          eye.position.set(s * 0.085, 0.03, -0.1);
          headPivot.add(eye);
        }
        if (def.id.includes('narwhal')) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.48, 8), accMat);
          horn.rotation.x = -Math.PI / 2;
          horn.position.set(0, 0.04, -0.34);
          headPivot.add(horn);
        }
        const tailG = new THREE.Group();
        tailG.position.set(0, 0, 0.28);
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 5), accMat);
        fin.rotation.x = Math.PI / 2;
        fin.scale.set(0.35, 1, 1);
        tailG.add(fin);
        bodyPivot.add(tailG);
        tailPivot = tailG;
        bodyPivot.add(headPivot);
      }
    } else {
      // Sky winged creatures & butterflies
      const isInsect = def.id.includes('butterfly') || def.id.includes('moth') || def.id.includes('firefly') || def.id.includes('dragonfly');
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(isInsect ? 0.065 : 0.13, isInsect ? 0.24 : 0.28, 6, 8),
        mainMat,
      );
      body.rotation.x = Math.PI / 2;
      bodyPivot.add(body);

      headPivot.position.set(0, 0.08, -0.18);
      const head = new THREE.Mesh(new THREE.SphereGeometry(isInsect ? 0.06 : 0.11, 8, 8), accMat);
      headPivot.add(head);
      bodyPivot.add(headPivot);

      const lw = new THREE.Group();
      const rw = new THREE.Group();
      const wingGeo = new THREE.BoxGeometry(isInsect ? 0.28 : 0.42, 0.02, isInsect ? 0.24 : 0.18);
      const lMesh = new THREE.Mesh(wingGeo, isInsect ? mainMat : accMat);
      lMesh.position.x = isInsect ? -0.16 : -0.24;
      lw.add(lMesh);
      const rMesh = new THREE.Mesh(wingGeo, isInsect ? mainMat : accMat);
      rMesh.position.x = isInsect ? 0.16 : 0.24;
      rw.add(rMesh);
      bodyPivot.add(lw, rw);
      wingLeft = lw;
      wingRight = rw;
    }

    const heartMat = new THREE.SpriteMaterial({
      map: heartTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const heartSprite = new THREE.Sprite(heartMat);
    heartSprite.position.set(0, 0.95, 0);
    heartSprite.scale.set(0.48, 0.48, 1);
    group.add(heartSprite);

    scene.add(group);
    interactiveObjects.push(group);
    creatures.push({
      def,
      group,
      bodyPivot,
      headPivot,
      wingLeft,
      wingRight,
      tailPivot,
      heartSprite,
      baseY,
      phase: idx * 0.77,
      animTimer: 0,
      animReaction: null,
    });
  });

  return {
    creatures,
    dispose: () => {
      heartTex.dispose();
      dockPadGeo.dispose();
      dockPilingGeo.dispose();
      dockWoodMat.dispose();
      dockDarkMat.dispose();
    },
  };
}

export function buildLakeNpcs(
  mats: WorldMaterials,
  scene: THREE.Scene,
  interactiveObjects: THREE.Object3D[],
): NpcVisual[] {
  const npcs: NpcVisual[] = [];

  for (const def of LAKE_NPCS) {
    const gy = islandWalkHeightAt(def.x, def.z);
    const npcBaseY = gy >= 0.05 ? gy + 0.04 : 0.22;
    const group = new THREE.Group();
    group.position.set(def.x, npcBaseY, def.z);
    group.userData.interact = 'npc';
    group.userData.npcId = def.id;

    // Scenic timber pedestal grounded flush on terrain (with pilings down to seabed if waterside)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.34, 10), mats.cedarWood);
    plinth.position.y = -0.17;
    plinth.receiveShadow = true;
    group.add(plinth);
    if (gy < 0.05) {
      const bedY = lakebedHeightAt(def.x, def.z);
      const pileH = Math.max(0.8, npcBaseY - 0.17 - bedY);
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.35;
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, pileH, 6), mats.cedarDark);
        pile.position.set(Math.cos(ang) * 0.96, -0.17 - pileH * 0.5, Math.sin(ang) * 0.96);
        group.add(pile);
      }
    }

    const rig = createChibiPersonRig(mats, {
      ...DEFAULT_AVATAR_CUSTOMIZATION,
      outfitColor: def.colorPrimary,
      hairColor: def.id === 'npc-ong-binh' ? '#dcd6d0' : '#261e24',
      accessory: def.id === 'npc-minh-nguyet' ? 'flower_crown' : def.id === 'npc-co-lien' ? 'ribbon' : 'beret',
      hairStyle: def.id === 'npc-co-lien' || def.id === 'npc-minh-nguyet' ? 'long' : 'short_curl',
    });
    // Standing pose for NPCs
    rig.legsPivot.rotation.x = -Math.PI / 2 + 0.05;
    rig.leftKneePivot.rotation.x = 0.04;
    rig.rightKneePivot.rotation.x = 0.04;
    rig.group.position.y = 0.38;
    rig.group.scale.setScalar(1.06);
    group.add(rig.group);

    // Warm indicator halo floating above NPC
    const indicatorRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.032, 8, 18),
      new THREE.MeshStandardMaterial({
        color: def.colorAccent,
        emissive: def.colorAccent,
        emissiveIntensity: 0.9,
      }),
    );
    indicatorRing.rotation.x = Math.PI / 2;
    indicatorRing.position.y = 1.65;
    group.add(indicatorRing);

    scene.add(group);
    interactiveObjects.push(group);

    npcs.push({
      def,
      group,
      headGroup: rig.headGroup,
      leftArm: rig.leftArmPivot,
      rightArm: rig.rightArmPivot,
      indicatorRing,
      waveTimer: 0,
    });
  }

  return npcs;
}

export function buildSlalomBuoys(mats: WorldMaterials, scene: THREE.Scene): SlalomBuoyVisual[] {
  const buoys: SlalomBuoyVisual[] = [];

  for (const def of SLALOM_BUOYS) {
    const group = new THREE.Group();
    group.position.set(def.x, 0.08, def.z);
    group.visible = false;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.5, 10), mats.cedarDark);
    group.add(base);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.1, 8, 22),
      new THREE.MeshStandardMaterial({
        color: '#ffd178',
        emissive: '#ffaa44',
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0.85,
      }),
    );
    ring.position.y = 2.0;
    group.add(ring);

    scene.add(group);
    buoys.push({ def, group, ring, passed: false });
  }

  return buoys;
}
