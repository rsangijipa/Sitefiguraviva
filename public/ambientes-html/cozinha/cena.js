import * as THREE from './vendor/three.module.min.js';

const GRAPHICS_PROFILES = {
  leve: { maxDpr: 1, shadowSize: 512, steamCount: 8, bubbleCount: 5, fps: 30 },
  equilibrado: { maxDpr: 1.25, shadowSize: 768, steamCount: 14, bubbleCount: 9, fps: 45 },
  ultra: { maxDpr: 1.75, shadowSize: 1024, steamCount: 24, bubbleCount: 16, fps: 60 },
};

class KitchenAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.simmerGain = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    // Fervura suave contínua (ruído filtrado em banda baixa-média)
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 0.14;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.9;

    this.simmerGain = this.ctx.createGain();
    this.simmerGain.gain.value = this.enabled ? 0.14 : 0;

    noise.connect(filter);
    filter.connect(this.simmerGain);
    this.simmerGain.connect(this.ctx.destination);
    noise.start();
  }

  playChop() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Impacto seco da lâmina na tábua de madeira
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.045);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    // Crocância fibrosa do corte da cenoura
    const len = Math.floor(this.ctx.sampleRate * 0.045);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1850;
    hp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now);
  }

  playStir() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Movimento fluido do caldo
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      b0 = 0.92 * b0 + 0.08 * (Math.random() * 2 - 1);
      ch[i] = b0 * env * 0.45;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.linearRampToValueAtTime(620, now + 0.28);
    lp.frequency.linearRampToValueAtTime(380, now + 0.55);
    lp.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playHerbRustle() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.22;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    src.connect(hp);
    hp.connect(this.ctx.destination);
    src.start(now);
  }

  playChime(baseFreq = 523.25) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [baseFreq, baseFreq * 1.25, baseFreq * 1.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.2);
    });
  }

  toggle() {
    if (!window.AudioContext && !window.webkitAudioContext) return false;
    this.enabled = !this.enabled;
    if (this.enabled) this.init();
    if (this.simmerGain && this.ctx) {
      this.simmerGain.gain.setTargetAtTime(this.enabled ? 0.14 : 0, this.ctx.currentTime, 0.1);
    }
    return this.enabled;
  }
}


export function createKitchenScene(canvas, options, onAction, onUnavailable) {
  const appState = {
    ...options,
    cutsMade: 0,
    isChopping: false,
    isStirring: false,
    cameraTransitioning: false,
  };
  const audio = new KitchenAudioEngine();
  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Ruído determinístico leve para padrões orgânicos
  function hash2D(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy);
    const b = hash2D(ix + 1, iy);
    const c = hash2D(ix, iy + 1);
    const d = hash2D(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves = 4) {
    let v = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      v += amp * valueNoise(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  const PBRFactory = {
    // 2.1 Parede de Cerâmica Bordô com rejunte discreto e variação de esmalte
    createBurgundyTileMaps() {
      const size = 512;
      const cols = 4, rows = 4;
      const tileW = size / cols, tileH = size / rows;

      const colC = createCanvas(size, size);
      const colCtx = colC.getContext('2d');
      const bumpC = createCanvas(size, size);
      const bumpCtx = bumpC.getContext('2d');
      const roughC = createCanvas(size, size);
      const roughCtx = roughC.getContext('2d');

      // Rejunte base
      colCtx.fillStyle = '#280a12';
      colCtx.fillRect(0, 0, size, size);
      bumpCtx.fillStyle = '#181818';
      bumpCtx.fillRect(0, 0, size, size);
      roughCtx.fillStyle = '#e5e5e5';
      roughCtx.fillRect(0, 0, size, size);

      const grout = 4;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tileW + grout * 0.5;
          const y = r * tileH + grout * 0.5;
          const w = tileW - grout;
          const h = tileH - grout;

          const v = (hash2D(c * 7 + 3, r * 11 + 5) - 0.5) * 14;
          const grad = colCtx.createLinearGradient(x, y, x + w, y + h);
          grad.addColorStop(0, `rgb(${Math.round(92 + v)}, ${Math.round(22 + v * 0.3)}, ${Math.round(36 + v * 0.4)})`);
          grad.addColorStop(1, `rgb(${Math.round(68 + v)}, ${Math.round(14 + v * 0.2)}, ${Math.round(25 + v * 0.3)})`);
          colCtx.fillStyle = grad;
          colCtx.fillRect(x, y, w, h);

          // Sutil brilho nas bordas chanfradas do azulejo
          colCtx.strokeStyle = 'rgba(255, 190, 175, 0.08)';
          colCtx.lineWidth = 2;
          colCtx.strokeRect(x + 1, y + 1, w - 2, h - 2);

          // Bump elevado para o corpo do azulejo
          const bGrad = bumpCtx.createLinearGradient(x, y, x + w, y + h);
          bGrad.addColorStop(0, '#f2f2f2');
          bGrad.addColorStop(0.5, '#ffffff');
          bGrad.addColorStop(1, '#e6e6e6');
          bumpCtx.fillStyle = bGrad;
          bumpCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

          // Rugosidade baixa (esmalte cerâmico semi-brilho)
          const rg = Math.round(52 + hash2D(c, r) * 20);
          roughCtx.fillStyle = `rgb(${rg},${rg},${rg})`;
          roughCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }
      }

      const wrap = (canvas, isColor) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(5, 2.8);
        tex.anisotropy = 8;
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      return {
        map: wrap(colC, true),
        bumpMap: wrap(bumpC, false),
        roughnessMap: wrap(roughC, false)
      };
    },

    // 2.2 Pedra Natural / Quartzo Âmbar-Dourado para a Bancada Central
    createAmberQuartzMaps() {
      const size = 256;
      const colC = createCanvas(size, size);
      const colCtx = colC.getContext('2d');
      const roughC = createCanvas(size, size);
      const roughCtx = roughC.getContext('2d');
      const bumpC = createCanvas(size, size);
      const bumpCtx = bumpC.getContext('2d');

      const colImg = colCtx.createImageData(size, size);
      const roughImg = roughCtx.createImageData(size, size);
      const bumpImg = bumpCtx.createImageData(size, size);

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const nx = x / size * 5.0;
          const ny = y / size * 5.0;
          const n1 = fbm(nx, ny, 4);
          const vein = Math.pow(1.0 - Math.abs(Math.sin((nx * 1.6 + ny * 0.9 + n1 * 2.4) * Math.PI)), 6.0);
          const micro = hash2D(x * 0.7, y * 0.7) * 0.04;

          // Tom âmbar-dourado natural com veios suaves e profundidade mineral
          const r = Math.min(255, Math.round((234 + (n1 - 0.5) * 26 + vein * 18 - micro * 35)));
          const g = Math.min(255, Math.round((166 + (n1 - 0.5) * 24 + vein * 22 - micro * 30)));
          const b = Math.min(255, Math.round((34 + (n1 - 0.5) * 16 + vein * 26 - micro * 15)));

          const i = (y * size + x) * 4;
          colImg.data[i] = r;
          colImg.data[i + 1] = g;
          colImg.data[i + 2] = b;
          colImg.data[i + 3] = 255;

          const rg = Math.round(42 + n1 * 22 + vein * 15);
          roughImg.data[i] = roughImg.data[i + 1] = roughImg.data[i + 2] = rg;
          roughImg.data[i + 3] = 255;

          const bp = Math.round(128 + (n1 - 0.5) * 32 - vein * 18);
          bumpImg.data[i] = bumpImg.data[i + 1] = bumpImg.data[i + 2] = bp;
          bumpImg.data[i + 3] = 255;
        }
      }

      colCtx.putImageData(colImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);
      bumpCtx.putImageData(bumpImg, 0, 0);

      const wrap = (canvas, isColor) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2.2, 1.1);
        tex.anisotropy = 8;
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      return {
        map: wrap(colC, true),
        roughnessMap: wrap(roughC, false),
        bumpMap: wrap(bumpC, false)
      };
    },

    // 2.3 Madeira Natural (Tábua de Corte, Prateleira e Utensílios)
    createWoodMaps(baseHex = [156, 92, 48], addKnifeMarks = false) {
      const size = 256;
      const colC = createCanvas(size, size);
      const colCtx = colC.getContext('2d');
      const bumpC = createCanvas(size, size);
      const bumpCtx = bumpC.getContext('2d');
      const roughC = createCanvas(size, size);
      const roughCtx = roughC.getContext('2d');

      const colImg = colCtx.createImageData(size, size);
      const bumpImg = bumpCtx.createImageData(size, size);
      const roughImg = roughCtx.createImageData(size, size);

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const nx = x / size * 2.2;
          const ny = y / size * 18.0;
          const warp = fbm(nx * 1.5, ny * 0.12, 3) * 2.4;
          const ring = Math.sin((ny + warp * 4.5) * 1.4) * 0.5 + 0.5;
          const fine = fbm(nx * 12.0, ny * 2.0, 2);
          const grain = ring * 0.65 + fine * 0.35;

          const idx = (y * size + x) * 4;
          colImg.data[idx]     = Math.min(255, Math.max(0, Math.round(baseHex[0] * (0.72 + grain * 0.44))));
          colImg.data[idx + 1] = Math.min(255, Math.max(0, Math.round(baseHex[1] * (0.70 + grain * 0.44))));
          colImg.data[idx + 2] = Math.min(255, Math.max(0, Math.round(baseHex[2] * (0.68 + grain * 0.44))));
          colImg.data[idx + 3] = 255;

          const bp = Math.round(95 + grain * 110);
          bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bp;
          bumpImg.data[idx + 3] = 255;

          const rg = Math.round(135 + (1 - grain) * 65);
          roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = rg;
          roughImg.data[idx + 3] = 255;
        }
      }

      colCtx.putImageData(colImg, 0, 0);
      bumpCtx.putImageData(bumpImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);

      if (addKnifeMarks) {
        colCtx.strokeStyle = 'rgba(235, 195, 150, 0.14)';
        bumpCtx.strokeStyle = 'rgba(50, 50, 50, 0.38)';
        for (let m = 0; m < 28; m++) {
          const cx = size * (0.28 + hash2D(m, 1) * 0.44);
          const cy = size * (0.22 + hash2D(m, 2) * 0.56);
          const len = 24 + hash2D(m, 3) * 55;
          const ang = (hash2D(m, 4) - 0.5) * 0.35 + Math.PI / 2;
          colCtx.lineWidth = 1;
          colCtx.beginPath();
          colCtx.moveTo(cx - Math.cos(ang) * len * 0.5, cy - Math.sin(ang) * len * 0.5);
          colCtx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
          colCtx.stroke();

          bumpCtx.lineWidth = 1.2;
          bumpCtx.beginPath();
          bumpCtx.moveTo(cx - Math.cos(ang) * len * 0.5, cy - Math.sin(ang) * len * 0.5);
          bumpCtx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
          bumpCtx.stroke();
        }
      }

      const wrap = (canvas, isColor) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 8;
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      return {
        map: wrap(colC, true),
        bumpMap: wrap(bumpC, false),
        roughnessMap: wrap(roughC, false)
      };
    },

    // 2.4 Cobre Escovado para a Panela
    createCopperMaps() {
      const size = 256;
      const roughC = createCanvas(size, size);
      const rCtx = roughC.getContext('2d');
      const bumpC = createCanvas(size, size);
      const bCtx = bumpC.getContext('2d');

      rCtx.fillStyle = '#3a3a3a';
      rCtx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);

      for (let y = 0; y < size; y++) {
        const v = Math.round(44 + hash2D(y, 13) * 28);
        rCtx.fillStyle = `rgb(${v},${v},${v})`;
        rCtx.fillRect(0, y, size, 1);

        const bv = Math.round(118 + hash2D(y, 29) * 20);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(0, y, size, 1);
      }

      const rTex = new THREE.CanvasTexture(roughC);
      rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping;
      const bTex = new THREE.CanvasTexture(bumpC);
      bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping;
      return { roughnessMap: rTex, bumpMap: bTex };
    },

    // 2.5 Casca Orgânica da Cenoura & Interior Úmido da Rodela
    createCarrotMaps() {
      const size = 256;
      const skinC = createCanvas(size, size);
      const sCtx = skinC.getContext('2d');
      const bumpC = createCanvas(size, size);
      const bCtx = bumpC.getContext('2d');

      const grad = sCtx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#c84b0c');
      grad.addColorStop(0.15, '#ea580c');
      grad.addColorStop(0.7, '#f97316');
      grad.addColorStop(1, '#d9570f');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, size, size);

      bCtx.fillStyle = '#909090';
      bCtx.fillRect(0, 0, size, size);

      // Sulcos transversais (lenticelas) naturais da cenoura
      for (let i = 0; i < 85; i++) {
        const x = hash2D(i, 1) * size;
        const y = hash2D(i, 2) * size;
        const w = 14 + hash2D(i, 3) * 34;
        sCtx.fillStyle = 'rgba(130, 42, 8, 0.35)';
        sCtx.fillRect(x, y, w, 2);
        bCtx.fillStyle = 'rgba(40, 40, 40, 0.65)';
        bCtx.fillRect(x, y, w, 2.5);
      }

      // Interior da rodela cortada (núcleo mais claro, anéis radiais, brilho úmido)
      const sliceC = createCanvas(256, 256);
      const slCtx = sliceC.getContext('2d');
      const cx = 128, cy = 128;
      const rg = slCtx.createRadialGradient(cx, cy, 8, cx, cy, 126);
      rg.addColorStop(0, '#fed7aa');
      rg.addColorStop(0.32, '#fdba74');
      rg.addColorStop(0.45, '#fb923c');
      rg.addColorStop(0.75, '#f97316');
      rg.addColorStop(0.95, '#ea580c');
      rg.addColorStop(1, '#c2410c');
      slCtx.fillStyle = rg;
      slCtx.fillRect(0, 0, 256, 256);

      // Raios sutis do xilema
      slCtx.strokeStyle = 'rgba(255, 245, 230, 0.22)';
      slCtx.lineWidth = 1.5;
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        slCtx.beginPath();
        slCtx.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14);
        slCtx.lineTo(cx + Math.cos(ang) * 95, cy + Math.sin(ang) * 95);
        slCtx.stroke();
      }

      const skinMap = new THREE.CanvasTexture(skinC);
      skinMap.colorSpace = THREE.SRGBColorSpace;
      const skinBump = new THREE.CanvasTexture(bumpC);
      const sliceMap = new THREE.CanvasTexture(sliceC);
      sliceMap.colorSpace = THREE.SRGBColorSpace;

      return { skinMap, skinBump, sliceMap };
    },

    // 2.6 Piso Porcelanato Escuro com Juntas Discretas
    createFloorMaps() {
      const size = 512;
      const colC = createCanvas(size, size);
      const ctx = colC.getContext('2d');
      ctx.fillStyle = '#1d1015';
      ctx.fillRect(0, 0, size, size);

      const cells = 2;
      const step = size / cells;
      for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
          const v = (hash2D(c, r) - 0.5) * 8;
          ctx.fillStyle = `rgb(${Math.round(44 + v)}, ${Math.round(24 + v * 0.5)}, ${Math.round(30 + v * 0.6)})`;
          ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      const tex = new THREE.CanvasTexture(colC);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    },

    // 2.7 Quadro Botânico Minimalista (referência do mockup)
    createBotanicalArtTexture() {
      const c = createCanvas(256, 320);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f6efe4';
      ctx.fillRect(0, 0, 256, 320);

      // Textura sutil de papel algodão
      ctx.fillStyle = 'rgba(180, 155, 125, 0.08)';
      for (let i = 0; i < 400; i++) {
        ctx.fillRect(hash2D(i, 1) * 256, hash2D(i, 2) * 320, 2, 2);
      }

      // Caule delicado
      ctx.strokeStyle = '#5c6b48';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128, 278);
      ctx.quadraticCurveTo(122, 175, 132, 65);
      ctx.stroke();

      // Folhas botânicas orgânicas
      const leaves = [
        [126, 225, -0.75, 38], [128, 210, 0.72, 36],
        [125, 172, -0.68, 42], [129, 158, 0.68, 40],
        [128, 122, -0.58, 34], [130, 112, 0.58, 32],
        [131, 74, 0.05, 28]
      ];
      leaves.forEach(([x, y, ang, len], idx) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = idx % 2 === 0 ? '#657a4c' : '#7a8f5e';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-len * 0.45, -len * 0.45, 0, -len);
        ctx.quadraticCurveTo(len * 0.45, -len * 0.45, 0, 0);
        ctx.fill();
        ctx.restore();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    },

    // 2.8 Paisagem Dourada Externa da Janela
    createWindowBackdropTexture() {
      const c = createCanvas(256, 384);
      const ctx = c.getContext('2d');
      const sky = ctx.createLinearGradient(0, 0, 0, 384);
      sky.addColorStop(0, '#fff7ed');
      sky.addColorStop(0.45, '#fde68a');
      sky.addColorStop(0.75, '#f59e0b');
      sky.addColorStop(1, '#b45309');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 384);

      // Folhagem desfocada banhada pelo sol
      const colors = ['rgba(217, 119, 6, 0.48)', 'rgba(180, 83, 9, 0.42)', 'rgba(251, 191, 36, 0.55)', 'rgba(120, 53, 15, 0.35)'];
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(hash2D(i, 7) * 256, 90 + hash2D(i, 9) * 290, 22 + hash2D(i, 11) * 34, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    },

    // 2.9 Sombra de Contato Suave (Contact Shadow radial)
    createContactShadowTexture() {
      const c = createCanvas(128, 128);
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0, 'rgba(18, 6, 8, 0.56)');
      g.addColorStop(0.55, 'rgba(18, 6, 8, 0.24)');
      g.addColorStop(1, 'rgba(18, 6, 8, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }
  };

  /* ==========================================================
   * 3. INICIALIZAÇÃO WEBGL, RENDERER & ENVIRONMENT MAP (PMREM)
   * ========================================================== */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'default'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GRAPHICS_PROFILES[appState.quality].maxDpr));


  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x280c14);
  scene.fog = new THREE.FogExp2(0x280c14, 0.042);

  // Environment Map arquitetônico procedural para reflexos reais em cobre, vidro, cerâmica e quartzo
  function buildArchitecturalEnvMap() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x3a141e);

    // Janela solar quente à esquerda
    const winLightPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5, side: THREE.DoubleSide })
    );
    winLightPanel.position.set(-7, 2.5, 0);
    winLightPanel.rotation.y = Math.PI / 2;
    envScene.add(winLightPanel);

    // Faixa LED quente sob prateleira ao fundo
    const ledPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 0.7),
      new THREE.MeshBasicMaterial({ color: 0xffb347, side: THREE.DoubleSide })
    );
    ledPanel.position.set(0, 2.4, -5);
    envScene.add(ledPanel);

    // Luminária âmbar à direita
    const lampOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff9a2e })
    );
    lampOrb.position.set(4.5, 1.5, -3.5);
    envScene.add(lampOrb);

    // Softbox quente superior (luminárias pendentes)
    const topPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 3),
      new THREE.MeshBasicMaterial({ color: 0xfff3de, side: THREE.DoubleSide })
    );
    topPanel.position.set(0, 6, 1.5);
    topPanel.rotation.x = Math.PI / 2;
    envScene.add(topPanel);

    const rt = pmrem.fromScene(envScene, 0.04);
    envScene.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    pmrem.dispose();
    return rt;
  }

  const environment = buildArchitecturalEnvMap();
  scene.environment = environment.texture;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.08, 45);
  camera.position.set(0.0, 2.15, 3.05);

  // Controle orbital nativo com fallback 100% autocontido (mouse + toque + zoom + limites)
  class SmoothOrbitControls {
    constructor(cam, dom) {
      this.camera = cam;
      this.dom = dom;
      this.target = new THREE.Vector3(0, 1.18, -0.05);
      this.minDistance = 1.05;
      this.maxDistance = 6.2;
      this.minPolarAngle = 0.28;
      this.maxPolarAngle = Math.PI / 2 - 0.06;
      this.minAzimuthAngle = -Math.PI * 0.42;
      this.maxAzimuthAngle = Math.PI * 0.42;
      this.dampingFactor = 0.08;
      this._listeners = {};
      this._dragging = false;
      this._lastX = 0;
      this._lastY = 0;
      this._pinchDist = 0;
      this._spherical = new THREE.Spherical();
      this._sphericalDelta = new THREE.Spherical(0, 0, 0);
      this._offset = new THREE.Vector3();
      this._syncFromCamera();

      dom.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        this._dragging = true;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
        this._emit('start');
      });
      window.addEventListener('pointermove', (e) => {
        if (!this._dragging || !e.isPrimary) return;
        const dx = e.clientX - this._lastX;
        const dy = e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;
        this._sphericalDelta.theta -= dx * 0.0055;
        this._sphericalDelta.phi -= dy * 0.0045;
      });
      window.addEventListener('pointerup', () => { this._dragging = false; });
      window.addEventListener('pointercancel', () => { this._dragging = false; });
      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        this._emit('start');
        this.zoom(1 + Math.sign(e.deltaY) * 0.08);
      }, { passive: false });
      dom.addEventListener('touchstart', (e) => {
        if (e.touches.length === 2) {
          this._dragging = false;
          this._pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });
      dom.addEventListener('touchmove', (e) => {
        if (e.touches.length === 2 && this._pinchDist > 0) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const ratio = this._pinchDist / Math.max(dist, 1);
          this._pinchDist = dist;
          this.zoom(ratio);
        }
      }, { passive: true });
    }
    zoom(ratio) {
      this._offset.copy(this.camera.position).sub(this.target);
      this._offset.setLength(THREE.MathUtils.clamp(this._offset.length() * ratio, this.minDistance, this.maxDistance));
      this.camera.position.copy(this.target).add(this._offset);
    }
    addEventListener(evt, fn) { (this._listeners[evt] = this._listeners[evt] || []).push(fn); }
    _emit(evt) { (this._listeners[evt] || []).forEach((fn) => fn()); }
    _syncFromCamera() {
      this._offset.copy(this.camera.position).sub(this.target);
      this._spherical.setFromVector3(this._offset);
    }
    update() {
      this._syncFromCamera();
      this._spherical.theta = THREE.MathUtils.clamp(
        this._spherical.theta + this._sphericalDelta.theta,
        this.minAzimuthAngle, this.maxAzimuthAngle
      );
      this._spherical.phi = THREE.MathUtils.clamp(
        this._spherical.phi + this._sphericalDelta.phi,
        this.minPolarAngle, this.maxPolarAngle
      );
      this._spherical.radius = THREE.MathUtils.clamp(
        this._spherical.radius, this.minDistance, this.maxDistance
      );
      this._sphericalDelta.theta *= (1 - this.dampingFactor * 2.5);
      this._sphericalDelta.phi *= (1 - this.dampingFactor * 2.5);
      this._offset.setFromSpherical(this._spherical);
      this.camera.position.copy(this.target).add(this._offset);
      this.camera.lookAt(this.target);
    }
  }

  const controls = new SmoothOrbitControls(camera, canvas);
  controls.dampingFactor = 0.06;
  controls.minDistance = 1.05;
  controls.maxDistance = 6.2;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minAzimuthAngle = -Math.PI * 0.42;
  controls.maxAzimuthAngle = Math.PI * 0.42;
  controls.target.set(0, 1.18, -0.05);
  controls.update();

  /* ==========================================================
   * 4. MATERIAIS PBR FOTORREALISTAS
   * ========================================================== */
  const tileMaps = PBRFactory.createBurgundyTileMaps();
  const quartzMaps = PBRFactory.createAmberQuartzMaps();
  const woodBoardMaps = PBRFactory.createWoodMaps([152, 86, 44], true);
  const woodShelfMaps = PBRFactory.createWoodMaps([172, 108, 58], false);
  const copperMaps = PBRFactory.createCopperMaps();
  const carrotMaps = PBRFactory.createCarrotMaps();
  const contactShadowTex = PBRFactory.createContactShadowTexture();

  const materials = {
    tileWall: new THREE.MeshStandardMaterial({
      map: tileMaps.map,
      bumpMap: tileMaps.bumpMap,
      bumpScale: 0.015,
      roughnessMap: tileMaps.roughnessMap,
      roughness: 0.32,
      metalness: 0.06,
      envMapIntensity: 0.9
    }),
    burgundyPlaster: new THREE.MeshStandardMaterial({
      color: 0x451220,
      roughness: 0.82,
      metalness: 0.02
    }),
    floor: new THREE.MeshStandardMaterial({
      map: PBRFactory.createFloorMaps(),
      roughness: 0.58,
      metalness: 0.08
    }),
    quartzTop: new THREE.MeshPhysicalMaterial({
      map: quartzMaps.map,
      bumpMap: quartzMaps.bumpMap,
      bumpScale: 0.004,
      roughnessMap: quartzMaps.roughnessMap,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.05
    }),
    cabinetBurgundy: new THREE.MeshStandardMaterial({
      color: 0x3b101b,
      roughness: 0.52,
      metalness: 0.08
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd99b42,
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.15
    }),
    woodBoard: new THREE.MeshStandardMaterial({
      map: woodBoardMaps.map,
      bumpMap: woodBoardMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: woodBoardMaps.roughnessMap,
      roughness: 0.62,
      metalness: 0.02
    }),
    woodShelf: new THREE.MeshStandardMaterial({
      map: woodShelfMaps.map,
      bumpMap: woodShelfMaps.bumpMap,
      bumpScale: 0.007,
      roughnessMap: woodShelfMaps.roughnessMap,
      roughness: 0.52,
      metalness: 0.02
    }),
    copperPot: new THREE.MeshStandardMaterial({
      color: 0xe26820,
      roughnessMap: copperMaps.roughnessMap,
      bumpMap: copperMaps.bumpMap,
      bumpScale: 0.003,
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.35
    }),
    steelHandle: new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.18,
      metalness: 0.96,
      envMapIntensity: 1.25
    }),
    ceramicTurquoise: new THREE.MeshPhysicalMaterial({
      color: 0x22b5c4,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.1
    }),
    ceramicCream: new THREE.MeshPhysicalMaterial({
      color: 0xf5efe6,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xc8643a,
      roughness: 0.82,
      metalness: 0.02
    }),
    carrotSkin: new THREE.MeshStandardMaterial({
      map: carrotMaps.skinMap,
      bumpMap: carrotMaps.skinBump,
      bumpScale: 0.012,
      roughness: 0.56,
      metalness: 0.0
    }),
    carrotInterior: new THREE.MeshPhysicalMaterial({
      map: carrotMaps.sliceMap,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      metalness: 0.0
    }),
    tomatoSkin: new THREE.MeshPhysicalMaterial({
      color: 0xd9261c,
      roughness: 0.22,
      metalness: 0.0,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1
    }),
    herbLeaf: new THREE.MeshStandardMaterial({
      color: 0x3b8c2a,
      roughness: 0.55,
      metalness: 0.02,
      side: THREE.DoubleSide
    }),
    vineLeaf: new THREE.MeshStandardMaterial({
      color: 0x458b2c,
      roughness: 0.42,
      metalness: 0.02,
      side: THREE.DoubleSide
    }),
    cooktopGlass: new THREE.MeshPhysicalMaterial({
      color: 0x100d10,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.3
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.72,
      metalness: 0.55
    }),
    glassJar: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    })
  };

  /* ==========================================================
   * 5. ILUMINAÇÃO ARQUITETÔNICA E CINEMATOGRÁFICA
   * ========================================================== */
  // Luz hemisférica quente (céu âmbar / rebote bordô)
  const hemiLight = new THREE.HemisphereLight(0xffe9c7, 0x3b111c, 0.85);
  scene.add(hemiLight);

  // Luz solar natural vindo da janela lateral esquerda
  const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.8);
  sunLight.position.set(-4.6, 3.6, 1.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(GRAPHICS_PROFILES[appState.quality].shadowSize, GRAPHICS_PROFILES[appState.quality].shadowSize);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 14;
  sunLight.shadow.camera.left = -3.4;
  sunLight.shadow.camera.right = 3.4;
  sunLight.shadow.camera.top = 3.2;
  sunLight.shadow.camera.bottom = -1.8;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  // Luz quente superior sobre a bancada central (3000K)
  const islandSpot = new THREE.SpotLight(0xffe0b2, 4.2, 8.5, Math.PI / 2.7, 0.65, 1.4);
  islandSpot.position.set(0.1, 3.55, 0.55);
  islandSpot.target.position.set(0.05, 1.0, 0);
  islandSpot.castShadow = true;
  islandSpot.shadow.mapSize.set(512, 512);
  islandSpot.shadow.bias = -0.0006;
  scene.add(islandSpot);
  scene.add(islandSpot.target);

  // Luz indireta quente sob a prateleira suspensa (2800K)
  const shelfLedLight = new THREE.PointLight(0xffb454, 2.6, 4.8, 1.6);
  shelfLedLight.position.set(0, 2.12, -1.62);
  scene.add(shelfLedLight);

  // Luz quente da luminária de mesa âmbar (fundo direito, 2700K)
  const tableLampLight = new THREE.PointLight(0xff9436, 2.8, 4.2, 1.7);
  tableLampLight.position.set(1.78, 1.56, -1.58);
  scene.add(tableLampLight);

  // Luz sutil da chama azul sob a panela
  const flameLight = new THREE.PointLight(0x38bdf8, 0.85, 1.2, 2.0);
  flameLight.position.set(0.84, 1.13, 0.0);
  scene.add(flameLight);

  /* ==========================================================
   * 6. FUNÇÕES AUXILIARES DE GEOMETRIA CHANFRADA
   * ========================================================== */
  function createRoundedSlab(width, height, depth, radius = 0.03) {
    const shape = new THREE.Shape();
    const hw = width / 2 - radius;
    const hd = depth / 2 - radius;
    shape.moveTo(-hw, -depth / 2);
    shape.lineTo(hw, -depth / 2);
    shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -hd);
    shape.lineTo(width / 2, hd);
    shape.quadraticCurveTo(width / 2, depth / 2, hw, depth / 2);
    shape.lineTo(-hw, depth / 2);
    shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, hd);
    shape.lineTo(-width / 2, -hd);
    shape.quadraticCurveTo(-width / 2, -depth / 2, -hw, -depth / 2);

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: Math.min(radius * 0.45, 0.014),
      bevelSize: Math.min(radius * 0.45, 0.014),
      bevelSegments: 3,
      curveSegments: 8
    });
    extrude.rotateX(-Math.PI / 2);
    extrude.center();
    return extrude;
  }

  function addContactShadow(parent, w, d, x, y, z, opacity = 0.75) {
    const mat = materials.contactShadow.clone();
    mat.opacity = opacity;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  /* ==========================================================
   * 7. CONSTRUÇÃO ARQUITETÔNICA DA COZINHA
   * ========================================================== */
  const kitchenRoot = new THREE.Group();
  scene.add(kitchenRoot);

  // Piso
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 8), materials.floor);
  floorMesh.position.set(0, -0.08, 0.4);
  floorMesh.receiveShadow = true;
  kitchenRoot.add(floorMesh);

  // Parede de fundo com revestimento cerâmico bordô
  const backTileWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.2), materials.tileWall);
  backTileWall.position.set(0, 2.1, -2.05);
  backTileWall.receiveShadow = true;
  kitchenRoot.add(backTileWall);

  // Parede lateral esquerda com janela natural
  const leftWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 6.2), materials.burgundyPlaster);
  leftWallLower.position.set(-3.3, 0.575, 0.3);
  leftWallLower.receiveShadow = true;
  kitchenRoot.add(leftWallLower);

  const leftWallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 6.2), materials.burgundyPlaster);
  leftWallUpper.position.set(-3.3, 3.45, 0.3);
  kitchenRoot.add(leftWallUpper);

  const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 1.65), materials.burgundyPlaster);
  leftWallBack.position.set(-3.3, 1.98, -1.9);
  kitchenRoot.add(leftWallBack);

  const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, 2.7), materials.burgundyPlaster);
  leftWallFront.position.set(-3.3, 1.98, 2.05);
  kitchenRoot.add(leftWallFront);

  // Moldura da janela lateral e paisagem dourada externa
  const winGroup = new THREE.Group();
  winGroup.position.set(-3.26, 2.0, -0.2);
  const winBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.75),
    new THREE.MeshBasicMaterial({ map: PBRFactory.createWindowBackdropTexture() })
  );
  winBackdrop.rotation.y = Math.PI / 2;
  winBackdrop.position.x = -0.14;
  winGroup.add(winBackdrop);

  const frameMat = materials.woodShelf;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.88), frameMat);
  sill.position.set(0.02, -0.84, 0);
  winGroup.add(sill);
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 1.88), frameMat);
  topFrame.position.set(0, 0.84, 0);
  winGroup.add(topFrame);
  const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.68, 0.045), frameMat);
  winGroup.add(vMullion);
  const hMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 1.82), frameMat);
  hMullion.position.y = 0.08;
  winGroup.add(hMullion);
  kitchenRoot.add(winGroup);

  // Bancada traseira completa (armários + tampo âmbar + rodapé)
  const backCounterGroup = new THREE.Group();
  backCounterGroup.position.set(0, 0, -1.68);

  const backBase = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.94, 0.68), materials.cabinetBurgundy);
  backBase.position.y = 0.55;
  backBase.receiveShadow = true;
  backCounterGroup.add(backBase);

  const backPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.1, 0.6), new THREE.MeshStandardMaterial({ color: 0x22080f, roughness: 0.7 }));
  backPlinth.position.set(0, 0.05, -0.02);
  backCounterGroup.add(backPlinth);

  // Portas e puxadores da bancada traseira
  for (let i = -2; i <= 2; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.78, 0.03), materials.cabinetBurgundy);
    door.position.set(i * 1.06, 0.55, 0.345);
    backCounterGroup.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.035), materials.brass);
    handle.position.set(i * 1.06, 0.84, 0.37);
    backCounterGroup.add(handle);
  }

  const backTop = new THREE.Mesh(createRoundedSlab(5.9, 0.06, 0.74, 0.02), materials.quartzTop);
  backTop.position.set(0, 1.05, 0.02);
  backTop.receiveShadow = true;
  backCounterGroup.add(backTop);
  kitchenRoot.add(backCounterGroup);

  // Prateleira suspensa de madeira + barra LED quente embaixo
  const shelfMesh = new THREE.Mesh(createRoundedSlab(4.1, 0.065, 0.34, 0.015), materials.woodShelf);
  shelfMesh.position.set(0, 2.24, -1.86);
  shelfMesh.castShadow = true;
  shelfMesh.receiveShadow = true;
  kitchenRoot.add(shelfMesh);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.018, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xffd28a })
  );
  ledStrip.position.set(0, 2.198, -1.84);
  kitchenRoot.add(ledStrip);

  // Ilha Central (armários bordô com portas, rodapé, puxadores + tampo quartzo âmbar-dourado)
  const islandGroup = new THREE.Group();
  islandGroup.position.set(0, 0, 0);

  const islandPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.1, 1.18), new THREE.MeshStandardMaterial({ color: 0x1e070d, roughness: 0.75 }));
  islandPlinth.position.y = 0.05;
  islandGroup.add(islandPlinth);

  const islandBody = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.92, 1.28), materials.cabinetBurgundy);
  islandBody.position.y = 0.56;
  islandBody.castShadow = true;
  islandBody.receiveShadow = true;
  islandGroup.add(islandBody);

  // Portas chanfradas e puxadores de latão na frente da ilha
  for (let d = -1; d <= 1; d++) {
    const doorFrame = new THREE.Mesh(createRoundedSlab(0.88, 0.03, 0.78, 0.015), materials.cabinetBurgundy);
    doorFrame.rotation.x = Math.PI / 2;
    doorFrame.position.set(d * 0.94, 0.56, 0.65);
    islandGroup.add(doorFrame);

    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 10), materials.brass);
    pull.rotation.z = Math.PI / 2;
    pull.position.set(d * 0.94, 0.85, 0.685);
    islandGroup.add(pull);
  }

  // Tampo de Pedra Natural / Quartzo Âmbar-Dourado (espessura realista + bordas polidas)
  const islandTopY = 1.075;
  const islandTop = new THREE.Mesh(createRoundedSlab(3.26, 0.085, 1.46, 0.05), materials.quartzTop);
  islandTop.position.set(0, islandTopY, 0);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  islandGroup.add(islandTop);

  const counterSurfaceY = islandTopY + 0.048; // Altura exata da superfície de apoio
  kitchenRoot.add(islandGroup);

  /* ==========================================================
   * 8. DECORAÇÃO, TEMPEROS, PLANTAS E UTENSÍLIOS DA BANCADA TRASEIRA
   * ========================================================== */
  const interactiveObjects = []; // Objetos clicáveis via raycasting
  const swayElements = [];       // Folhas e plantas com movimento ambiental suave

  // 8.1 Frascos de Temperos com Conteúdo 3D Visível (InstancedMesh)
  const spiceConfigs = [
    { name: 'Cúrcuma dourada', x: -0.54, color: 0xeab308 },
    { name: 'Páprica defumada', x: -0.18, color: 0xdc2626 },
    { name: 'Orégano e ervas', x: 0.18, color: 0x4d7c0f },
    { name: 'Pimenta e cravo', x: 0.54, color: 0x573018 }
  ];

  spiceConfigs.forEach((sp) => {
    const jarGroup = new THREE.Group();
    jarGroup.position.set(sp.x, 2.28, -1.83);

    // Corpo de vidro
    const glassBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 20), materials.glassJar);
    glassBody.position.y = 0.095;
    jarGroup.add(glassBody);

    // Núcleo interno do tempero + grânulos 3D instanciados visíveis
    const coreMat = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.88 });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.135, 16), coreMat);
    core.position.y = 0.075;
    jarGroup.add(core);

    const granGeo = new THREE.DodecahedronGeometry(0.011, 0);
    const granInst = new THREE.InstancedMesh(granGeo, coreMat, 32);
    const dummy = new THREE.Object3D();
    for (let g = 0; g < 32; g++) {
      const ang = hash2D(g, sp.x * 10) * Math.PI * 2;
      const rad = 0.042 + hash2D(g, 2) * 0.014;
      dummy.position.set(Math.cos(ang) * rad, 0.02 + hash2D(g, 3) * 0.12, Math.sin(ang) * rad);
      dummy.rotation.set(g, g * 0.7, g * 0.4);
      dummy.scale.setScalar(0.75 + hash2D(g, 5) * 0.6);
      dummy.updateMatrix();
      granInst.setMatrixAt(g, dummy.matrix);
    }
    jarGroup.add(granInst);

    // Tampa de madeira/cortiça com borda arredondada
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.069, 0.042, 20), materials.woodShelf);
    lid.position.y = 0.195;
    lid.castShadow = true;
    jarGroup.add(lid);

    jarGroup.userData = {
      interactive: true,
      label: `Tempero: ${sp.name}`,
      action: 'spice',
      name: sp.name
    };
    interactiveObjects.push(jarGroup);
    kitchenRoot.add(jarGroup);
  });

  // 8.2 Plantas Pendentes Naturais (Jiboia / Hera nos vasos da prateleira)
  function createTrailingPlant(x, y, z, flipDir = 1) {
    const plantGroup = new THREE.Group();
    plantGroup.position.set(x, y, z);

    // Vaso de cerâmica/terracota
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 20), materials.terracotta);
    pot.position.y = 0.1;
    pot.castShadow = true;
    plantGroup.add(pot);

    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.145, 16), new THREE.MeshStandardMaterial({ color: 0x2b1b12, roughness: 0.95 }));
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.19;
    plantGroup.add(soil);

    // Forma de folha em coração orgânica
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(-0.045, 0.02, -0.05, 0.075, 0, 0.11);
    leafShape.bezierCurveTo(0.05, 0.075, 0.045, 0.02, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leafShape, 5);

    // Copa cheia + ramos pendentes
    for (let b = 0; b < 9; b++) {
      const branch = new THREE.Group();
      const ang = (b / 9) * Math.PI * 2;
      branch.position.set(Math.cos(ang) * 0.08, 0.19, Math.sin(ang) * 0.08);

      const isHanging = b < 5;
      const count = isHanging ? 10 : 5;
      for (let l = 0; l < count; l++) {
        const leaf = new THREE.Mesh(leafGeo, materials.vineLeaf);
        const t = l / count;
        if (isHanging) {
          leaf.position.set(
            Math.sin(t * 4 + b) * 0.06 + flipDir * t * 0.08,
            0.04 - t * 0.62,
            0.08 + t * 0.16
          );
          leaf.rotation.set(0.6 + t * 0.5, ang + Math.sin(l) * 0.8, (l % 2 === 0 ? 0.4 : -0.4));
        } else {
          leaf.position.set(Math.cos(ang) * t * 0.22, 0.06 + Math.sin(t * Math.PI) * 0.14, Math.sin(ang) * t * 0.2);
          leaf.rotation.set(-0.4 + t * 0.6, ang, 0.2);
        }
        leaf.scale.setScalar(0.75 + hash2D(b, l) * 0.55);
        leaf.castShadow = true;
        branch.add(leaf);
      }
      plantGroup.add(branch);
      swayElements.push({ obj: branch, phase: b * 0.9, amp: 0.022 });
    }

    kitchenRoot.add(plantGroup);
  }

  createTrailingPlant(-1.45, 2.28, -1.83, 1);
  createTrailingPlant(1.45, 2.28, -1.83, -1);

  // 8.3 Pote Cerâmico com Utensílios de Madeira (bancada traseira esquerda)
  const crockGroup = new THREE.Group();
  crockGroup.position.set(-1.35, 1.09, -1.55);
  const crock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 22), materials.ceramicCream);
  crock.position.y = 0.12;
  crock.castShadow = true;
  crockGroup.add(crock);

  for (let u = -1; u <= 1; u++) {
    const ut = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.34, 10), materials.woodShelf);
    stick.position.y = 0.26;
    ut.add(stick);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.1, 0.014), materials.woodShelf);
    head.position.y = 0.42;
    ut.add(head);
    ut.rotation.z = u * 0.19;
    ut.rotation.x = (u === 0 ? -0.1 : 0.06);
    crockGroup.add(ut);
  }
  kitchenRoot.add(crockGroup);

  // 8.4 Quadro Botânico na Bancada Traseira
  const artFrame = new THREE.Group();
  artFrame.position.set(-0.18, 1.38, -1.93);
  artFrame.rotation.x = -0.06;
  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.03), materials.woodShelf);
  frameBox.castShadow = true;
  artFrame.add(frameBox);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.35, 0.47),
    new THREE.MeshStandardMaterial({ map: PBRFactory.createBotanicalArtTexture(), roughness: 0.85 })
  );
  artCanvas.position.z = 0.016;
  artFrame.add(artCanvas);
  kitchenRoot.add(artFrame);

  // 8.5 Tábuas de Corte Apoiadas na Parede Traseira
  const leanBoardLarge = new THREE.Mesh(createRoundedSlab(0.32, 0.025, 0.5, 0.02), materials.woodBoard);
  leanBoardLarge.rotation.x = Math.PI / 2 - 0.14;
  leanBoardLarge.position.set(0.46, 1.34, -1.9);
  leanBoardLarge.castShadow = true;
  kitchenRoot.add(leanBoardLarge);

  const leanBoardSmall = new THREE.Mesh(createRoundedSlab(0.22, 0.022, 0.32, 0.015), materials.woodShelf);
  leanBoardSmall.rotation.x = Math.PI / 2 - 0.18;
  leanBoardSmall.position.set(0.24, 1.25, -1.84);
  leanBoardSmall.castShadow = true;
  kitchenRoot.add(leanBoardSmall);

  // 8.6 Luminária Âmbar Canelada (fundo direito)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.78, 1.09, -1.58);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 20), materials.brass);
  lampBase.position.y = 0.035;
  lampGroup.add(lampBase);

  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.65,
    roughness: 0.25,
    metalness: 0.05
  });
  const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), lampShadeMat);
  lampShade.scale.set(1.0, 1.28, 1.0);
  lampShade.position.y = 0.25;
  lampGroup.add(lampShade);
  kitchenRoot.add(lampGroup);

  /* ==========================================================
   * 9. OBJETOS PRINCIPAIS NA ILHA CENTRAL (ALTA DEFINIÇÃO)
   * ========================================================== */

  // --- 9.1 Tábua de Corte de Madeira + Cenoura Orgânica + Rodelas + Faca ---
  const prepStation = new THREE.Group();
  prepStation.position.set(-0.88, counterSurfaceY, 0.14);
  kitchenRoot.add(prepStation);

  addContactShadow(prepStation, 0.92, 0.62, 0, 0.002, 0, 0.72);

  const cuttingBoard = new THREE.Mesh(createRoundedSlab(0.76, 0.034, 0.48, 0.025), materials.woodBoard);
  cuttingBoard.position.y = 0.02;
  cuttingBoard.castShadow = true;
  cuttingBoard.receiveShadow = true;
  prepStation.add(cuttingBoard);

  // Cenoura Orgânica (LatheGeometry com curvatura/sulcos reais + folhagem verde)
  const carrotAssembly = new THREE.Group();
  carrotAssembly.position.set(-0.02, 0.074, 0.02);
  prepStation.add(carrotAssembly);

  function buildOrganicCarrotBody() {
    const pts = [];
    const segs = 22;
    const len = 0.34;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      let r;
      if (t < 0.08) {
        r = Math.sin((t / 0.08) * Math.PI * 0.5) * 0.044;
      } else {
        r = 0.045 * Math.pow(1 - (t - 0.08) / 0.92, 0.72);
        r += Math.sin(t * 28.0) * 0.0016; // Sulcos orgânicos sutis
      }
      pts.push(new THREE.Vector2(Math.max(0.002, r), t * len));
    }
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.rotateZ(-Math.PI / 2); // Alinha ao eixo X (base à esquerda, ponta à direita)
    geo.translate(-len * 0.48, 0, 0);

    // Leve deformação orgânica nos vértices para não parecer perfeitamente simétrica
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      pos.setY(i, y + Math.sin(x * 14.0) * 0.003);
      pos.setZ(i, z + Math.cos(x * 11.0 + y * 20.0) * 0.0025);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const carrotMesh = new THREE.Mesh(buildOrganicCarrotBody(), materials.carrotSkin);
  carrotMesh.castShadow = true;
  carrotMesh.receiveShadow = true;
  carrotAssembly.add(carrotMesh);

  // Folhagem verde detalhada da cenoura (ramos e folíolos finos)
  const carrotTopGroup = new THREE.Group();
  carrotTopGroup.position.set(-0.165, 0.005, 0);
  const frondLeafGeo = new THREE.ConeGeometry(0.012, 0.036, 4);
  for (let s = 0; s < 7; s++) {
    const stem = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.08, 0.035 + (s % 3) * 0.015, (s - 3) * 0.018),
      new THREE.Vector3(-0.19 - (s % 2) * 0.04, 0.02 + (s % 3) * 0.025, (s - 3) * 0.042)
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0032, 6, false), materials.herbLeaf);
    tube.castShadow = true;
    stem.add(tube);

    for (let f = 2; f <= 6; f++) {
      const pt = curve.getPoint(f / 6);
      for (const side of [-1, 1]) {
        const leaflet = new THREE.Mesh(frondLeafGeo, materials.herbLeaf);
        leaflet.position.copy(pt);
        leaflet.rotation.set(side * 0.8, 0, Math.PI / 2 + side * 0.45);
        leaflet.scale.set(0.8, 1.0, 0.3);
        stem.add(leaflet);
      }
    }
    carrotTopGroup.add(stem);
    swayElements.push({ obj: stem, phase: s * 0.7, amp: 0.03 });
  }
  carrotAssembly.add(carrotTopGroup);

  carrotAssembly.userData = {
    interactive: true,
    label: 'Cenoura Orgânica — Clique para cortar',
    action: 'cut'
  };
  interactiveObjects.push(carrotAssembly);

  // Rodelas 3D reais de cenoura (com física de queda e acomodação sobre a tábua)
  const carrotSlices = [];
  const activeFallingSlices = [];

  function createCarrotSliceMesh(radius = 0.032, thickness = 0.014) {
    const geo = new THREE.CylinderGeometry(radius, radius * 0.96, thickness, 22);
    // Materiais por grupo do cilindro: [lado=casca, topo=interior úmido, base=interior úmido]
    const mesh = new THREE.Mesh(geo, [
      materials.carrotSkin,
      materials.carrotInterior,
      materials.carrotInterior
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // 2 rodelas iniciais já sobre a tábua (como no mockup de referência)
  [
    { x: 0.19, y: 0.045, z: 0.07, r: 0.028, rx: 0, rz: 0.04 },
    { x: 0.24, y: 0.045, z: 0.02, r: 0.024, rx: 0.05, rz: -0.02 }
  ].forEach((cfg) => {
    const sl = createCarrotSliceMesh(cfg.r, 0.013);
    sl.position.set(cfg.x, cfg.y, cfg.z);
    sl.rotation.set(cfg.rx, Math.random() * Math.PI, cfg.rz);
    prepStation.add(sl);
  });

  // Faca de Cozinha 3D (lâmina de aço forjado + cabo de madeira com rebites)
  const knifeGroup = new THREE.Group();
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.24, 0.004);
  bladeShape.quadraticCurveTo(0.27, 0.012, 0.26, 0.044);
  bladeShape.lineTo(0, 0.046);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2 });
  bladeGeo.center();
  const bladeMesh = new THREE.Mesh(bladeGeo, materials.steelHandle);
  bladeMesh.position.set(0.13, 0, 0);
  bladeMesh.castShadow = true;
  knifeGroup.add(bladeMesh);

  const handleMesh = new THREE.Mesh(createRoundedSlab(0.13, 0.018, 0.028, 0.006), new THREE.MeshStandardMaterial({ color: 0x3b1e12, roughness: 0.65 }));
  handleMesh.position.set(-0.06, 0.006, 0);
  handleMesh.castShadow = true;
  knifeGroup.add(handleMesh);

  // Posição de repouso da faca na lateral traseira da tábua
  const knifeRestPos = new THREE.Vector3(-0.04, 0.052, -0.17);
  const knifeRestRot = new THREE.Euler(Math.PI / 2, 0, -0.08);
  knifeGroup.position.copy(knifeRestPos);
  knifeGroup.rotation.copy(knifeRestRot);
  prepStation.add(knifeGroup);

  // --- 9.2 Tigela de Cerâmica Turquesa com Tomates Orgânicos & Ervas Frescas ---
  const bowlStation = new THREE.Group();
  bowlStation.position.set(-0.04, counterSurfaceY, -0.02);
  kitchenRoot.add(bowlStation);

  addContactShadow(bowlStation, 0.52, 0.52, 0, 0.002, 0, 0.78);

  // Tigela com espessura real e interior côncavo (LatheGeometry)
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.175, 0.045),
    new THREE.Vector2(0.225, 0.13),
    new THREE.Vector2(0.24, 0.19),
    new THREE.Vector2(0.232, 0.198),
    new THREE.Vector2(0.222, 0.19),
    new THREE.Vector2(0.205, 0.125),
    new THREE.Vector2(0.155, 0.05),
    new THREE.Vector2(0.0, 0.022)
  ];
  const bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 36), materials.ceramicTurquoise);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  bowlStation.add(bowlMesh);

  // Função para construir Tomate Orgânico realista (sulcos suaves, cavidade do pedúnculo e cálice verde)
  function createOrganicTomato(radius = 0.068) {
    const tomGroup = new THREE.Group();
    const geo = new THREE.SphereGeometry(radius, 24, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const lobe = 1.0 + Math.sin(ang * 5.0) * 0.045;
      y *= 0.84; // Formato levemente achatado
      // Cavidade no topo próximo ao pedúnculo
      const rHoriz = Math.sqrt(x * x + z * z);
      if (y > 0 && rHoriz < radius * 0.45) {
        y -= (1 - rHoriz / (radius * 0.45)) * radius * 0.24;
      }
      pos.setXYZ(i, x * lobe, y, z * lobe);
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, materials.tomatoSkin);
    body.castShadow = true;
    body.receiveShadow = true;
    tomGroup.add(body);

    // Cálice verde de 5 pontas + cabinho
    const calyx = new THREE.Group();
    calyx.position.y = radius * 0.72;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.022, 6), materials.herbLeaf);
    stem.position.y = 0.01;
    calyx.add(stem);
    for (let p = 0; p < 5; p++) {
      const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.032, 4), materials.herbLeaf);
      const a = (p / 5) * Math.PI * 2;
      sepal.position.set(Math.cos(a) * 0.014, -0.002, Math.sin(a) * 0.014);
      sepal.rotation.set(0, -a, -Math.PI / 2.4);
      calyx.add(sepal);
    }
    tomGroup.add(calyx);
    return tomGroup;
  }

  const tomatoPositions = [
    { x: 0.06, y: 0.17, z: 0.04, r: 0.072, rx: 0.2, rz: -0.25 },
    { x: -0.055, y: 0.165, z: 0.055, r: 0.066, rx: -0.18, rz: 0.22 },
    { x: 0.02, y: 0.155, z: -0.06, r: 0.064, rx: 0.35, rz: 0.15 }
  ];
  const tomatoMeshes = [];
  tomatoPositions.forEach((tp) => {
    const tom = createOrganicTomato(tp.r);
    tom.position.set(tp.x, tp.y, tp.z);
    tom.rotation.set(tp.rx, Math.random() * Math.PI, tp.rz);
    bowlStation.add(tom);
    tomatoMeshes.push(tom);
  });

  // Ervas frescas (coentro / salsa) saindo organicamente do lado esquerdo da tigela
  const herbCluster = new THREE.Group();
  herbCluster.position.set(-0.08, 0.15, -0.02);
  const parsleyGeo = new THREE.CircleGeometry(0.024, 6);
  for (let h = 0; h < 14; h++) {
    const sprig = new THREE.Group();
    const a = (h / 14) * Math.PI * 1.4 - 0.4;
    const hCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 0.06 - 0.04, 0.08 + (h % 3) * 0.025, Math.sin(a) * 0.06),
      new THREE.Vector3(Math.cos(a) * 0.12 - 0.07, 0.12 + (h % 4) * 0.02, Math.sin(a) * 0.11)
    );
    const st = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 6, 0.0025, 5, false), materials.herbLeaf);
    sprig.add(st);
    for (let k = 1; k <= 3; k++) {
      const lf = new THREE.Mesh(parsleyGeo, materials.herbLeaf);
      lf.position.copy(hCurve.getPoint(k / 3));
      lf.rotation.set(hash2D(h, k) * 1.4, hash2D(k, h) * 3.1, 0.4);
      lf.scale.set(0.85, 1.1, 1);
      lf.castShadow = true;
      sprig.add(lf);
    }
    herbCluster.add(sprig);
    swayElements.push({ obj: sprig, phase: h * 0.5, amp: 0.026 });
  }
  bowlStation.add(herbCluster);

  bowlStation.userData = {
    interactive: true,
    label: 'Tomates & Ervas Frescas — Clique para interagir',
    action: 'bowl'
  };
  interactiveObjects.push(bowlStation);

  // --- 9.3 Fogão Embutido + Chama GLSL + Panela de Cobre + Sopa Dinâmica GLSL + Vapor ---
  const stoveStation = new THREE.Group();
  stoveStation.position.set(0.84, counterSurfaceY, 0.0);
  kitchenRoot.add(stoveStation);

  // Placa de vidro temperado preto embutida com moldura metálica
  const cooktopFrame = new THREE.Mesh(createRoundedSlab(0.84, 0.016, 0.72, 0.02), materials.steelHandle);
  cooktopFrame.position.y = 0.008;
  stoveStation.add(cooktopFrame);

  const cooktopGlass = new THREE.Mesh(createRoundedSlab(0.80, 0.014, 0.68, 0.015), materials.cooktopGlass);
  cooktopGlass.position.y = 0.014;
  cooktopGlass.receiveShadow = true;
  stoveStation.add(cooktopGlass);

  // Botões de controle do fogão (frente direita)
  for (let k = 0; k < 2; k++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.022, 16), materials.castIron);
    knob.position.set(0.24 + k * 0.08, 0.026, 0.27);
    stoveStation.add(knob);
    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.016), materials.brass);
    indicator.position.set(0.24 + k * 0.08, 0.038, 0.264);
    stoveStation.add(indicator);
  }

  // Trempe de ferro fundido (4 braços + anel central) + queimador
  const burnerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.028, 24), materials.castIron);
  burnerBase.position.y = 0.032;
  stoveStation.add(burnerBase);

  const grateRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.01, 10, 32), materials.castIron);
  grateRing.rotation.x = Math.PI / 2;
  grateRing.position.y = 0.044;
  stoveStation.add(grateRing);

  for (let arm = 0; arm < 4; arm++) {
    const a = (arm / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.018), materials.castIron);
    bar.position.set(Math.cos(a) * 0.16, 0.038, Math.sin(a) * 0.16);
    bar.rotation.y = -a;
    stoveStation.add(bar);
  }

  // Chama de gás azul realista (ShaderMaterial animado sob a panela)
  const flameUniforms = { uTime: { value: 0 } };
  const flameMat = new THREE.ShaderMaterial({
    uniforms: flameUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float angle = atan(p.z, p.x);
        float flicker = sin(angle * 16.0 + uTime * 14.0) * 0.007 + sin(uTime * 22.0 + angle * 7.0) * 0.004;
        p.y += vUv.y * (0.012 + flicker);
        p.xz *= 1.0 + vUv.y * 0.14;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float tongues = pow(0.5 + 0.5 * sin(vUv.x * 62.83 + sin(uTime * 8.0) * 0.5), 1.6);
        float vertical = smoothstep(1.0, 0.15, vUv.y) * smoothstep(0.0, 0.2, vUv.y);
        float intensity = vertical * (0.45 + 0.55 * tongues);
        vec3 blueCore = vec3(0.15, 0.55, 1.0);
        vec3 cyanMid  = vec3(0.35, 0.85, 1.0);
        vec3 warmTip  = vec3(1.0, 0.65, 0.25);
        vec3 col = mix(blueCore, cyanMid, vUv.y * 0.85);
        col = mix(col, warmTip, smoothstep(0.72, 1.0, vUv.y) * 0.55);
        gl_FragColor = vec4(col * 1.4, intensity * 0.88);
      }
    `
  });
  const flameRing = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.125, 0.042, 48, 4, true), flameMat);
  flameRing.position.y = 0.052;
  stoveStation.add(flameRing);

  // Panela de Cobre-Alaranjado com Espessura Real, Interior Visível e Alças Modeladas
  const potGroup = new THREE.Group();
  potGroup.position.y = 0.052;
  stoveStation.add(potGroup);

  const potProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.268, 0.025),
    new THREE.Vector2(0.275, 0.255),
    new THREE.Vector2(0.292, 0.272), // Borda rolada superior
    new THREE.Vector2(0.284, 0.284),
    new THREE.Vector2(0.262, 0.274),
    new THREE.Vector2(0.258, 0.026), // Parede interna com espessura real
    new THREE.Vector2(0.0, 0.022)
  ];
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 44), materials.copperPot);
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  potGroup.add(potMesh);

  // Alças laterais modeladas em aço inoxidável
  [-1, 1].forEach((side) => {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.27, 0.22, -0.065),
      new THREE.Vector3(side * 0.365, 0.255, -0.04),
      new THREE.Vector3(side * 0.365, 0.255, 0.04),
      new THREE.Vector3(side * 0.27, 0.22, 0.065)
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 18, 0.012, 10, false), materials.steelHandle);
    handle.castShadow = true;
    potGroup.add(handle);

    // Rebites de fixação
    [-0.065, 0.065].forEach((rz) => {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), materials.steelHandle);
      rivet.position.set(side * 0.276, 0.22, rz);
      potGroup.add(rivet);
    });
  });

  // Sopa Realista com Shader GLSL Dinâmico (ondulações, redemoinho ao mexer, variação cromática e brilho)
  const soupUniforms = {
    uTime: { value: 0 },
    uStirEnergy: { value: 0 },
    uSwirlAngle: { value: 0 }
  };

  const soupMat = new THREE.ShaderMaterial({
    uniforms: soupUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uStirEnergy;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        float r = length(p.xy);
        float gentleSimmer = sin(r * 24.0 - uTime * 2.6) * 0.0028 + cos(p.x * 18.0 + uTime * 1.9) * 0.002;
        float stirRipple = sin(r * 36.0 - uTime * 8.5) * 0.009 * uStirEnergy;
        p.z += (gentleSimmer + stirRipple) * smoothstep(0.27, 0.04, r);
        vWave = gentleSimmer + stirRipple;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uStirEnergy;
      uniform float uSwirlAngle;
      varying vec2 vUv;
      varying float vWave;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        float ang = atan(centered.y, centered.x) + uSwirlAngle * (1.2 - r * 0.5);
        vec2 swirled = vec2(cos(ang), sin(ang)) * r;

        float n1 = noise(swirled * 5.0 + vec2(uTime * 0.14, -uTime * 0.11));
        float n2 = noise(swirled * 12.0 - vec2(uTime * 0.2, uTime * 0.15));
        float blend = n1 * 0.65 + n2 * 0.35;

        // Paleta cremosa de sopa de cenoura e ervas
        vec3 richOrange = vec3(0.86, 0.36, 0.06);
        vec3 warmAmber  = vec3(0.97, 0.58, 0.14);
        vec3 creamSwirl = vec3(0.99, 0.78, 0.42);

        vec3 col = mix(richOrange, warmAmber, blend);
        col = mix(col, creamSwirl, smoothstep(0.68, 0.92, blend) * 0.45);
        // Borda levemente mais escura junto à parede metálica
        col *= mix(1.0, 0.72, smoothstep(0.75, 1.0, r));
        // Reflexo especular suave da luz quente
        float spec = smoothstep(0.002, 0.007, vWave) * 0.28 + smoothstep(0.62, 0.95, n2) * 0.1;
        col += vec3(1.0, 0.9, 0.7) * spec;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const soupMesh = new THREE.Mesh(new THREE.CircleGeometry(0.258, 44), soupMat);
  soupMesh.rotation.x = -Math.PI / 2;
  soupMesh.position.y = 0.236;
  potGroup.add(soupMesh);

  // Ingredientes parcialmente submersos na sopa (rodelas e folhinhas flutuando)
  const soupBitsGroup = new THREE.Group();
  soupBitsGroup.position.y = 0.238;
  potGroup.add(soupBitsGroup);

  const soupBitList = [];
  for (let b = 0; b < 14; b++) {
    const isHerb = b % 2 === 0;
    const bit = isHerb
      ? new THREE.Mesh(new THREE.CircleGeometry(0.016, 6), materials.herbLeaf)
      : new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), materials.carrotInterior);
    if (isHerb) bit.rotation.x = -Math.PI / 2;
    const rad = 0.04 + hash2D(b, 4) * 0.16;
    const ang = (b / 14) * Math.PI * 2;
    bit.position.set(Math.cos(ang) * rad, 0.002, Math.sin(ang) * rad);
    soupBitsGroup.add(bit);
    soupBitList.push({ mesh: bit, rad, ang, speed: 0.14 + hash2D(b, 9) * 0.16 });
  }

  // Bolhas de fervura dinâmicas
  const bubblesGroup = new THREE.Group();
  bubblesGroup.position.y = 0.238;
  potGroup.add(bubblesGroup);

  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd89b,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72
  });
  const bubbles = [];
  for (let i = 0; i < 16; i++) {
    const bm = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), bubbleMat);
    const rad = Math.sqrt(Math.random()) * 0.19;
    const ang = Math.random() * Math.PI * 2;
    bm.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    bubblesGroup.add(bm);
    bubbles.push({ mesh: bm, phase: Math.random() * Math.PI * 2, speed: 1.6 + Math.random() * 1.4 });
  }

  // Vapor volumétrico suave (partículas billboarded com textura procedural)
  const steamGroup = new THREE.Group();
  steamGroup.position.y = 0.25;
  potGroup.add(steamGroup);

  const steamTexCanvas = createCanvas(128, 128);
  const stCtx = steamTexCanvas.getContext('2d');
  const sg = stCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sg.addColorStop(0, 'rgba(255, 246, 236, 0.34)');
  sg.addColorStop(0.5, 'rgba(255, 240, 225, 0.12)');
  sg.addColorStop(1, 'rgba(255, 240, 225, 0)');
  stCtx.fillStyle = sg;
  stCtx.fillRect(0, 0, 128, 128);
  const steamTex = new THREE.CanvasTexture(steamTexCanvas);

  const steamParticles = [];
  for (let i = 0; i < 28; i++) {
    const spMat = new THREE.SpriteMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(spMat);
    steamGroup.add(sprite);
    steamParticles.push({
      sprite,
      life: i / 28,
      speed: 0.14 + Math.random() * 0.08,
      offsetX: (Math.random() - 0.5) * 0.18,
      offsetZ: (Math.random() - 0.5) * 0.18,
      swirl: Math.random() * Math.PI * 2
    });
  }

  // Colher de Madeira 3D para mexer a panela
  const spoonGroup = new THREE.Group();
  const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.36, 10), materials.woodShelf);
  spoonHandle.position.y = 0.18;
  spoonHandle.castShadow = true;
  spoonGroup.add(spoonHandle);

  const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), materials.woodShelf);
  spoonBowl.scale.set(0.85, 1.35, 0.42);
  spoonBowl.position.y = -0.01;
  spoonGroup.add(spoonBowl);

  spoonGroup.visible = false;
  potGroup.add(spoonGroup);

  potGroup.userData = {
    interactive: true,
    label: 'Panela de Cobre — Clique para mexer a sopa',
    action: 'stir'
  };
  interactiveObjects.push(potGroup);

  /* ==========================================================
   * 10. CÂMERAS CINEMATOGRÁFICAS PRESERVADAS (4 PRESETS)
   * ========================================================== */
  const camPresets = {
    counter: { pos: new THREE.Vector3(-0.6, 2.04, 2.25), target: new THREE.Vector3(-0.78, 1.24, 0.12) },
    stove:   { pos: new THREE.Vector3(1.18, 1.88, 1.32), target: new THREE.Vector3(0.84, 1.28, 0.0) },
    bowls:   { pos: new THREE.Vector3(-0.15, 1.76, 1.38), target: new THREE.Vector3(-0.04, 1.28, -0.02) },
    wide:    { pos: new THREE.Vector3(2.45, 2.72, 3.65), target: new THREE.Vector3(-0.08, 1.32, -0.35) }
  };

  const targetCamPos = new THREE.Vector3();
  const targetCamLook = new THREE.Vector3();
  const knifePath = new THREE.Vector3();
  const STIR_DURATION = 2.6;
  let chopAnimTime = 0;
  let stirAnimTime = 0;
  let bowlBounceTime = 0;
  let sliceSpawnedForCurrentChop = false;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let currentPreset = 'counter';

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const orientationChanged = viewportWidth && (viewportWidth < viewportHeight) !== (width < height);
    viewportWidth = width;
    viewportHeight = height;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 0.85 ? 52 : 38;
    const dockSpace = Math.min(document.getElementById('controls').offsetHeight, height * 0.46);
    camera.setViewOffset(width, height, 0, dockSpace * 0.28, width, height);
    renderer.setSize(width, height, false);
    if (orientationChanged) setCameraPreset(currentPreset);
  }

  function setCameraPreset(key, immediate = false) {
    const preset = camPresets[key];
    if (!preset) return;
    currentPreset = key;
    targetCamPos.copy(preset.pos);
    targetCamLook.copy(preset.target);
    if (camera.aspect < 0.85) {
      targetCamPos.sub(targetCamLook).multiplyScalar(1.2).add(targetCamLook);
    }
    appState.cameraTransitioning = appState.ambientMotion && !immediate;
    if (!appState.cameraTransitioning) {
      camera.position.copy(targetCamPos);
      controls.target.copy(targetCamLook);
      controls.update();
    }
  }

  controls.addEventListener('start', () => { appState.cameraTransitioning = false; });

  function reset() {
    appState.cutsMade = 0;
    appState.isChopping = false;
    appState.isStirring = false;
    bowlBounceTime = 0;
    carrotMesh.scale.x = 1;
    carrotMesh.position.x = 0;
    knifeGroup.position.copy(knifeRestPos);
    knifeGroup.rotation.copy(knifeRestRot);
    spoonGroup.visible = false;
    tomatoMeshes.forEach(tomato => tomato.scale.setScalar(1));
    activeFallingSlices.length = 0;
    carrotSlices.splice(0).forEach(slice => {
      prepStation.remove(slice);
      slice.geometry.dispose();
    });
  }

  function playAction(action) {
    if (action === 'cut') {
      appState.isChopping = true;
      chopAnimTime = 0;
      sliceSpawnedForCurrentChop = false;
      if (!appState.ambientMotion) {
        spawnFreshCarrotSlice(false);
        appState.isChopping = false;
      }
    } else if (action === 'bowl') {
      audio.playHerbRustle();
      if (appState.ambientMotion) bowlBounceTime = 0.55;
    } else if (action === 'stir') {
      audio.playStir();
      if (appState.ambientMotion) {
        appState.isStirring = true;
        stirAnimTime = 0;
        spoonGroup.visible = true;
      }
    } else if (action === 'serve') {
      audio.playChime(587.33);
    }
  }

  function spawnFreshCarrotSlice(animated = true) {
    audio.playChop();
    appState.cutsMade += 1;

    // Encurta fisicamente a cenoura na ponta direita
    const remainRatio = Math.max(0.45, 1.0 - appState.cutsMade * 0.13);
    carrotMesh.scale.x = remainRatio;
    carrotMesh.position.x = -(1.0 - remainRatio) * 0.15;

    // Cria rodela 3D real com textura úmida interna
    const sliceRadius = 0.025 + (appState.cutsMade * 0.003);
    const slice = createCarrotSliceMesh(sliceRadius, 0.014);
    const startX = 0.14 - appState.cutsMade * 0.022;
    slice.position.set(startX, 0.088, 0.02);
    slice.rotation.set(0.3, Math.random() * Math.PI, Math.PI / 2 - 0.25);
    prepStation.add(slice);
    carrotSlices.push(slice);

    if (!animated) {
      slice.position.set(startX + 0.09, 0.052, 0.05);
      slice.rotation.set(0, 0, 0);
      return;
    }

    // Física simplificada de queda, quique e acomodação sobre a tábua
    activeFallingSlices.push({
      mesh: slice,
      vx: 0.32 + Math.random() * 0.16,
      vy: 0.42,
      vz: (Math.random() - 0.5) * 0.28,
      vrz: -7.5,
      settled: false
    });
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tooltip = document.getElementById('object-tooltip');
  let pointerDown;
  let lastHover = 0;
  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    let object = raycaster.intersectObjects(interactiveObjects, true)[0]?.object;
    while (object && !object.userData.interactive) object = object.parent;
    return object?.userData;
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) pointerDown = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || !pointerDown) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = undefined;
    if (distance > 9) return;
    const hit = pick(event.clientX, event.clientY);
    if (hit?.action === 'spice') {
      audio.playHerbRustle();
      onAction(hit.action, hit.name);
    } else if (hit?.action) onAction(hit.action);
  });
  canvas.addEventListener('pointercancel', () => { pointerDown = undefined; });
  canvas.addEventListener('pointerleave', () => {
    pointerDown = undefined;
    tooltip.hidden = true;
    canvas.classList.remove('hover-interactive');
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons || event.timeStamp - lastHover < 70) return;
    lastHover = event.timeStamp;
    const hit = pick(event.clientX, event.clientY);
    canvas.classList.toggle('hover-interactive', Boolean(hit));
    tooltip.hidden = !hit;
    if (!hit) return;
    tooltip.textContent = hit.label;
    tooltip.style.left = event.clientX + 'px';
    tooltip.style.top = event.clientY + 'px';
  });

  function setOptions(next) {
    if (next.quality !== appState.quality || !viewportWidth) {
      const cfg = GRAPHICS_PROFILES[next.quality];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.maxDpr));
      sunLight.shadow.dispose();
      sunLight.shadow.map = null;
      sunLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
      islandSpot.castShadow = next.quality === 'ultra';
      resize();
    }
    Object.assign(appState, next);
    const cfg = GRAPHICS_PROFILES[appState.quality];
    steamParticles.forEach((particle, index) => {
      particle.sprite.visible = appState.effectsEnabled && appState.ambientMotion && index < cfg.steamCount;
    });
    bubbles.forEach((bubble, index) => {
      bubble.mesh.visible = appState.effectsEnabled && appState.ambientMotion && index < cfg.bubbleCount;
    });
    flameRing.visible = appState.flameEnabled;
    flameLight.visible = appState.flameEnabled;
  }

  let frameId = 0;
  let stopped = false;
  let lastFrame = 0;
  let elapsed = 0;
  let nextShadow = 0;
  renderer.shadowMap.autoUpdate = false;

  function frame(now) {
    frameId = 0;
    if (stopped || document.hidden) return;
    frameId = requestAnimationFrame(frame);
    const interval = 1000 / GRAPHICS_PROFILES[appState.quality].fps;
    const delta = lastFrame ? now - lastFrame : interval;
    if (delta + 1 < interval) return;
    lastFrame = now;
    const dt = Math.min(delta / 1000, 0.05);
    if (appState.ambientMotion) elapsed += dt;

    if (appState.cameraTransitioning) {
      const blend = 1 - Math.exp(-6 * dt);
      camera.position.lerp(targetCamPos, blend);
      controls.target.lerp(targetCamLook, blend);
      appState.cameraTransitioning = camera.position.distanceTo(targetCamPos) > 0.015;
    }
    controls.update();
    camera.position.y = Math.max(1.22, Math.min(3.5, camera.position.y));
    camera.position.z = Math.max(-0.4, Math.min(4.8, camera.position.z));
    camera.position.x = Math.max(-2.7, Math.min(3.1, camera.position.x));

    // 2. Animação de corte com faca 3D
    if (appState.isChopping) {
      chopAnimTime += dt;
      const dur = 0.72;
      const cutX = 0.14 - appState.cutsMade * 0.022;
      if (chopAnimTime < 0.24) {
        const p = chopAnimTime / 0.24;
        knifeGroup.position.lerpVectors(knifeRestPos, knifePath.set(cutX - 0.12, 0.26, 0.02), p);
        knifeGroup.rotation.set(0, 0, -0.25 * p);
      } else if (chopAnimTime < 0.38) {
        const p = (chopAnimTime - 0.24) / 0.14;
        knifeGroup.position.set(cutX - 0.12, 0.26 - p * 0.195, 0.02);
        knifeGroup.rotation.set(0, 0, -0.25 + p * 0.25);
      } else if (chopAnimTime < 0.45) {
        if (!sliceSpawnedForCurrentChop) {
          sliceSpawnedForCurrentChop = true;
          spawnFreshCarrotSlice();
        }
        knifeGroup.position.set(cutX - 0.12, 0.065, 0.02);
      } else if (chopAnimTime < dur) {
        const p = (chopAnimTime - 0.45) / (dur - 0.45);
        knifeGroup.position.lerpVectors(knifePath.set(cutX - 0.12, 0.14, 0.02), knifeRestPos, p);
        knifeGroup.rotation.set(p * Math.PI / 2, 0, -0.08 * p);
      } else {
        knifeGroup.position.copy(knifeRestPos);
        knifeGroup.rotation.copy(knifeRestRot);
        appState.isChopping = false;
      }
    }

    // 3. Física simplificada das rodelas caindo sobre a tábua
    for (let i = activeFallingSlices.length - 1; i >= 0; i--) {
      const item = activeFallingSlices[i];
      if (item.settled) continue;
      item.vy -= 4.2 * dt; // Gravidade
      item.mesh.position.x += item.vx * dt;
      item.mesh.position.y += item.vy * dt;
      item.mesh.position.z += item.vz * dt;
      item.mesh.rotation.z = THREE.MathUtils.lerp(item.mesh.rotation.z, 0.03, dt * 8);
      item.mesh.rotation.x = THREE.MathUtils.lerp(item.mesh.rotation.x, 0.02, dt * 8);

      // Colisão com a superfície superior da tábua (y = 0.045)
      if (item.mesh.position.y <= 0.045) {
        item.mesh.position.y = 0.045;
        if (Math.abs(item.vy) > 0.12) {
          item.vy = -item.vy * 0.28;
          item.vx *= 0.55;
          item.vz *= 0.55;
        } else {
          item.settled = true;
          activeFallingSlices.splice(i, 1);
        }
      }
      // Mantém dentro dos limites da tábua
      item.mesh.position.x = Math.min(0.32, Math.max(-0.32, item.mesh.position.x));
      item.mesh.position.z = Math.min(0.18, Math.max(-0.18, item.mesh.position.z));
    }

    // 4. Animação de mexer a panela com colher 3D + resposta do líquido
    if (appState.isStirring) {
      stirAnimTime += dt;
      const p = stirAnimTime / STIR_DURATION;
      const fade = Math.sin(Math.min(1, p) * Math.PI);
      const angle = stirAnimTime * 4.4;
      const radius = 0.115 * fade;

      spoonGroup.position.set(
        Math.cos(angle) * radius,
        0.22 + (1 - fade) * 0.24,
        Math.sin(angle) * radius
      );
      spoonGroup.rotation.set(Math.sin(angle) * 0.28, -angle, -Math.cos(angle) * 0.28);

      soupUniforms.uStirEnergy.value = THREE.MathUtils.lerp(soupUniforms.uStirEnergy.value, fade, dt * 6);
      soupUniforms.uSwirlAngle.value += dt * 1.9 * fade;

      if (stirAnimTime >= STIR_DURATION) {
        appState.isStirring = false;
        spoonGroup.visible = false;
      }
    } else {
      soupUniforms.uStirEnergy.value = THREE.MathUtils.lerp(soupUniforms.uStirEnergy.value, 0, dt * 2.5);
    }

    // 5. Shaders de sopa, chama e ingredientes flutuantes
    if (appState.ambientMotion) {
      soupUniforms.uTime.value = elapsed;
      flameUniforms.uTime.value = elapsed;
      if (appState.flameEnabled) {
        flameLight.intensity = 0.8 + Math.sin(elapsed * 16.0) * 0.12;
      }

      const swirlBoost = 1.0 + soupUniforms.uStirEnergy.value * 5.2;
      soupBitList.forEach((b) => {
        b.ang += dt * b.speed * swirlBoost;
        b.mesh.position.x = Math.cos(b.ang) * b.rad;
        b.mesh.position.z = Math.sin(b.ang) * b.rad;
        b.mesh.position.y = 0.002 + Math.sin(elapsed * 2.5 + b.rad * 15) * 0.002;
      });

      // Bolhas de fervura
      if (appState.effectsEnabled) {
        bubbles.forEach((b) => {
          if (!b.mesh.visible) return;
          const cycle = (elapsed * b.speed + b.phase) % 1.0;
          const scale = Math.sin(cycle * Math.PI) * (0.65 + soupUniforms.uStirEnergy.value * 0.55);
          b.mesh.scale.setScalar(Math.max(0.01, scale));
          b.mesh.position.y = cycle * 0.012;
        });

        // Vapor ascendente suave
        steamParticles.forEach((sp) => {
          if (!sp.sprite.visible) return;
          sp.life += dt * sp.speed;
          if (sp.life > 1.0) sp.life -= 1.0;
          const y = sp.life * 0.72;
          const drift = Math.sin(elapsed * 0.9 + sp.swirl + sp.life * 3.0) * 0.055;
          sp.sprite.position.set(sp.offsetX + drift, y, sp.offsetZ + Math.cos(elapsed * 0.7 + sp.swirl) * 0.04);
          const size = 0.18 + sp.life * 0.34;
          sp.sprite.scale.set(size, size, 1);
          sp.sprite.material.opacity = Math.sin(sp.life * Math.PI) * 0.26;
        });
      }

      // Movimento sutil das folhas e plantas
      swayElements.forEach((el) => {
        el.obj.rotation.z = Math.sin(elapsed * 1.1 + el.phase) * el.amp;
      });
    }

    // 6. Feedback tátil na tigela de tomates ao clicar
    if (bowlBounceTime > 0) {
      bowlBounceTime = Math.max(0, bowlBounceTime - dt);
      const s = 1 + Math.sin(bowlBounceTime * 18) * 0.04 * bowlBounceTime;
      tomatoMeshes.forEach((t) => t.scale.setScalar(s));
    }

    if (now >= nextShadow) {
      renderer.shadowMap.needsUpdate = true;
      nextShadow = now + (appState.quality === 'ultra' ? 36 : 100);
    }
    renderer.render(scene, camera);
  }

  function syncVisibility() {
    if (document.hidden || stopped) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      if (audio.ctx?.state === 'running') audio.ctx.suspend().catch(() => {});
    } else {
      lastFrame = 0;
      if (!frameId) frameId = requestAnimationFrame(frame);
      if (audio.enabled && audio.ctx?.state === 'suspended') audio.ctx.resume().catch(() => {});
    }
  }

  function handleLoss(event) {
    event.preventDefault();
    stopped = true;
    tooltip.hidden = true;
    syncVisibility();
    document.removeEventListener('visibilitychange', syncVisibility);
    window.removeEventListener('resize', resize);
    onUnavailable();
  }

  setOptions(options);
  setCameraPreset('counter', true);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', syncVisibility);
  canvas.addEventListener('webglcontextlost', handleLoss, { once: true });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    stopped = true;
    syncVisibility();
    if (audio.ctx) audio.ctx.close().catch(() => {});
    environment.dispose();
    renderer.dispose();
  });
  syncVisibility();
  return { setCameraPreset, playAction, reset, setOptions, toggleSound: () => audio.toggle(), resize };
}
