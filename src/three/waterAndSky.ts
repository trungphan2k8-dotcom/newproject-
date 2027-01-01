import * as THREE from 'three';
import { ISLAND_COLLIDERS, type MoodPreset } from '../game/rules';

export interface SkySystem {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  sunDirection: THREE.Vector3;
  applyMood: (mood: MoodPreset, alpha?: number) => void;
  update: (time: number) => void;
  dispose: () => void;
}

export interface WaterSystem {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  applyMood: (mood: MoodPreset, alpha?: number) => void;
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

const SKY_VERTEX = `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Samples the REAL photographic golden-hour panorama texture & grades smoothly by mood with subtle drifting wisps & twinkling stars
const SKY_FRAGMENT = `
  uniform sampler2D uSkyTex;
  uniform vec3 uTint;
  uniform vec3 uHorizonMist;
  uniform float uExposure;
  uniform float uStarVisibility;
  uniform float uTime;

  varying vec3 vWorldDir;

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

  void main() {
    vec3 dir = normalize(vWorldDir);
    float az = atan(dir.x, -dir.z);
    float u = 0.5 + az / 2.45;
    float v = clamp(0.11 + dir.y * 1.48, 0.02, 0.98);

    vec3 photo = texture2D(uSkyTex, vec2(u, v)).rgb;
    vec3 col = photo * uTint * uExposure;

    // Gentle living high-altitude cirrus cloud wisps drifting lazily in the golden wind
    if (dir.y > 0.05) {
      vec2 cloudUv = (dir.xz / (dir.y + 0.28)) * 1.65 + vec2(uTime * 0.008, uTime * 0.003);
      float wisp = vnoise(cloudUv) * 0.6 + vnoise(cloudUv * 2.4 + 4.1) * 0.4;
      float wispMask = smoothstep(0.58, 0.88, wisp) * smoothstep(0.05, 0.22, dir.y) * smoothstep(0.85, 0.35, dir.y);
      col += mix(vec3(1.0, 0.78, 0.54), vec3(0.42, 0.5, 0.72), uStarVisibility) * wispMask * 0.08 * (1.0 - uStarVisibility * 0.55);
    }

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
  const sunDirection = new THREE.Vector3(0.61, 0.12, -0.78).normalize();

  const geo = new THREE.SphereGeometry(780, 48, 28);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyTex: { value: skyPhotoTex },
      uTint: { value: new THREE.Color('#fff9f2') },
      uHorizonMist: { value: new THREE.Color(initialMood.fogColor) },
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

  return {
    mesh,
    material,
    sunDirection,
    applyMood: (mood: MoodPreset, alpha = 1) => {
      if (mood.id === 'sunset') {
        targetTint.set('#fff9f2');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 1.14, alpha);
      } else if (mood.id === 'twilight') {
        targetTint.set('#7d77b5');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 0.56, alpha);
      } else {
        targetTint.set('#284078');
        material.uniforms.uExposure.value = THREE.MathUtils.lerp(material.uniforms.uExposure.value, 0.3, alpha);
      }
      targetMist.set(mood.fogColor);

      material.uniforms.uTint.value.lerp(targetTint, alpha);
      material.uniforms.uHorizonMist.value.lerp(targetMist, alpha);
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

const WATER_VERTEX = `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying vec3 vWaveNormal;

  // True trochoidal / Gerstner wave contribution for authentic lake swells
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
    disp += gerstner(xz, vec2(0.86, 0.51), 0.036, 17.5, 0.42, tangent, binormal);
    disp += gerstner(xz, vec2(-0.54, 0.84), 0.03, 11.2, 0.48, tangent, binormal);
    disp += gerstner(xz, vec2(0.24, -0.97), 0.024, 6.8, 0.56, tangent, binormal);
    disp += gerstner(xz, vec2(-0.92, -0.39), 0.018, 4.1, 0.62, tangent, binormal);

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
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uBoatPos;
  uniform float uBoatSpeed;
  uniform vec3 uBobberPos;
  uniform float uBobberPulse;
  uniform vec4 uIslands[10];

  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying vec3 vWaveNormal;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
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

  // Dual-rotated multi-octave capillary wave field (eliminates boxy/grid tiling!)
  float capillaryRipples(vec2 p) {
    float t = uTime;
    vec2 p1 = rot2(0.37) * p;
    vec2 p2 = rot2(-0.68) * p;
    float r1 = noise(p1 * 0.72 + vec2(t * 0.14, t * 0.07));
    float r2 = noise(p2 * 1.65 - vec2(t * 0.18, -t * 0.12));
    float r3 = noise(p1 * 3.85 + vec2(-t * 0.24, t * 0.21));
    float r4 = noise(p2 * 7.6 + vec2(t * 0.31, -t * 0.27));
    float r5 = noise(p * 14.5 + vec2(-t * 0.38, t * 0.29));
    return (r1 * 0.36 + r2 * 0.28 + r3 * 0.19 + r4 * 0.11 + r5 * 0.06) * 0.38;
  }

  // Fast Voronoi-like underwater caustic lattice shimmer for shallow coves
  float caustics(vec2 p) {
    vec2 n1 = p * 0.85 + vec2(uTime * 0.22, -uTime * 0.16);
    vec2 n2 = rot2(1.05) * p * 1.15 - vec2(uTime * 0.18, uTime * 0.24);
    float a = abs(sin(n1.x + sin(n1.y * 1.4)) * cos(n1.y + cos(n1.x * 1.2)));
    float b = abs(sin(n2.x + cos(n2.y * 1.3)) * cos(n2.y + sin(n2.x * 1.1)));
    return pow(clamp(1.0 - abs(a - b) * 1.9, 0.0, 1.0), 4.0);
  }

  vec3 sampleLanternReflection(vec2 p, vec2 src, vec3 lightCol, float width, float spread, float stretch, float waveX) {
    vec2 d = p - src;
    float lateral = abs(d.x + waveX * 2.1) / width;
    float longitudinal = max(0.0, d.y) / stretch;
    float behindFade = smoothstep(-2.4, 0.9, d.y);
    float shimmer = 0.78 + 0.22 * sin(d.y * 2.2 - uTime * 3.1 + src.x);
    float glow = exp(-lateral * lateral * 2.4) * exp(-longitudinal * spread) * behindFade * shimmer;
    return lightCol * glow;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.12;
    float hC = capillaryRipples(p);
    float hX = capillaryRipples(p + vec2(eps, 0.0));
    float hZ = capillaryRipples(p + vec2(0.0, eps));

    // Distance to nearest shoreline rock/pier for subtle shallow teal band & lacy foam
    float shoreDist = 999.0;
    for (int i = 0; i < 10; i++) {
      vec4 isl = uIslands[i];
      if (isl.w > 0.5) {
        float d = length(p - isl.xy) - isl.z;
        shoreDist = min(shoreDist, d);
      }
    }

    // Concentric wake ripples around moving wooden rowboat
    vec2 dBoat = p - uBoatPos.xz;
    float distBoat = length(dBoat);
    float wakeWave = sin(distBoat * 5.8 - uTime * 5.4)
      * exp(-distBoat * 0.24)
      * clamp(uBoatSpeed * 0.24 + 0.06, 0.05, 0.45);

    // Expanding ripple rings around active fishing bobber!
    vec2 dBob = p - uBobberPos.xz;
    float distBob = length(dBob);
    float bobberWave = sin(distBob * 10.5 - uTime * 9.0)
      * exp(-distBob * 0.85)
      * uBobberPulse;

    float waveDx = (hC - hX) * 1.95 - (dBoat.x / (distBoat + 0.02)) * wakeWave * 0.28 - (dBob.x / (distBob + 0.02)) * bobberWave * 0.35;
    float waveDz = (hC - hZ) * 1.95 - (dBoat.y / (distBoat + 0.02)) * wakeWave * 0.28 - (dBob.y / (distBob + 0.02)) * bobberWave * 0.35;
    vec3 normal = normalize(vWaveNormal + vec3(waveDx, 0.0, waveDz));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 reflDir = reflect(-viewDir, normal);
    reflDir.y = max(reflDir.y, 0.01);

    // Accurate Schlick Fresnel (crystal clarity at steep angles, silky sky mirror at shallow horizon)
    float cosTheta = max(dot(viewDir, normal), 0.0);
    float fresnel = 0.08 + 0.78 * pow(1.0 - cosTheta, 3.8);
    fresnel = clamp(fresnel, 0.08, 0.82);

    float reflHoriz = max(length(reflDir.xz), 0.001);
    float ru = clamp(0.5 + 0.46 * (reflDir.x / reflHoriz) + waveDx * 0.14, 0.02, 0.98);
    float rv = clamp(0.11 + reflDir.y * 1.48 + waveDz * 0.08, 0.02, 0.98);
    vec3 skyRefl = texture2D(uSkyTex, vec2(ru, rv)).rgb * uSkyTint * uSkyExposure;

    // Deep alpine blue-teal absorption tinted slightly warmer near crests (subsurface scattering look!)
    float shallowMask = smoothstep(52.0, 4.0, length(p)) * 0.45 + (1.0 - smoothstep(0.0, 5.5, shoreDist)) * 0.72;
    vec3 waterBase = mix(uDeepColor, uShallowColor, clamp(shallowMask, 0.0, 1.0));

    // Subsurface turquoise-amber backlit crest scatter when facing the low golden sun
    vec3 sunDir = normalize(uSunDir);
    float sss = pow(max(dot(viewDir, -sunDir + normal * 0.45), 0.0), 4.0) * clamp(vWaveHeight * 4.5 + 0.35, 0.0, 1.0);
    waterBase += mix(vec3(0.08, 0.32, 0.36), uSunColor * 0.38, 0.45) * sss * 0.55;

    // Delicate dancing underwater caustics in shallow water near islands & boat
    float causticMask = (1.0 - smoothstep(0.5, 6.2, shoreDist)) * 0.65 + exp(-distBoat * 0.25) * 0.35;
    waterBase += mix(vec3(0.28, 0.62, 0.68), uSunColor * 0.8, 0.3) * caustics(p) * causticMask * 0.14;

    vec3 col = mix(waterBase, skyRefl, fresnel);

    // Crisp dual-lobe GGX-style golden solar glitter path aligned straight to the sunset sun
    vec3 halfVec = normalize(sunDir + viewDir);
    float ndh = max(dot(normal, halfVec), 0.0);
    float specBroad = pow(ndh, 48.0) * 0.26;
    float specTight = pow(ndh, 240.0) * 1.15;
    float specSpark = pow(ndh, 900.0) * 3.4;
    col += uSunColor * (specBroad + specTight + specSpark);

    // Shimmering stretched vertical lantern bokeh trails across all 5 sanctuary regions
    vec3 warmth = vec3(1.0, 0.72, 0.34);
    col += sampleLanternReflection(p, vec2(0.0, -24.0), warmth * 0.46, 1.45, 1.15, 16.0, waveDx);
    col += sampleLanternReflection(p, vec2(-4.8, -22.5), warmth * 0.3, 0.95, 1.4, 12.0, waveDx);
    col += sampleLanternReflection(p, vec2(4.8, -22.5), warmth * 0.3, 0.95, 1.4, 12.0, waveDx);
    col += sampleLanternReflection(p, vec2(17.5, -2.5), warmth * 0.42, 2.3, 1.3, 14.0, waveDx);
    col += sampleLanternReflection(p, vec2(-16.0, 6.5), warmth * 0.32, 1.9, 1.4, 10.0, waveDx);
    col += sampleLanternReflection(p, vec2(-17.0, -12.0), warmth * 0.28, 0.95, 1.6, 9.0, waveDx);
    col += sampleLanternReflection(p, vec2(0.0, -124.0), vec3(1.0, 0.4, 0.26) * 0.62, 4.0, 0.85, 26.0, waveDx);
    col += sampleLanternReflection(p, vec2(126.0, 24.0), vec3(1.0, 0.85, 0.48) * 0.54, 3.6, 0.8, 28.0, waveDx);
    col += sampleLanternReflection(p, vec2(-76.0, -34.0), vec3(1.0, 0.65, 0.62) * 0.4, 4.0, 1.0, 19.0, waveDx);

    // Warm bow lantern reflection pool hugging the rowboat
    col += vec3(1.0, 0.72, 0.38) * exp(-distBoat * 0.4) * 0.18;

    // Lacy white animated shoreline foam right where waves kiss cliffs & piers
    float foamNoise = noise(p * 1.85 + vec2(uTime * 0.15, -uTime * 0.12));
    float shoreLap = sin(shoreDist * 4.2 - uTime * 2.1 + foamNoise * 3.0) * 0.5 + 0.5;
    float shoreFoam = (1.0 - smoothstep(-0.2, 1.65, shoreDist)) * smoothstep(0.32, 0.78, shoreLap + foamNoise * 0.32);
    col = mix(col, vec3(0.92, 0.9, 0.86), shoreFoam * 0.34);

    // Whisper-thin foam bow wave around wooden hull + bobber splash ring
    float hullFoam = smoothstep(2.4, 1.48, distBoat) * smoothstep(0.82, 1.38, distBoat);
    col = mix(col, vec3(0.95, 0.93, 0.89), hullFoam * clamp(uBoatSpeed * 0.15 + 0.05, 0.04, 0.24));

    if (uBobberPulse > 0.02) {
      float bobRing = smoothstep(0.18, 0.0, abs(fract(distBob * 1.2 - uTime * 1.6) - 0.5)) * exp(-distBob * 0.65);
      col = mix(col, vec3(0.96, 0.94, 0.9), bobRing * uBobberPulse * 0.42);
    }

    // Distance atmospheric mist matching horizon haze seamlessly
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 0.99);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createWaterSystem(initialMood: MoodPreset, skyPhotoTex: THREE.Texture): WaterSystem {
  const geo = new THREE.PlaneGeometry(1100, 1100, 152, 152);
  geo.rotateX(-Math.PI / 2);

  const sunDir = new THREE.Vector3(0.61, 0.12, -0.78).normalize();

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
    transparent: false,
    uniforms: {
      uSkyTex: { value: skyPhotoTex },
      uTime: { value: 0 },
      uSkyTint: { value: new THREE.Color('#fff9f2') },
      uSkyExposure: { value: 0.64 },
      uDeepColor: { value: new THREE.Color(initialMood.waterDeep) },
      uShallowColor: { value: new THREE.Color(initialMood.waterShallow) },
      uSunColor: { value: new THREE.Color(initialMood.sunColor) },
      uSunDir: { value: sunDir },
      uFogColor: { value: new THREE.Color(initialMood.fogColor) },
      uFogDensity: { value: initialMood.fogDensity },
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

  const tDeep = new THREE.Color();
  const tShallow = new THREE.Color();
  const tSun = new THREE.Color();
  const tFog = new THREE.Color();
  const tTint = new THREE.Color();

  return {
    mesh,
    material,
    applyMood: (mood: MoodPreset, alpha = 1) => {
      tDeep.set(mood.waterDeep);
      tShallow.set(mood.waterShallow);
      tSun.set(mood.sunColor);
      tFog.set(mood.fogColor);

      if (mood.id === 'sunset') {
        tTint.set('#ffeede');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.62, alpha);
      } else if (mood.id === 'twilight') {
        tTint.set('#7d77b5');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.44, alpha);
      } else {
        tTint.set('#284078');
        material.uniforms.uSkyExposure.value = THREE.MathUtils.lerp(material.uniforms.uSkyExposure.value, 0.28, alpha);
      }

      material.uniforms.uSkyTint.value.lerp(tTint, alpha);
      material.uniforms.uDeepColor.value.lerp(tDeep, alpha);
      material.uniforms.uShallowColor.value.lerp(tShallow, alpha);
      material.uniforms.uSunColor.value.lerp(tSun, alpha);
      material.uniforms.uFogColor.value.lerp(tFog, alpha);
      material.uniforms.uFogDensity.value = THREE.MathUtils.lerp(
        material.uniforms.uFogDensity.value,
        mood.fogDensity,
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
