import * as THREE from 'three';
import {
  createContactShadowTexture,
  createRockBumpTexture,
  createSoftGlowTexture,
  createStoneBumpTexture,
  createWakeRingTexture,
  createWoodBumpTexture,
} from './proceduralTextures';

const SKY_GOLDEN_URL = '/src/assets/images/sky_golden_fjord_1798816232278.jpg';
const CEDAR_WOOD_URL = '/src/assets/images/tex_cedar_wood_1798815520081.jpg';
const DARK_CLIFF_URL = '/src/assets/images/tex_dark_cliff_1798816232811.jpg';
const GRANITE_BRIDGE_URL = '/src/assets/images/tex_granite_bridge_1798816233970.jpg';
const CEDAR_BARK_URL = '/src/assets/images/tex_cedar_bark_1798817158035.jpg';
const PINE_CUTOUT_URL = '/src/assets/images/tex_pine_cutout_1798817156944.jpg';
const SAKURA_CUTOUT_URL = '/src/assets/images/tex_sakura_cutout_1798817155631.jpg';
const WILLOW_CUTOUT_URL = '/src/assets/images/tex_willow_cutout_1798817157604.jpg';
const MAPLE_CUTOUT_URL = '/src/assets/images/tex_maple_cutout_1798817157844.jpg';

export interface WorldMaterials {
  skyPhotoTex: THREE.Texture;
  cedarWood: THREE.MeshPhysicalMaterial;
  cedarDark: THREE.MeshStandardMaterial;
  treeBark: THREE.MeshStandardMaterial;
  cliffRock: THREE.MeshStandardMaterial;
  stoneBridge: THREE.MeshStandardMaterial;
  vermilionLacquer: THREE.MeshPhysicalMaterial;
  lighthousePlaster: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  lanternPaper: THREE.MeshStandardMaterial;
  lanternFlame: THREE.MeshBasicMaterial;
  lanternGlass: THREE.MeshPhysicalMaterial;
  roofTile: THREE.MeshStandardMaterial;
  coatCamel: THREE.MeshStandardMaterial;
  coatBurgundy: THREE.MeshStandardMaterial;
  coatSlate: THREE.MeshStandardMaterial;
  fabricCream: THREE.MeshStandardMaterial;
  skinWarm: THREE.MeshStandardMaterial;
  hairDark: THREE.MeshStandardMaterial;
  pineBough: THREE.MeshStandardMaterial;
  sakuraBough: THREE.MeshStandardMaterial;
  willowBough: THREE.MeshStandardMaterial;
  mapleBough: THREE.MeshStandardMaterial;
  lotusPetal: THREE.MeshStandardMaterial;
  lotusPad: THREE.MeshStandardMaterial;
  reed: THREE.MeshStandardMaterial;
  ropeMat: THREE.MeshStandardMaterial;
  softGlowTex: THREE.CanvasTexture;
  wakeRingTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  dispose: () => void;
}

function configureMap(
  tex: THREE.Texture,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor: boolean,
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

interface CutoutOptions {
  /** Luminance (0..255) above which nearly-neutral pixels start fading out */
  whiteStart: number;
  /** Luminance (0..255) above which pixels are fully transparent */
  whiteEnd: number;
  /** Max chroma (maxRGB - minRGB) considered neutral white background */
  maxNeutralChroma: number;
  /** Subtle edge darkening to eliminate white fringes against twilight/night skies */
  defringeStrength: number;
  /** Optional canvas resolution (512 is razor sharp and software-GL safe) */
  size?: number;
}

/**
 * Loads a real studio-isolated botanical macro photograph on pure white (#FFFFFF)
 * and strips the backdrop into a razor-sharp alpha-tested CanvasTexture with edge defringing!
 */
function createCutoutBranchTexture(
  url: string,
  opts: CutoutOptions,
  maxAniso: number,
): THREE.CanvasTexture {
  const size = opts.size ?? 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    const frame = ctx.getImageData(0, 0, size, size);
    const d = frame.data;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const lum = r * 0.299 + g * 0.587 + b * 0.114;

      // Keep colorful petals/leaves intact; fade out neutral bright studio backdrop smoothly
      if (chroma < opts.maxNeutralChroma && lum > opts.whiteStart) {
        const chromaBias = Math.max(0, 1 - chroma / opts.maxNeutralChroma);
        const lumFade = (lum - opts.whiteStart) / Math.max(1, opts.whiteEnd - opts.whiteStart);
        const bgStrength = Math.min(1, lumFade * (0.65 + 0.35 * chromaBias));
        const alpha = Math.max(0, Math.min(255, Math.round((1 - bgStrength) * 255)));
        d[i + 3] = alpha;

        // Edge color decontamination to prevent glowing white fringes at twilight/night
        if (alpha > 0 && alpha < 240) {
          const factor = 1 - bgStrength * opts.defringeStrength;
          d[i] = Math.round(r * factor);
          d[i + 1] = Math.round(g * factor);
          d[i + 2] = Math.round(b * factor);
        }
      } else {
        d[i + 3] = 255;
      }
    }

    ctx.putImageData(frame, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

export function createWorldMaterials(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean): WorldMaterials {
  const maxAniso = isSoftwareGl ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const loader = new THREE.TextureLoader();

  const texturesToDispose: THREE.Texture[] = [];
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  const skyPhotoTex = trackTex(loader.load(SKY_GOLDEN_URL));
  skyPhotoTex.colorSpace = THREE.SRGBColorSpace;
  skyPhotoTex.wrapS = THREE.MirroredRepeatWrapping;
  skyPhotoTex.wrapT = THREE.ClampToEdgeWrapping;
  skyPhotoTex.minFilter = THREE.LinearFilter;
  skyPhotoTex.magFilter = THREE.LinearFilter;

  const woodBump = trackTex(createWoodBumpTexture(maxAniso));
  woodBump.repeat.set(2, 1.5);
  const rockBump = trackTex(createRockBumpTexture(maxAniso));
  rockBump.repeat.set(4, 3);
  const stoneBump = trackTex(createStoneBumpTexture(maxAniso));
  stoneBump.repeat.set(3, 2);

  const cedarMap = trackTex(loader.load(CEDAR_WOOD_URL));
  configureMap(cedarMap, 2, 1.5, maxAniso, true);

  const barkMap = trackTex(loader.load(CEDAR_BARK_URL));
  configureMap(barkMap, 1.6, 3.2, maxAniso, true);

  const cliffMap = trackTex(loader.load(DARK_CLIFF_URL));
  configureMap(cliffMap, 4.2, 3.0, maxAniso, true);

  const graniteMap = trackTex(loader.load(GRANITE_BRIDGE_URL));
  configureMap(graniteMap, 3, 2, maxAniso, true);

  // Real photorealistic macro botanical cutouts!
  const cutoutSize = isSoftwareGl ? 256 : 512;
  const pineAlphaTex = trackTex(
    createCutoutBranchTexture(
      PINE_CUTOUT_URL,
      { whiteStart: 205, whiteEnd: 242, maxNeutralChroma: 48, defringeStrength: 0.42, size: cutoutSize },
      maxAniso,
    ),
  );
  const sakuraAlphaTex = trackTex(
    createCutoutBranchTexture(
      SAKURA_CUTOUT_URL,
      { whiteStart: 232, whiteEnd: 249, maxNeutralChroma: 20, defringeStrength: 0.14, size: cutoutSize },
      maxAniso,
    ),
  );
  const willowAlphaTex = trackTex(
    createCutoutBranchTexture(
      WILLOW_CUTOUT_URL,
      { whiteStart: 206, whiteEnd: 242, maxNeutralChroma: 46, defringeStrength: 0.36, size: cutoutSize },
      maxAniso,
    ),
  );
  const mapleAlphaTex = trackTex(
    createCutoutBranchTexture(
      MAPLE_CUTOUT_URL,
      { whiteStart: 212, whiteEnd: 244, maxNeutralChroma: 40, defringeStrength: 0.32, size: cutoutSize },
      maxAniso,
    ),
  );

  // Rich varnished cedar wood for classic rowboat
  const cedarWood = new THREE.MeshPhysicalMaterial({
    color: 0xc29268,
    map: cedarMap,
    bumpMap: woodBump,
    bumpScale: 0.055,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.58,
    clearcoatRoughness: 0.22,
  });

  const cedarDark = new THREE.MeshStandardMaterial({
    color: 0x352116,
    bumpMap: woodBump,
    bumpScale: 0.06,
    roughness: 0.58,
    metalness: 0.05,
  });

  // Real mossy deeply furrowed cedar/pine bark for sculpted curved tree trunks & forked limbs!
  const treeBark = new THREE.MeshStandardMaterial({
    color: 0xb0a599,
    map: barkMap,
    bumpMap: rockBump,
    bumpScale: 0.22,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Dramatic wet fjord slate-granite cliff rock with moss ledges
  const cliffRock = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cliffMap,
    bumpMap: rockBump,
    bumpScale: 0.48,
    roughness: 0.88,
    metalness: 0.06,
    vertexColors: true,
  });

  // Weathered antique ashlar granite masonry for historic Stone Arch Bridge
  const stoneBridge = new THREE.MeshStandardMaterial({
    color: 0xcac3b7,
    map: graniteMap,
    bumpMap: stoneBump,
    bumpScale: 0.24,
    roughness: 0.86,
    metalness: 0.05,
  });

  // Lacquered vermilion timber for monumental Torii water shrine gate
  const vermilionLacquer = new THREE.MeshPhysicalMaterial({
    color: 0x9e251e,
    bumpMap: woodBump,
    bumpScale: 0.03,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });

  // Weathered limewash stone for Eastern Sunset Lighthouse
  const lighthousePlaster = new THREE.MeshStandardMaterial({
    color: 0xd8cfc2,
    bumpMap: stoneBump,
    bumpScale: 0.08,
    roughness: 0.84,
    metalness: 0.02,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: 0xdca959,
    metalness: 0.95,
    roughness: 0.2,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });

  const wroughtIron = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    metalness: 0.85,
    roughness: 0.48,
  });

  const lanternPaper = new THREE.MeshStandardMaterial({
    color: 0xffebca,
    emissive: 0xff9a36,
    emissiveIntensity: 2.0,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const lanternFlame = new THREE.MeshBasicMaterial({
    color: 0xfff6d9,
  });

  const lanternGlass = new THREE.MeshPhysicalMaterial({
    color: 0xfff4df,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.42,
    depthWrite: false,
    clearcoat: 1.0,
  });

  const roofTile = new THREE.MeshStandardMaterial({
    color: 0x1b212c,
    bumpMap: stoneBump,
    bumpScale: 0.09,
    roughness: 0.52,
    metalness: 0.24,
  });

  const coatCamel = new THREE.MeshStandardMaterial({
    color: 0x8e7258,
    roughness: 0.94,
    metalness: 0.0,
  });

  const coatBurgundy = new THREE.MeshStandardMaterial({
    color: 0x6b2f35,
    roughness: 0.92,
    metalness: 0.0,
  });

  const coatSlate = new THREE.MeshStandardMaterial({
    color: 0x202a36,
    roughness: 0.9,
    metalness: 0.0,
  });

  const fabricCream = new THREE.MeshStandardMaterial({
    color: 0xcabca6,
    roughness: 0.92,
    metalness: 0.0,
  });

  const skinWarm = new THREE.MeshStandardMaterial({
    color: 0xc99679,
    roughness: 0.68,
    metalness: 0.0,
  });

  const hairDark = new THREE.MeshStandardMaterial({
    color: 0x151110,
    roughness: 0.55,
    metalness: 0.12,
  });

  // 4 ultra-realistic alpha-cutout botanical foliage materials!
  const pineBough = new THREE.MeshStandardMaterial({
    color: 0xe6eee4,
    map: pineAlphaTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
  });

  const sakuraBough = new THREE.MeshStandardMaterial({
    color: 0xfff3f4,
    map: sakuraAlphaTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  });

  const willowBough = new THREE.MeshStandardMaterial({
    color: 0xeaf0e0,
    map: willowAlphaTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });

  const mapleBough = new THREE.MeshStandardMaterial({
    color: 0xfff0e0,
    map: mapleAlphaTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.0,
  });

  const lotusPetal = new THREE.MeshStandardMaterial({
    color: 0xf4c7a8,
    emissive: 0xe69558,
    emissiveIntensity: 0.65,
    roughness: 0.55,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const lotusPad = new THREE.MeshStandardMaterial({
    color: 0x273f29,
    roughness: 0.62,
    metalness: 0.04,
  });

  const reed = new THREE.MeshStandardMaterial({
    color: 0x5c5b3b,
    roughness: 0.88,
    metalness: 0.0,
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x9b8262,
    roughness: 0.96,
    metalness: 0.0,
  });

  const softGlowTex = trackTex(createSoftGlowTexture());
  const wakeRingTex = trackTex(createWakeRingTexture());
  const contactShadowTex = trackTex(createContactShadowTexture());

  const allMaterials = [
    cedarWood,
    cedarDark,
    treeBark,
    cliffRock,
    stoneBridge,
    vermilionLacquer,
    lighthousePlaster,
    brass,
    wroughtIron,
    lanternPaper,
    lanternFlame,
    lanternGlass,
    roofTile,
    coatCamel,
    coatBurgundy,
    coatSlate,
    fabricCream,
    skinWarm,
    hairDark,
    pineBough,
    sakuraBough,
    willowBough,
    mapleBough,
    lotusPetal,
    lotusPad,
    reed,
    ropeMat,
  ];

  return {
    skyPhotoTex,
    cedarWood,
    cedarDark,
    treeBark,
    cliffRock,
    stoneBridge,
    vermilionLacquer,
    lighthousePlaster,
    brass,
    wroughtIron,
    lanternPaper,
    lanternFlame,
    lanternGlass,
    roofTile,
    coatCamel,
    coatBurgundy,
    coatSlate,
    fabricCream,
    skinWarm,
    hairDark,
    pineBough,
    sakuraBough,
    willowBough,
    mapleBough,
    lotusPetal,
    lotusPad,
    reed,
    ropeMat,
    softGlowTex,
    wakeRingTex,
    contactShadowTex,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
