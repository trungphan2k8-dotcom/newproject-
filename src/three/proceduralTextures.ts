import * as THREE from 'three';

function createNoiseCanvas(size: number, fn: (x: number, y: number, u: number, v: number) => number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const val = Math.max(0, Math.min(255, Math.round(fn(x, y, u, v) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileableValueNoise(u: number, v: number, freq: number): number {
  const x = u * freq;
  const y = v * freq;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % freq) + freq) % freq;
  const y0 = ((yi % freq) + freq) % freq;
  const x1 = (x0 + 1) % freq;
  const y1 = (y0 + 1) % freq;
  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbmTileable(u: number, v: number, baseFreq: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  for (let i = 0; i < 4; i++) {
    sum += tileableValueNoise(u, v, freq) * amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum;
}

export function createWoodBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = createNoiseCanvas(256, (_x, _y, u, v) => {
    const plank = Math.abs(Math.sin(v * Math.PI * 10));
    const seam = plank < 0.08 ? 0.12 : 1.0;
    const grain = Math.sin((u * 3.2 + fbmTileable(u, v, 6) * 1.5) * Math.PI * 2) * 0.14 + 0.5;
    const fine = fbmTileable(u, v * 3.0, 18) * 0.24;
    return Math.min(1, seam * (grain + fine) * 0.92);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createRockBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = createNoiseCanvas(256, (_x, _y, u, v) => {
    const strata = Math.sin((v * 9 + fbmTileable(u, v, 4) * 2.6) * Math.PI) * 0.26;
    const micro = fbmTileable(u, v, 10) * 0.52 + fbmTileable(u, v, 24) * 0.3;
    return 0.22 + micro * 0.72 + strata;
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createStoneBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = createNoiseCanvas(256, (_x, _y, u, v) => {
    const row = Math.floor(v * 8);
    const offset = row % 2 === 0 ? 0 : 0.5;
    const cu = ((u * 5 + offset) % 1 + 1) % 1;
    const cv = ((v * 8) % 1 + 1) % 1;
    const joint = cu < 0.05 || cu > 0.95 || cv < 0.08 || cv > 0.92 ? 0.14 : 1.0;
    const grain = fbmTileable(u, v, 14) * 0.38 + 0.55;
    return joint * grain;
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Lacy alpha-mapped evergreen conifer branch card (replaces solid low-poly green cones!)
 */
export function createPineBranchAlphaTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Subtle organic wood twigs radiating upward/outward
    ctx.strokeStyle = '#2d2218';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.96);
    ctx.lineTo(size * 0.5, size * 0.14);
    ctx.stroke();

    // Layered feathery dark pine needle fronds
    let s = 9183;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let b = 0; b < 18; b++) {
      const t = b / 17; // 0 bottom .. 1 top
      const yBase = size * (0.9 - t * 0.74);
      const maxSpan = size * (0.44 * (1 - t * 0.78) + 0.06);

      for (const side of [-1, 1]) {
        const len = maxSpan * (0.72 + rnd() * 0.34);
        const angle = side * (0.55 + t * 0.35 + (rnd() - 0.5) * 0.25);
        const tx = size * 0.5 + Math.sin(angle) * len;
        const ty = yBase - Math.cos(angle) * len * 0.48 + 8;

        ctx.strokeStyle = '#33251a';
        ctx.lineWidth = 2.2 - t * 1.1;
        ctx.beginPath();
        ctx.moveTo(size * 0.5, yBase);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Cluster dozens of individual pine needles along the twig
        const needleCount = Math.floor(14 + (1 - t) * 18);
        for (let n = 0; n < needleCount; n++) {
          const nt = n / needleCount;
          const nx = size * 0.5 + (tx - size * 0.5) * nt;
          const ny = yBase + (ty - yBase) * nt;
          const nLen = 8 + rnd() * 14 * (1 - nt * 0.4);
          const nAng = angle + (rnd() - 0.5) * 1.9;
          const light = Math.floor(28 + rnd() * 34 + t * 18);
          const g = Math.floor(52 + rnd() * 44 + t * 22);
          const blue = Math.floor(30 + rnd() * 18);
          ctx.strokeStyle = `rgb(${light}, ${g}, ${blue})`;
          ctx.lineWidth = 2.2 + rnd() * 1.4;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.sin(nAng) * nLen, ny - Math.cos(nAng) * nLen);
          ctx.stroke();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Airy alpha-mapped cherry/plum blossom sprig card (replaces pink clay balls!)
 */
export function createBlossomBranchAlphaTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    let s = 3741;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    // Dark delicate gnarled branches
    ctx.strokeStyle = '#2d201d';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.lineWidth = 4 - i * 0.45;
      const sx = size * 0.5 + (rnd() - 0.5) * 18;
      const sy = size * 0.94;
      const ex = size * (0.18 + (i / 5) * 0.64) + (rnd() - 0.5) * 26;
      const ey = size * (0.2 + rnd() * 0.36);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 + 16, ex, ey);
      ctx.stroke();
    }

    // Hundreds of soft varied dusty-rose blossom clusters & warm dark leaves
    for (let p = 0; p < 220; p++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.pow(rnd(), 0.62) * (size * 0.4);
      const px = size * 0.5 + Math.cos(a) * r;
      const py = size * 0.48 + Math.sin(a) * r * 0.78;
      const rad = 3.5 + rnd() * 7.5;
      if (rnd() > 0.22) {
        const shade = rnd();
        const red = Math.floor(172 + shade * 62);
        const green = Math.floor(108 + shade * 58);
        const blue = Math.floor(118 + shade * 52);
        ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${0.84 + rnd() * 0.16})`;
      } else {
        ctx.fillStyle = `rgba(${48 + Math.floor(rnd() * 30)}, ${64 + Math.floor(rnd() * 28)}, ${42 + Math.floor(rnd() * 18)}, 0.92)`;
      }
      ctx.beginPath();
      ctx.ellipse(px, py, rad, rad * (0.65 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 246, 218, 1.0)');
    grad.addColorStop(0.2, 'rgba(255, 198, 120, 0.78)');
    grad.addColorStop(0.55, 'rgba(232, 126, 62, 0.22)');
    grad.addColorStop(1, 'rgba(232, 126, 62, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWakeRingTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, 'rgba(255, 242, 224, 0)');
    grad.addColorStop(0.45, 'rgba(255, 242, 224, 0.38)');
    grad.addColorStop(0.68, 'rgba(235, 228, 216, 0.12)');
    grad.addColorStop(1, 'rgba(235, 228, 216, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(5, 9, 16, 0.65)');
    grad.addColorStop(0.55, 'rgba(5, 9, 16, 0.25)');
    grad.addColorStop(1, 'rgba(5, 9, 16, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}
