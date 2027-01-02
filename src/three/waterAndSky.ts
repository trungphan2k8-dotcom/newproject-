import * as THREE from 'three';
import { ISLAND_COLLIDERS, lakebedHeightAt, type MoodPreset } from '../game/rules';

export { lakebedHeightAt };

export interface SkySystem {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  sunDirection: THREE.Vector3;
  applyMood: (mood: MoodPreset, alpha?: number) => void;
  update: (time: number) => void;
  dispose: () => void;
}

export interface LakebedSystem {
  mesh: THREE.Mesh;
  pebblesMesh: THREE.InstancedMesh;
  material: THREE.ShaderMaterial;
  pebbleMaterial: THREE.MeshStandardMaterial;
  applyMood: (mood: MoodPreset, alpha?: number) => void;
  update: (time: number, boatX: number, boatZ: number) => void;
  dispose: () => void;
}

export interface WaterSystem {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  applyMood: (mood: MoodPreset, alpha?: number) => void;
  setBioluminescence: (level: number) => void;
  setSeasonTint: (hex: string) => void;
  update: (
    time: number,
    boatX: number,
    boatZ: number,
    boatSpeed: number,
    bobberX?: number,
    bobberZ?: number,
    bobberPulse?: number,
  ) => void;
  dispose: () => void;
}

const SHARED_SKY_CLOUD_GLSL = `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbmClouds(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = m * p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  vec3 computeRomanticSkyAndClouds(
    vec3 dir,
    sampler2D skyTex,
    vec3 skyTint,
    float skyExposure,
    vec3 skyTop,
    vec3 skyMid,
    vec3 skyHorizon,
    vec3 sunColor,
    vec3 sunDir,
    float starVis,
    float time,
    float blurAmount
  ) {
    float az = atan(dir.x, -dir.z);
    float u = 0.5 + az / 2.45;
    float v = clamp(0.11 + dir.y * 1.48, 0.02, 0.98);

    // Sample photographic sky (with soft multi-tap blur when blurAmount > 0 for silky water reflections)
    vec3 photo = texture2D(skyTex, vec2(u, v)).rgb;
    if (blurAmount > 0.001) {
      vec2 off1 = vec2(0.018, 0.011) * blurAmount;
      vec2 off2 = vec2(-0.016, 0.014) * blurAmount;
      photo = photo * 0.34
        + texture2D(skyTex, vec2(clamp(u + off1.x, 0.01, 0.99), clamp(v + off1.y, 0.02, 0.98))).rgb * 0.165
        + texture2D(skyTex, vec2(clamp(u - off1.x, 0.01, 0.99), clamp(v - off1.y, 0.02, 0.98))).rgb * 0.165
        + texture2D(skyTex, vec2(clamp(u + off2.x, 0.01, 0.99), clamp(v + off2.y, 0.02, 0.98))).rgb * 0.165
        + texture2D(skyTex, vec2(clamp(u - off2.x, 0.01, 0.99), clamp(v - off2.y, 0.02, 0.98))).rgb * 0.165;
    }

    vec3 photoCol = photo * skyTint * skyExposure;

    // Romantic pastel sky dome gradient: hồng phớt (horizon) -> tím nhạt (mid) -> xanh ngọc (zenith)
    float hNorm = clamp(dir.y, 0.0, 1.0);
    vec3 gradCol = mix(skyHorizon, skyMid, smoothstep(0.0, 0.28, hNorm));
    gradCol = mix(gradCol, skyTop, smoothstep(0.24, 0.72, hNorm));

    // Warm vàng nắng solar glow radiating gently near the sun
    float sunDot = max(dot(normalize(dir), normalize(sunDir)), 0.0);
    gradCol += sunColor * (pow(sunDot, 5.0) * 0.36 + pow(sunDot, 28.0) * 0.28) * (1.0 - starVis * 0.85);

    // Blend photographic richness with dreamy pastel palette
    float paletteBlend = mix(0.56, 0.32, starVis);
    vec3 col = mix(photoCol, gradCol, paletteBlend);

    // Slowly drifting romantic pastel clouds (mây trôi chậm: hồng phớt, tím nhạt, vàng nắng)
    if (dir.y > 0.015) {
      vec2 cloudUv = (dir.xz / (dir.y + 0.24)) * 1.15 + vec2(time * 0.0055, time * 0.0022);
      float c1 = fbmClouds(cloudUv);
      float c2 = fbmClouds(cloudUv * 1.75 - vec2(time * 0.0032, -time * 0.0018) + 3.4);
      float cloudField = c1 * 0.65 + c2 * 0.35;

      float lo = mix(0.49, 0.42, blurAmount);
      float hi = mix(0.82, 0.90, blurAmount);
      float cloudMask = smoothstep(lo, hi, cloudField)
        * smoothstep(0.015, 0.16, dir.y)
        * smoothstep(0.92, 0.28, dir.y);

      float sunRim = smoothstep(0.35, 0.82, c2) * (0.45 + 0.55 * pow(sunDot, 2.0));
      vec3 cloudShadow = mix(vec3(0.76, 0.67, 0.88), vec3(0.22, 0.27, 0.46), starVis); // tím nhạt
      vec3 cloudPink = mix(vec3(0.98, 0.78, 0.84), vec3(0.42, 0.35, 0.56), starVis);   // hồng phớt
      vec3 cloudGold = mix(vec3(1.0, 0.88, 0.64), vec3(0.55, 0.58, 0.76), starVis);    // vàng nắng

      vec3 cloudCol = mix(cloudShadow, cloudPink, smoothstep(0.32, 0.68, cloudField));
      cloudCol = mix(cloudCol, cloudGold, sunRim * (1.0 - starVis * 0.7));

      float cloudStrength = mix(0.48, 0.56, blurAmount) * (1.0 - starVis * 0.55);
      col = mix(col, cloudCol, cloudMask * cloudStrength);
    }

    return col;
  }
`;

const SKY_VERTEX = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT = `
  uniform sampler2D uSkyTex;
  uniform vec3 uTint;
  uniform vec3 uHorizonMist;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uExposure;
  uniform float uStarVisibility;
  uniform float uTime;

  varying vec3 vWorldDir;

  ${SHARED_SKY_CLOUD_GLSL}

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 col = computeRomanticSkyAndClouds(
      dir,
      uSkyTex,
      uTint,
      uExposure,
      uSkyTop,
      uSkyMid,
      uSkyHorizon,
      uSunColor,
      uSunDir,
      uStarVisibility,
      uTime,
      0.0
    );

    // Soft twinkling circular stars + delicate Milky Way dust fading in at twilight & night
    if (uStarVisibility > 0.01 && dir.y > 0.08) {
      float band = exp(-pow((dir.x * 0.72 - dir.y * 0.5 + 0.08) * 3.1, 2.0));
      float dust = vnoise(dir.xz * 7.5 + dir.y * 4.0) * band * smoothstep(0.08, 0.35, dir.y);
      col += vec3(0.48, 0.58, 0.82) * dust * uStarVisibility * 0.22;

      vec2 starGrid = (dir.xz / (dir.y + 0.35)) * 135.0;
      vec2 starCell = floor(starGrid);
      vec2 starLocal = fract(starGrid) - 0.5;
      float rnd = hash21(starCell);
      if (rnd > 0.972) {
        vec2 offset = vec2(hash21(starCell + 1.3), hash21(starCell + 4.7)) - 0.5;
        float d = length(starLocal - offset * 0.5);
        float point = smoothstep(0.14, 0.018, d);
        float twinkle = 0.62 + 0.38 * sin(uTime * 2.4 + rnd * 92.0);
        float alpha = smoothstep(0.08, 0.28, dir.y) * point * twinkle * uStarVisibility;
        vec3 starCol = rnd > 0.992 ? vec3(1.0, 0.9, 0.74) : vec3(0.92, 0.95, 1.0);
        col += starCol * alpha * 1.15;
      }
    }

    // Gentle luminous mist veil at horizon to marry distant alpine ridges smoothly into the sky
    col = mix(uHorizonMist, col, smoothstep(-0.02, 0.11, dir.y));

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSkySystem(initialMood: MoodPreset, skyPhotoTex: THREE.Texture): SkySystem {
  const sunDirection = new THREE.Vector3(0.61, 0.13, -0.78).normalize();

  const geo = new THREE.SphereGeometry(780, 48, 28);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyTex: { value: skyPhotoTex },
      uTint: { value: new THREE.Color('#fff4f0') },
      uHorizonMist: { value: new THREE.Color(initialMood.fogColor) },
      uSkyTop: { value: new THREE.Color(initialMood.skyTop) },
      uSkyMid: { value: new THREE.Color(initialMood.skyMid) },
      uSkyHorizon: { value: new THREE.Color(initialMood.skyHorizon) },
      uSunColor: { value: new THREE.Color(initialMood.sunColor) },
      uSunDir: { value: sunDirection },
      uExposure: { value: 1.08 },
      uStarVisibility: { value: initialMood.starVisibility },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -10;

  const targetTint = new THREE.Color();
  const targetMist = new THREE.Color();
  const targetTop = new THREE.Color();
  const targetMid = new THREE.Color();
  const targetHoriz = new THREE.Color();
  const targetSun = new THREE.Color();

  return {
    mesh,
    material,
    sunDirection,
    applyMood: (mood: MoodPreset, alpha = 1) => {
      if (mood.id === 'sunset') {
        targetTint.set('#fff4f0');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 1.12, alpha);
      } else if (mood.id === 'twilight') {
        targetTint.set('#847dbb');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 0.58, alpha);
      } else {
        targetTint.set('#284078');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 0.32, alpha);
      }
      targetMist.set(mood.fogColor);
      targetTop.set(mood.skyTop);
      targetMid.set(mood.skyMid);
      targetHoriz.set(mood.skyHorizon);
      targetSun.set(mood.sunColor);

      material.uniforms.uTint.value.lerp(targetTint, alpha);
      material.uniforms.uHorizonMist.value.lerp(targetMist, alpha);
      material.uniforms.uSkyTop.value.lerp(targetTop, alpha);
      material.uniforms.uSkyMid.value.lerp(targetMid, alpha);
      material.uniforms.uSkyHorizon.value.lerp(targetHoriz, alpha);
      material.uniforms.uSunColor.value.lerp(targetSun, alpha);
      material.uniforms.uStarVisibility.value = THREE.MathUtils.lerp(
        material.uniforms.uStarVisibility.value,
        mood.starVisibility,
        alpha,
      );
    },
    update: (time: number) => {
      material.uniforms.uTime.value = time;
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

const LAKEBED_VERTEX = `
  varying vec3 vWorldPos;
  varying float vDepth;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vDepth = max(0.0, -wp.y);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const LAKEBED_FRAGMENT = `
  uniform float uTime;
  uniform vec3 uSunColor;
  uniform vec3 uShallowTint;
  uniform vec3 uDeepTint;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uBoatPos;
  uniform float uCausticStrength;

  varying vec3 vWorldPos;
  varying float vDepth;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 41.3);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  // Smooth river pebbles scattered inside fine sand
  void samplePebbles(vec2 p, out float pebbleMask, out vec3 pebbleColor) {
    vec2 grid = floor(p);
    vec2 local = fract(p);
    pebbleMask = 0.0;
    pebbleColor = vec3(0.6);

    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 cell = grid + vec2(float(x), float(y));
        vec2 rnd = hash22(cell);
        if (rnd.x > 0.42) {
          vec2 center = vec2(float(x), float(y)) + 0.25 + rnd * 0.5;
          vec2 diff = local - center;
          float ang = rnd.y * 6.2831;
          diff = rot2(ang) * diff;
          diff.x *= 1.0 + rnd.x * 0.55;
          float dist = length(diff);
          float rad = 0.14 + rnd.y * 0.18;
          float m = smoothstep(rad, rad * 0.55, dist);
          if (m > pebbleMask) {
            pebbleMask = m;
            float shade = 0.65 + 0.35 * smoothstep(rad, 0.0, dist);
            vec3 tintA = vec3(0.76, 0.71, 0.64); // warm quartz
            vec3 tintB = vec3(0.56, 0.58, 0.60); // river slate
            vec3 tintC = vec3(0.78, 0.67, 0.66); // rose pebble
            vec3 tintD = vec3(0.58, 0.68, 0.64); // jade stone
            vec3 base = mix(tintA, tintB, rnd.x);
            base = mix(base, tintC, smoothstep(0.6, 0.95, rnd.y));
            base = mix(base, tintD, smoothstep(0.82, 1.0, fract(rnd.x + rnd.y)));
            pebbleColor = base * shade;
          }
        }
      }
    }
  }

  // Shimmering sunlight caustic web cast onto the lakebed
  float causticPattern(vec2 p, float t) {
    vec2 p1 = p * 0.68 + vec2(t * 0.11, -t * 0.08);
    vec2 p2 = rot2(0.82) * p * 0.88 - vec2(t * 0.09, t * 0.12);
    float w1 = sin(p1.x * 2.1 + sin(p1.y * 1.9 + t * 0.45)) * cos(p1.y * 2.0 + cos(p1.x * 1.7 - t * 0.35));
    float w2 = sin(p2.x * 2.3 + cos(p2.y * 1.8 - t * 0.4)) * cos(p2.y * 2.2 + sin(p2.x * 2.1 + t * 0.38));
    float ridge1 = pow(clamp(1.0 - abs(w1) * 1.55, 0.0, 1.0), 3.2);
    float ridge2 = pow(clamp(1.0 - abs(w2) * 1.55, 0.0, 1.0), 3.2);
    return (ridge1 * 0.58 + ridge2 * 0.58);
  }

  void main() {
    vec2 p = vWorldPos.xz;

    // Fine warm sunlit sand with gentle current sand ripples
    float rippleWave = sin(p.x * 1.45 + p.y * 0.85 + vnoise(p * 0.32) * 3.4) * 0.5 + 0.5;
    float fineGrain = vnoise(p * 9.5) * 0.5 + vnoise(p * 23.0) * 0.5;
    vec3 sandLight = vec3(0.88, 0.81, 0.69);
    vec3 sandWarm = vec3(0.74, 0.64, 0.52);
    vec3 bedCol = mix(sandWarm, sandLight, rippleWave * 0.62 + fineGrain * 0.38);

    // Dual-scale river pebbles embedded in the fine sand
    float pMask1;
    vec3 pCol1;
    samplePebbles(p * 1.25, pMask1, pCol1);
    float pMask2;
    vec3 pCol2;
    samplePebbles(p * 2.6 + vec2(17.3, 9.1), pMask2, pCol2);

    bedCol = mix(bedCol, pCol2, pMask2 * 0.72);
    bedCol = mix(bedCol, pCol1, pMask1 * 0.92);

    // Soft boat hull shadow resting gently on the sandy lakebed
    float distBoat = length(p - uBoatPos.xz);
    float boatShadow = 1.0 - 0.42 * exp(-distBoat * distBoat * 0.16);
    bedCol *= boatShadow;

    // Subtle chromatic caustic dispersion confined tightly to shallow water edges
    float cGold = causticPattern(p, uTime);
    float cPink = causticPattern(p + vec2(0.08, -0.06), uTime);
    float cJade = causticPattern(p - vec2(0.07, 0.05), uTime);
    vec3 causticRgb = vec3(
      cGold * uSunColor.r * 0.82 + cPink * 0.32,
      cGold * uSunColor.g * 0.76 + cJade * 0.26,
      cJade * 0.62 + cPink * 0.24
    );

    float depthFade = exp(-vDepth * 0.72);
    bedCol += causticRgb * depthFade * uCausticStrength * 0.55;

    // Heavy deep-water column absorption so the sandy seabed & pebbles stay hidden in depth
    float absorb = clamp(1.0 - exp(-vDepth * 0.72), 0.0, 0.96);
    vec3 waterTint = mix(uShallowTint * 0.68, uDeepTint * 0.44, clamp(vDepth / 3.8, 0.0, 1.0));
    bedCol = mix(bedCol, waterTint, absorb * 0.94);

    // Distance atmospheric fog
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
    bedCol = mix(bedCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(bedCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createLakebedSystem(initialMood: MoodPreset, isSoftwareGl: boolean): LakebedSystem {
  const segs = isSoftwareGl ? 72 : 112;
  const geo = new THREE.PlaneGeometry(520, 520, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, lakebedHeightAt(x, z));
  }
  geo.computeVertexNormals();

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(initialMood.sunColor) },
      uShallowTint: { value: new THREE.Color(initialMood.waterShallow) },
      uDeepTint: { value: new THREE.Color(initialMood.waterDeep) },
      uFogColor: { value: new THREE.Color(initialMood.fogColor) },
      uFogDensity: { value: initialMood.fogDensity },
      uBoatPos: { value: new THREE.Vector3(0, 0, 14) },
      uCausticStrength: { value: initialMood.id === 'sunset' ? 0.72 : initialMood.id === 'twilight' ? 0.38 : 0.22 },
    },
    vertexShader: LAKEBED_VERTEX,
    fragmentShader: LAKEBED_FRAGMENT,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -3;

  // Real 3D instanced smooth river pebbles resting on the shallow lakebed with animated caustic shimmer
  const pebbleGeo = new THREE.IcosahedronGeometry(0.18, 1);
  const pebbleMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
  });

  pebbleMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uCausticTime = material.uniforms.uTime;
    shader.uniforms.uCausticSun = material.uniforms.uSunColor;
    shader.uniforms.uCausticStr = material.uniforms.uCausticStrength;

    shader.vertexShader =
      `varying vec3 vPebbleWorld;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vec4 pWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pWp = instanceMatrix * pWp;
        #endif
        pWp = modelMatrix * pWp;
        vPebbleWorld = pWp.xyz;
        `,
      );

    shader.fragmentShader =
      `
      uniform float uCausticTime;
      uniform vec3 uCausticSun;
      uniform float uCausticStr;
      varying vec3 vPebbleWorld;
      float pebbleCaustic(vec2 p, float t) {
        vec2 p1 = p * 0.68 + vec2(t * 0.11, -t * 0.08);
        float w1 = sin(p1.x * 2.1 + sin(p1.y * 1.9 + t * 0.45)) * cos(p1.y * 2.0 + cos(p1.x * 1.7 - t * 0.35));
        return pow(clamp(1.0 - abs(w1) * 1.55, 0.0, 1.0), 3.0);
      }
      ` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        #include <emissivemap_fragment>
        float pc = pebbleCaustic(vPebbleWorld.xz, uCausticTime);
        float pd = exp(-max(0.0, -vPebbleWorld.y) * 0.19);
        totalEmissiveRadiance += mix(vec3(0.45, 0.9, 0.85), uCausticSun, 0.55) * pc * pd * uCausticStr * 0.78;
        `,
      );
  };

  const pebbleCount = isSoftwareGl ? 320 : 520;
  const pebblesMesh = new THREE.InstancedMesh(pebbleGeo, pebbleMaterial, pebbleCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = ['#cbbba8', '#98999c', '#dfb9b6', '#8eb3aa', '#b49e8b', '#e2d2be'];

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Scatter 3D pebbles thickly around starting bay, stone bridge, flower dock, & cove shores
  const centers: Array<[number, number, number]> = [
    [0, 12, 26],
    [0, -24, 24],
    [-14, 5, 16],
    [17, -2, 16],
    [-76, -34, 24],
    [0, -118, 26],
    [94, 18, 22],
    [-22, 108, 24],
  ];

  for (let i = 0; i < pebbleCount; i++) {
    const [cx, cz, rad] = centers[i % centers.length];
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * rad;
    const px = cx + Math.cos(ang) * dist;
    const pz = cz + Math.sin(ang) * dist;
    const py = lakebedHeightAt(px, pz);

    dummy.position.set(px, py + 0.02, pz);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    const sBase = 0.65 + rand() * 1.45;
    dummy.scale.set(sBase * (0.9 + rand() * 0.5), sBase * (0.32 + rand() * 0.25), sBase * (0.8 + rand() * 0.5));
    dummy.updateMatrix();
    pebblesMesh.setMatrixAt(i, dummy.matrix);

    col.set(palette[Math.floor(rand() * palette.length)]);
    col.offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.12);
    pebblesMesh.setColorAt(i, col);
  }
  pebblesMesh.instanceMatrix.needsUpdate = true;
  if (pebblesMesh.instanceColor) pebblesMesh.instanceColor.needsUpdate = true;
  pebblesMesh.computeBoundingSphere();
  pebblesMesh.renderOrder = -2;

  const tSun = new THREE.Color();
  const tShallow = new THREE.Color();
  const tDeep = new THREE.Color();
  const tFog = new THREE.Color();

  return {
    mesh,
    pebblesMesh,
    material,
    pebbleMaterial,
    applyMood: (mood: MoodPreset, alpha = 1) => {
      tSun.set(mood.sunColor);
      tShallow.set(mood.waterShallow);
      tDeep.set(mood.waterDeep);
      tFog.set(mood.fogColor);

      material.uniforms.uSunColor.value.lerp(tSun, alpha);
      material.uniforms.uShallowTint.value.lerp(tShallow, alpha);
      material.uniforms.uDeepTint.value.lerp(tDeep, alpha);
      material.uniforms.uFogColor.value.lerp(tFog, alpha);
      material.uniforms.uFogDensity.value = THREE.MathUtils.lerp(
        material.uniforms.uFogDensity.value,
        mood.fogDensity,
        alpha,
      );
      const targetCaustic = mood.id === 'sunset' ? 0.72 : mood.id === 'twilight' ? 0.38 : 0.22;
      material.uniforms.uCausticStrength.value = THREE.MathUtils.lerp(
        material.uniforms.uCausticStrength.value,
        targetCaustic,
        alpha,
      );
    },
    update: (time: number, boatX: number, boatZ: number) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uBoatPos.value.set(boatX, 0, boatZ);
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
      pebbleGeo.dispose();
      pebbleMaterial.dispose();
    },
  };
}

const WATER_VERTEX = `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying vec3 vWaveNormal;

  // Very gentle, calming lake swells so ripples remain continuous and serene
  vec3 gerstner(vec2 p, vec2 dir, float steepness, float wavelength, float speed, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, p) - c * uTime);
    float a = steepness / k;
    tangent += vec3(-d.x * d.x * (steepness * sin(f)), d.x * (steepness * cos(f)), -d.x * d.y * (steepness * sin(f)));
    binormal += vec3(-d.x * d.y * (steepness * sin(f)), d.y * (steepness * cos(f)), -d.y * d.y * (steepness * sin(f)));
    return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 xz = wp.xz;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);

    vec3 disp = vec3(0.0);
    disp += gerstner(xz, vec2(0.86, 0.51), 0.009, 16.5, 0.24, tangent, binormal);
    disp += gerstner(xz, vec2(-0.54, 0.84), 0.007, 10.4, 0.28, tangent, binormal);
    disp += gerstner(xz, vec2(0.24, -0.97), 0.006, 6.2, 0.31, tangent, binormal);
    disp += gerstner(xz, vec2(-0.92, -0.39), 0.005, 3.8, 0.34, tangent, binormal);

    wp.xyz += disp;
    vWaveHeight = disp.y;
    vWaveNormal = normalize(cross(binormal, tangent));
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT = `
  uniform sampler2D uSkyTex;
  uniform float uTime;
  uniform vec3 uSkyTint;
  uniform float uSkyExposure;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uStarVisibility;
  uniform float uBioluminescence;
  uniform vec3 uSeasonTint;
  uniform vec3 uBoatPos;
  uniform float uBoatSpeed;
  uniform vec3 uBobberPos;
  uniform float uBobberPulse;
  uniform vec4 uIslands[10];

  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying vec3 vWaveNormal;

  ${SHARED_SKY_CLOUD_GLSL}

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  // Continuous, ultra-gentle lăn tăn micro-ripples drifting across the calm surface
  float capillaryRipples(vec2 p) {
    float t = uTime * 0.65;
    vec2 p1 = rot2(0.37) * p;
    vec2 p2 = rot2(-0.68) * p;
    float r1 = vnoise(p1 * 0.9 + vec2(t * 0.14, t * 0.07));
    float r2 = vnoise(p2 * 2.1 - vec2(t * 0.18, -t * 0.12));
    float r3 = vnoise(p1 * 4.6 + vec2(-t * 0.22, t * 0.19));
    float r4 = vnoise(p2 * 8.8 + vec2(t * 0.25, -t * 0.21));
    return (r1 * 0.38 + r2 * 0.30 + r3 * 0.20 + r4 * 0.12) * 0.24;
  }

  vec3 sampleLanternReflection(vec2 p, vec2 src, vec3 lightCol, float width, float spread, float stretch, float waveX) {
    vec2 d = p - src;
    float lateral = abs(d.x + waveX * 2.1) / width;
    float longitudinal = max(0.0, d.y) / stretch;
    float behindFade = smoothstep(-2.4, 0.9, d.y);
    float shimmer = 0.78 + 0.22 * sin(d.y * 2.2 - uTime * 2.4 + src.x);
    float glow = exp(-lateral * lateral * 2.4) * exp(-longitudinal * spread) * behindFade * shimmer;
    return lightCol * glow;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.14;
    float hC = capillaryRipples(p);
    float hX = capillaryRipples(p + vec2(eps, 0.0));
    float hZ = capillaryRipples(p + vec2(0.0, eps));

    // Distance to nearest shoreline rock/pier
    float shoreDist = 999.0;
    for (int i = 0; i < 10; i++) {
      vec4 isl = uIslands[i];
      if (isl.w > 0.5) {
        float d = length(p - isl.xy) - isl.z;
        shoreDist = min(shoreDist, d);
      }
    }

    // Gentle concentric ripples around slow rowboat
    vec2 dBoat = p - uBoatPos.xz;
    float distBoat = length(dBoat);
    float wakeWave = sin(distBoat * 5.2 - uTime * 3.8)
      * exp(-distBoat * 0.28)
      * clamp(uBoatSpeed * 0.22 + 0.04, 0.03, 0.28);

    // Expanding ripple rings around active fishing bobber
    vec2 dBob = p - uBobberPos.xz;
    float distBob = length(dBob);
    float bobberWave = sin(distBob * 9.5 - uTime * 7.2)
      * exp(-distBob * 0.85)
      * uBobberPulse;

    float waveDx = (hC - hX) * 0.92 - (dBoat.x / (distBoat + 0.02)) * wakeWave * 0.22 - (dBob.x / (distBob + 0.02)) * bobberWave * 0.30;
    float waveDz = (hC - hZ) * 0.92 - (dBoat.y / (distBoat + 0.02)) * wakeWave * 0.22 - (dBob.y / (distBob + 0.02)) * bobberWave * 0.30;
    vec3 normal = normalize(vWaveNormal + vec3(waveDx, 0.0, waveDz));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 reflDir = reflect(-viewDir, normal);
    reflDir.y = max(reflDir.y, 0.015);

    // Schlick Fresnel tuned for crystal-clear view straight down & soft sky mirror at distance
    float cosTheta = max(dot(viewDir, normal), 0.0);
    float fresnel = 0.06 + 0.72 * pow(1.0 - cosTheta, 3.2);
    fresnel = clamp(fresnel, 0.06, 0.78);

    // Softly blurred reflection of the romantic sky & slowly drifting pastel clouds
    vec3 blurredReflDir = normalize(reflDir + vec3(waveDx * 0.28, 0.0, waveDz * 0.28));
    vec3 skyRefl = computeRomanticSkyAndClouds(
      blurredReflDir,
      uSkyTex,
      uSkyTint,
      uSkyExposure,
      uSkyTop,
      uSkyMid,
      uSkyHorizon,
      uSunColor,
      uSunDir,
      uStarVisibility,
      uTime,
      1.0
    );

    // Rich velvety deep jade-teal lake with gentle shoreline shallows & romantic pastel sheen
    float shallowMask = (1.0 - smoothstep(0.0, 5.2, shoreDist)) * 0.72 + smoothstep(42.0, 8.0, length(p)) * 0.22;
    vec3 deepRich = uDeepColor * 0.62;
    vec3 waterBase = mix(deepRich, uShallowColor * 0.86, clamp(shallowMask, 0.0, 1.0));
    float pastelRibbon = vnoise(p * 0.045 + vec2(uTime * 0.025, -uTime * 0.018));
    vec3 romanticSheen = mix(vec3(0.95, 0.74, 0.84), vec3(0.75, 0.69, 0.92), pastelRibbon);
    waterBase = mix(waterBase, romanticSheen, 0.14 * (1.0 - uStarVisibility * 0.55));
    // Subtle dark abyssal depth variation so the lake reads deep & dimensional from any angle
    float depthVariation = vnoise(p * 0.095 + vec2(-uTime * 0.012, uTime * 0.014));
    waterBase *= mix(0.84, 1.06, depthVariation);

    // Subsurface turquoise-gold & rose-pink backlit crest scatter
    vec3 sunDir = normalize(uSunDir);
    float sss = pow(max(dot(viewDir, -sunDir + normal * 0.45), 0.0), 3.6) * clamp(vWaveHeight * 8.0 + 0.38, 0.0, 1.0);
    waterBase += mix(vec3(0.24, 0.62, 0.60), mix(uSunColor, vec3(0.98, 0.72, 0.82), 0.35), 0.48) * sss * 0.48;

    vec3 col = mix(waterBase, skyRefl, clamp(fresnel * 1.06, 0.06, 0.84));

    // Shimmering sunlight sparkle & dreamy poetic bokeh glints across gentle ripples
    vec3 halfVec = normalize(sunDir + viewDir);
    float ndh = max(dot(normal, halfVec), 0.0);
    float specBroad = pow(ndh, 36.0) * 0.22;
    float specTight = pow(ndh, 190.0) * 0.84;
    float specSpark = pow(ndh, 760.0) * 2.5;
    col += mix(uSunColor, vec3(1.0, 0.84, 0.89), 0.24) * (specBroad + specTight + specSpark);

    // Soft floating diamond twinkle bokeh along sunlit water path
    float glintMask = smoothstep(0.58, 0.94, max(dot(-viewDir.xz, sunDir.xz), 0.0) * 0.5 + 0.5);
    vec2 glintGrid = p * 1.35 + vec2(uTime * 0.14, -uTime * 0.11);
    float glintNoise = hash21(floor(glintGrid));
    if (glintNoise > 0.965) {
      float twinkle = pow(0.5 + 0.5 * sin(uTime * 3.1 + glintNoise * 75.0), 5.0);
      float bokehDist = length(fract(glintGrid) - 0.5);
      float diamond = smoothstep(0.32, 0.04, bokehDist);
      vec3 sparkleCol = glintNoise > 0.984 ? vec3(1.0, 0.86, 0.92) : uSunColor;
      col += sparkleCol * twinkle * diamond * glintMask * (0.48 + (1.0 - uStarVisibility) * 0.42);
    }

    // Shimmering lantern bokeh reflections across sanctuary landmarks
    vec3 warmth = vec3(1.0, 0.76, 0.42);
    col += sampleLanternReflection(p, vec2(0.0, -24.0), warmth * 0.38, 1.45, 1.15, 16.0, waveDx);
    col += sampleLanternReflection(p, vec2(-4.8, -22.5), warmth * 0.25, 0.95, 1.4, 12.0, waveDx);
    col += sampleLanternReflection(p, vec2(4.8, -22.5), warmth * 0.25, 0.95, 1.4, 12.0, waveDx);
    col += sampleLanternReflection(p, vec2(17.5, -2.5), warmth * 0.34, 2.3, 1.3, 14.0, waveDx);
    col += sampleLanternReflection(p, vec2(-16.0, 6.5), warmth * 0.26, 1.9, 1.4, 10.0, waveDx);
    col += sampleLanternReflection(p, vec2(-17.0, -12.0), warmth * 0.22, 0.95, 1.6, 9.0, waveDx);
    col += sampleLanternReflection(p, vec2(0.0, -124.0), vec3(1.0, 0.48, 0.38) * 0.52, 4.0, 0.85, 26.0, waveDx);
    col += sampleLanternReflection(p, vec2(126.0, 24.0), vec3(1.0, 0.85, 0.52) * 0.46, 3.6, 0.8, 28.0, waveDx);
    col += sampleLanternReflection(p, vec2(-76.0, -34.0), vec3(1.0, 0.68, 0.72) * 0.34, 4.0, 1.0, 19.0, waveDx);

    // Warm bow lantern reflection pool hugging the rowboat
    col += vec3(1.0, 0.78, 0.46) * exp(-distBoat * 0.44) * 0.14;

    // Delicate lacy shoreline foam
    float foamNoise = vnoise(p * 1.85 + vec2(uTime * 0.11, -uTime * 0.09));
    float shoreLap = sin(shoreDist * 4.0 - uTime * 1.6 + foamNoise * 2.8) * 0.5 + 0.5;
    float shoreFoam = (1.0 - smoothstep(-0.2, 1.35, shoreDist)) * smoothstep(0.4, 0.82, shoreLap + foamNoise * 0.28);
    col = mix(col, vec3(0.95, 0.93, 0.91), shoreFoam * 0.28);

    // Subtle whisper-thin foam ring hugging enlarged boat hull
    float hullFoam = smoothstep(3.1, 2.05, distBoat) * smoothstep(1.25, 1.92, distBoat);
    col = mix(col, vec3(0.96, 0.94, 0.91), hullFoam * clamp(uBoatSpeed * 0.14 + 0.03, 0.03, 0.18));

    if (uBobberPulse > 0.02) {
      float bobRing = smoothstep(0.18, 0.0, abs(fract(distBob * 1.2 - uTime * 1.4) - 0.5)) * exp(-distBob * 0.65);
      col = mix(col, vec3(0.96, 0.94, 0.9), bobRing * uBobberPulse * 0.42);
    }

    // Enchanted bioluminescent sea trail around boat wake, shoreline ripples & twinkling plankton
    if (uBioluminescence > 0.01) {
      float bioNoise = vnoise(p * 0.42 + vec2(uTime * 0.24, -uTime * 0.19));
      float bioWake = exp(-distBoat * 0.18) * (0.42 + 0.58 * abs(wakeWave)) * (0.45 + clamp(uBoatSpeed * 0.3, 0.0, 0.9));
      float bioShore = shoreFoam * (0.65 + 0.35 * sin(uTime * 2.2 + bioNoise * 6.0));
      float bioSpark = smoothstep(0.72, 0.96, bioNoise) * (0.4 + 0.6 * sin(uTime * 3.5 + p.x * 0.7));
      vec3 bioCyan = mix(vec3(0.12, 0.88, 0.96), vec3(0.35, 0.65, 1.0), bioNoise);
      col += bioCyan * (bioWake * 1.25 + bioShore * 0.75 + bioSpark * 0.36) * uBioluminescence;
    }

    // Subtle seasonal hue tint
    col = mix(col, col * uSeasonTint, 0.22);

    // Distance atmospheric mist
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    // Rich deep-lake opacity so the heavily absorbed seabed stays hidden while shallow koi silhouettes softly show
    float specAlpha = clamp((specBroad + specTight) * 0.45 + shoreFoam * 0.22, 0.0, 0.45);
    float baseAlpha = mix(0.77, 0.97, fresnel);
    float alpha = clamp(max(baseAlpha, fogFactor * 0.96) + specAlpha * 0.14, 0.77, 0.99);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createWaterSystem(initialMood: MoodPreset, skyPhotoTex: THREE.Texture): WaterSystem {
  const geo = new THREE.PlaneGeometry(1100, 1100, 152, 152);
  geo.rotateX(-Math.PI / 2);

  const sunDir = new THREE.Vector3(0.61, 0.13, -0.78).normalize();

  // Pack 10 nearest major shoreline islands/piers into vec4(x, z, radius, active)
  const islandUniforms: THREE.Vector4[] = [];
  const chosenIds = [
    'island-pier-east',
    'karst-north-west',
    'karst-north-east',
    'karst-west',
    'islet-left',
    'islet-right',
    'bridge-pier-west',
    'bridge-pier-east',
    'sakura-willow-isle',
    'shrine-island',
  ];
  for (let i = 0; i < 10; i++) {
    const col = ISLAND_COLLIDERS.find((c) => c.id === chosenIds[i]);
    if (col) {
      islandUniforms.push(new THREE.Vector4(col.x, col.z, col.radius * 0.94, 1));
    } else {
      islandUniforms.push(new THREE.Vector4(0, 0, 0, 0));
    }
  }

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSkyTex: { value: skyPhotoTex },
      uTime: { value: 0 },
      uSkyTint: { value: new THREE.Color('#fff4f0') },
      uSkyExposure: { value: 0.72 },
      uSkyTop: { value: new THREE.Color(initialMood.skyTop) },
      uSkyMid: { value: new THREE.Color(initialMood.skyMid) },
      uSkyHorizon: { value: new THREE.Color(initialMood.skyHorizon) },
      uDeepColor: { value: new THREE.Color(initialMood.waterDeep) },
      uShallowColor: { value: new THREE.Color(initialMood.waterShallow) },
      uSunColor: { value: new THREE.Color(initialMood.sunColor) },
      uSunDir: { value: sunDir },
      uFogColor: { value: new THREE.Color(initialMood.fogColor) },
      uFogDensity: { value: initialMood.fogDensity },
      uStarVisibility: { value: initialMood.starVisibility },
      uBioluminescence: { value: 0.0 },
      uSeasonTint: { value: new THREE.Color('#ffffff') },
      uBoatPos: { value: new THREE.Vector3(0, 0, 14) },
      uBoatSpeed: { value: 0 },
      uBobberPos: { value: new THREE.Vector3(0, 0, 0) },
      uBobberPulse: { value: 0 },
      uIslands: { value: islandUniforms },
    },
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = 0;
  mesh.renderOrder = -1;

  const tDeep = new THREE.Color();
  const tShallow = new THREE.Color();
  const tSun = new THREE.Color();
  const tFog = new THREE.Color();
  const tTint = new THREE.Color();
  const tTop = new THREE.Color();
  const tMid = new THREE.Color();
  const tHoriz = new THREE.Color();

  return {
    mesh,
    material,
    setBioluminescence: (level: number) => {
      material.uniforms.uBioluminescence.value = Math.max(0, Math.min(1, level));
    },
    setSeasonTint: (hex: string) => {
      material.uniforms.uSeasonTint.value.set(hex);
    },
    applyMood: (mood: MoodPreset, alpha = 1) => {
      tDeep.set(mood.waterDeep);
      tShallow.set(mood.waterShallow);
      tSun.set(mood.sunColor);
      tFog.set(mood.fogColor);
      tTop.set(mood.skyTop);
      tMid.set(mood.skyMid);
      tHoriz.set(mood.skyHorizon);

      if (mood.id === 'sunset') {
        tTint.set('#fff0ea');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.72, alpha);
      } else if (mood.id === 'twilight') {
        tTint.set('#847dbb');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.48, alpha);
      } else {
        tTint.set('#284078');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.30, alpha);
      }

      material.uniforms.uSkyTint.value.lerp(tTint, alpha);
      material.uniforms.uSkyTop.value.lerp(tTop, alpha);
      material.uniforms.uSkyMid.value.lerp(tMid, alpha);
      material.uniforms.uSkyHorizon.value.lerp(tHoriz, alpha);
      material.uniforms.uDeepColor.value.lerp(tDeep, alpha);
      material.uniforms.uShallowColor.value.lerp(tShallow, alpha);
      material.uniforms.uSunColor.value.lerp(tSun, alpha);
      material.uniforms.uFogColor.value.lerp(tFog, alpha);
      material.uniforms.uFogDensity.value = THREE.MathUtils.lerp(
        material.uniforms.uFogDensity.value,
        mood.fogDensity,
        alpha,
      );
      material.uniforms.uStarVisibility.value = THREE.MathUtils.lerp(
        material.uniforms.uStarVisibility.value,
        mood.starVisibility,
        alpha,
      );
    },
    update: (
      time: number,
      boatX: number,
      boatZ: number,
      boatSpeed: number,
      bobberX = 0,
      bobberZ = 0,
      bobberPulse = 0,
    ) => {
      material.uniforms.uTime.value = time;
      material.uniforms.uBoatPos.value.set(boatX, 0, boatZ);
      material.uniforms.uBoatSpeed.value = Math.abs(boatSpeed);
      material.uniforms.uBobberPos.value.set(bobberX, 0, bobberZ);
      material.uniforms.uBobberPulse.value = bobberPulse;
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}
