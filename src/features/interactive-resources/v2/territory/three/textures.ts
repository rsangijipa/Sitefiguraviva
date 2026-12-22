import * as THREE from 'three';
import { TRAY_HALF_D, TRAY_HALF_W } from '../state/territoryLogic';

export interface ProceduralTextureLibrary {
  tableWoodColor: THREE.CanvasTexture;
  tableWoodBump: THREE.CanvasTexture;
  tableWoodRough: THREE.CanvasTexture;
  figureWoodColor: THREE.CanvasTexture;
  figureWoodBump: THREE.CanvasTexture;
  sandColor: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  sandRough: THREE.CanvasTexture;
  stoneColor: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  mossColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random helper so procedural textures look consistent
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, y: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function createWoodSet(
  size: number,
  maxAnisotropy: number,
  baseRGB: [number, number, number],
  darkRGB: [number, number, number],
  repeatX = 1,
  repeatY = 1,
) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    // Plank seam subtle tone variation every 1/5th height
    const plankIdx = Math.floor(ny * 5);
    const plankShade = ((plankIdx * 17) % 5) * 0.025 - 0.04;
    const plankLine = Math.abs((ny * 5) % 1) < 0.008 ? 0.35 : 0;

    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Seamless periodic X coordinate so RepeatWrapping never shows a vertical seam
      const px = Math.sin(nx * Math.PI * 2) * 0.5 + 0.5;
      const pz = Math.cos(nx * Math.PI * 2) * 0.5 + 0.5;
      const warp = fbm(px * 3.2 + plankIdx * 1.7, ny * 6.5 + pz * 1.1, 3) * 0.22;
      const grainPhase = ny * 38 + warp * 12 + Math.sin(nx * Math.PI * 2) * 0.35;
      const ring = 0.5 + 0.5 * Math.sin(grainPhase * 3.14159);
      const fiber = hash2(x * 0.28, y * 1.6) * 0.14;
      const t = Math.min(1, Math.max(0, Math.pow(ring, 1.9) * 0.68 + fiber + plankShade + plankLine));

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(baseRGB[0] * (1 - t) + darkRGB[0] * t);
      cImg.data[idx + 1] = Math.round(baseRGB[1] * (1 - t) + darkRGB[1] * t);
      cImg.data[idx + 2] = Math.round(baseRGB[2] * (1 - t) + darkRGB[2] * t);
      cImg.data[idx + 3] = 255;

      const bumpVal = Math.round(140 - t * 80 + (fiber - 0.07) * 85);
      bImg.data[idx] = bumpVal;
      bImg.data[idx + 1] = bumpVal;
      bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;

      const roughVal = Math.round(125 + t * 75);
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(repeatX, repeatY);
  colorTex.anisotropy = maxAnisotropy;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(repeatX, repeatY);
  bumpTex.anisotropy = maxAnisotropy;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(repeatX, repeatY);
  roughTex.anisotropy = maxAnisotropy;

  return { colorTex, bumpTex, roughTex };
}

function createSandSet(maxAnisotropy: number) {
  // 2K width x ~1.4K height matching the tray aspect ratio
  const w = 1536;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);

  // Concentric raked zen ripples around focal spots + stream bed
  const rippleCenters = [
    { x: -1.15, z: -0.95, radius: 2.0 },
    { x: -2.65, z: 0.88, radius: 1.4 },
    { x: 0.72, z: -1.95, radius: 1.3 },
    { x: 2.95, z: -1.15, radius: 1.6 },
  ];

  for (let py = 0; py < h; py++) {
    const v = py / (h - 1);
    const z = (v - 0.5) * 2 * TRAY_HALF_D;
    for (let px = 0; px < w; px++) {
      const u = px / (w - 1);
      const x = (u - 0.5) * 2 * TRAY_HALF_W;

      // River channel (matching territoryLogic.ts sandHeightAt)
      const riverCenterZ = 1.25 - 0.24 * x + Math.sin(x * 0.65) * 0.35;
      const distRiver = Math.abs(z - riverCenterZ);
      const riverNoise = (fbm(x * 2.3 + 5, z * 2.3 + 2, 3) - 0.5) * 0.22;
      const riverMask = Math.max(0, Math.min(1, 1 - (distRiver + riverNoise - 0.38) / 0.28));

      // Fine sand grain + soft macro tone variation
      const grain = hash2(px, py);
      const macro = fbm(u * 9, v * 6, 3);

      // Raked zen grooves
      let rake = 0;
      for (let i = 0; i < rippleCenters.length; i++) {
        const rc = rippleCenters[i];
        const d = Math.hypot(x - rc.x, z - rc.z);
        if (d < rc.radius && d > 0.28) {
          const fade = Math.sin(((rc.radius - d) / (rc.radius - 0.28)) * Math.PI * 0.5);
          rake += Math.sin(d * 28.0) * 0.55 * fade;
        }
      }
      // Subtle horizontal flowing rake across open sand
      const flowWave = Math.sin((z + Math.sin(x * 0.6) * 0.25) * 20.0) * 0.22 * (1 - riverMask);
      const combinedRake = (rake + flowWave) * (1 - riverMask * 0.85);

      // Warm fine pale sand base
      const sandR = 224 + (macro - 0.5) * 14 + (grain - 0.5) * 16 + combinedRake * 7;
      const sandG = 211 + (macro - 0.5) * 14 + (grain - 0.5) * 15 + combinedRake * 6;
      const sandB = 188 + (macro - 0.5) * 12 + (grain - 0.5) * 14 + combinedRake * 5;

      // Mineral slate-blue river sand (like reference image)
      const rivR = 86 + (macro - 0.5) * 20 + (grain - 0.5) * 14;
      const rivG = 122 + (macro - 0.5) * 22 + (grain - 0.5) * 14;
      const rivB = 148 + (macro - 0.5) * 22 + (grain - 0.5) * 16;

      const idx = (py * w + px) * 4;
      cImg.data[idx] = Math.min(255, Math.max(0, Math.round(sandR * (1 - riverMask) + rivR * riverMask)));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(sandG * (1 - riverMask) + rivG * riverMask)));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(sandB * (1 - riverMask) + rivB * riverMask)));
      cImg.data[idx + 3] = 255;

      const bump = Math.min(255, Math.max(0, Math.round(128 + combinedRake * 46 + (grain - 0.5) * 38)));
      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;

      const rough = Math.min(255, Math.max(0, Math.round(225 - riverMask * 25 + (grain - 0.5) * 22)));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = maxAnisotropy;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = maxAnisotropy;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = maxAnisotropy;

  return { colorTex, bumpTex, roughTex };
}

function createStoneSet(maxAnisotropy: number) {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / 36, y / 36, 4);
      const speck = hash2(x, y);
      const val = Math.round(135 + (n - 0.5) * 55 + (speck > 0.92 ? -40 : speck < 0.08 ? 30 : 0));
      const idx = (y * size + x) * 4;
      cImg.data[idx] = val;
      cImg.data[idx + 1] = val - 2;
      cImg.data[idx + 2] = val - 6;
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(128 + (n - 0.5) * 90 + (speck - 0.5) * 35);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const stoneColor = new THREE.CanvasTexture(cCanvas);
  stoneColor.colorSpace = THREE.SRGBColorSpace;
  stoneColor.wrapS = THREE.RepeatWrapping;
  stoneColor.wrapT = THREE.RepeatWrapping;
  stoneColor.anisotropy = maxAnisotropy;

  const stoneBump = new THREE.CanvasTexture(bCanvas);
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.anisotropy = maxAnisotropy;

  return { stoneColor, stoneBump };
}

function createMossTexture(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / 18, y / 18, 4);
      const g = hash2(x, y);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(52 + n * 42 + (g - 0.5) * 24);
      img.data[idx + 1] = Math.round(78 + n * 48 + (g - 0.5) * 26);
      img.data[idx + 2] = Math.round(30 + n * 22 + (g - 0.5) * 14);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(22, 16, 10, 0.72)');
  grad.addColorStop(0.45, 'rgba(22, 16, 10, 0.35)');
  grad.addColorStop(1, 'rgba(22, 16, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureLibrary {
  const tableWood = createWoodSet(1024, maxAnisotropy, [175, 126, 76], [122, 78, 40], 1, 1);
  const figureWood = createWoodSet(512, maxAnisotropy, [242, 232, 218], [198, 178, 152], 1, 1);
  const sand = createSandSet(maxAnisotropy);
  const stone = createStoneSet(maxAnisotropy);
  const mossColor = createMossTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();

  const all: THREE.Texture[] = [
    tableWood.colorTex,
    tableWood.bumpTex,
    tableWood.roughTex,
    figureWood.colorTex,
    figureWood.bumpTex,
    figureWood.roughTex,
    sand.colorTex,
    sand.bumpTex,
    sand.roughTex,
    stone.stoneColor,
    stone.stoneBump,
    mossColor,
    contactShadow,
  ];

  return {
    tableWoodColor: tableWood.colorTex,
    tableWoodBump: tableWood.bumpTex,
    tableWoodRough: tableWood.roughTex,
    figureWoodColor: figureWood.colorTex,
    figureWoodBump: figureWood.bumpTex,
    sandColor: sand.colorTex,
    sandBump: sand.bumpTex,
    sandRough: sand.roughTex,
    stoneColor: stone.stoneColor,
    stoneBump: stone.stoneBump,
    mossColor,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
