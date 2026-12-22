// @ts-nocheck — cena portada do HTML "Correio das Palavras Não Ditas"; o motor é legado e foi preservado.
import { createLegacyRuntime, createSceneEnv, type SceneEnv } from "../universe/legacy/three-legacy";

/** Monta a cena dentro de `root` (que contém a marcação com os ids que o motor espera). Devolve a limpeza. */
export function mount(root: HTMLElement): () => void {
  const __runtime = createLegacyRuntime();
  const THREE = __runtime.THREE;
  const __scene = createSceneEnv(root);
  const env: SceneEnv = __scene.env;
  const __shell = root.closest(".fv-correio") || root;

(function () {
      'use strict';

      // =========================================================================
      // 1. STATE & CONSTANTS
      // =========================================================================
      const STORAGE_KEY = 'correio_palavras_nao_ditas_v1';

      const SLOT_LABELS = [
        'Guardar em Silêncio',
        'Para Alguém Especial',
        'O Que Quero Dizer',
        'Para Mim Mesmo(a)',
        'Talvez Um Dia',
        'Deixar Ir'
      ];

      const GUIDED_PROMPTS = [
        'Existe algo que você gostaria de colocar em uma carta, mesmo sem precisar enviá-la?',
        'Qual cor de selo de cera combina melhor com o que está passando pela sua cabeça agora?',
        'Você prefere guardar essa mensagem em um nicho fechado, deixá-la flutuando ou transformá-la?',
        'Se pudesse escrever apenas três palavras para si mesmo(a) hoje, quais seriam?',
        'O que muda na cena quando você aciona a máquina de latão ou altera a iluminação das velas?'
      ];

      const DEFAULT_LETTERS = [
        {
          id: 'seed-1',
          recipient: 'Para o tempo que precisa descansar',
          message: 'Nem tudo precisa ser dito hoje. Algumas palavras só precisam de um lugar seguro para existir.',
          paperColor: '#eeddc2',
          waxColor: '#3a86d6',
          dest: 'slot',
          slotIndex: 0,
          drawing: null,
          audioUrl: null,
          createdAt: 'Inicial'
        },
        {
          id: 'seed-2',
          recipient: 'Para alguém que mora na lembrança',
          message: 'Guardo aqui o que ficou no meio da frase.',
          paperColor: '#f7f2e8',
          waxColor: '#d9a032',
          dest: 'slot',
          slotIndex: 1,
          drawing: null,
          audioUrl: null,
          createdAt: 'Inicial'
        },
        {
          id: 'seed-3',
          recipient: 'O que ainda estou elaborando',
          message: 'Posso reabrir esta carta sempre que quiser mudar uma palavra.',
          paperColor: '#efd6d4',
          waxColor: '#c43b31',
          dest: 'slot',
          slotIndex: 2,
          drawing: null,
          audioUrl: null,
          createdAt: 'Inicial'
        },
        {
          id: 'seed-4',
          recipient: 'Para o ar luminoso da agência',
          message: 'Uma palavra leve, solta no caminho dourado.',
          paperColor: '#f7f2e8',
          waxColor: '#c43b31',
          dest: 'floating',
          slotIndex: 0,
          drawing: null,
          audioUrl: null,
          createdAt: 'Inicial'
        },
        {
          id: 'seed-5',
          recipient: 'Para mim, amanhã',
          message: 'Respire fundo. Você não precisa responder tudo de uma vez.',
          paperColor: '#eeddc2',
          waxColor: '#d9a032',
          dest: 'floating',
          slotIndex: 0,
          drawing: null,
          audioUrl: null,
          createdAt: 'Inicial'
        }
      ];

      const appState = {
        mode: 'livre',
        atmosphere: 'velas',
        quality: 'auto',
        reducedMotion: false,
        captionsEnabled: true,
        highContrast: false,
        candlesLit: true,
        machineEnergy: 0.45,
        promptIndex: 0,
        letters: [],
        history: [],
        historyIndex: -1,
        sessionLog: []
      };

      let editingLetterId = null;
      let activePaperColor = '#eeddc2';
      let activeWaxColor = '#3a86d6';
      let activeDest = 'floating';
      let activeInkColor = '#2d1e15';
      let hasDrawing = false;
      let currentAudioUrl = null;
      let mediaRecorder = null;
      let audioChunks = [];
      let isRecording = false;
      let pendingConfirmCallback = null;

      // =========================================================================
      // 2. AUDIO ENGINE (WEB AUDIO API — PROCEDURAL, GESTURE-GATED)
      // =========================================================================
      class AudioEngine {
        constructor() {
          this.ctx = null;
          this.enabled = false;
          this.ambientVol = 0.45;
          this.sfxVol = 0.65;
          this.ambientGain = null;
          this.humOsc = null;
        }

        toggle() {
          if (!this.ctx) {
            this.ctx = env.audio();
            this._buildAmbient();
          }
          if (this.ctx.state === 'suspended') {
            this.ctx.resume();
          }
          this.enabled = !this.enabled;
          if (this.ambientGain) {
            const now = this.ctx.currentTime;
            this.ambientGain.gain.cancelScheduledValues(now);
            this.ambientGain.gain.setTargetAtTime(this.enabled ? this.ambientVol * 0.08 : 0.0001, now, 0.25);
          }
          return this.enabled;
        }

        _buildAmbient() {
          const ctx = this.ctx;
          this.ambientGain = ctx.createGain();
          this.ambientGain.gain.value = 0.0001;
          this.ambientGain.connect(ctx.destination);

          // Warm low brass/candle room drone
          const osc1 = ctx.createOscillator();
          osc1.type = 'sine';
          osc1.frequency.value = 110;
          const osc2 = ctx.createOscillator();
          osc2.type = 'triangle';
          osc2.frequency.value = 164.81;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 260;

          const g2 = ctx.createGain();
          g2.gain.value = 0.35;

          osc1.connect(filter);
          osc2.connect(g2);
          g2.connect(filter);
          filter.connect(this.ambientGain);
          osc1.start();
          osc2.start();
          this.humOsc = osc1;
        }

        setVolumes(ambient, sfx) {
          this.ambientVol = ambient;
          this.sfxVol = sfx;
          if (this.ctx && this.ambientGain && this.enabled) {
            this.ambientGain.gain.setTargetAtTime(this.ambientVol * 0.08, this.ctx.currentTime, 0.15);
          }
        }

        playSfx(type) {
          if (!this.enabled || !this.ctx || this.sfxVol <= 0.01) return;
          const ctx = this.ctx;
          const now = ctx.currentTime;
          const master = ctx.createGain();
          master.gain.value = this.sfxVol * 0.18;
          master.connect(ctx.destination);

          if (type === 'paper') {
            // Soft noise rustle
            const bufSize = Math.floor(ctx.sampleRate * 0.18);
            const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) {
              data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1600;
            bp.Q.value = 1.4;
            src.connect(bp);
            bp.connect(master);
            src.start(now);
          } else if (type === 'seal') {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.8, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.connect(g);
            g.connect(master);
            osc.start(now);
            osc.stop(now + 0.19);
          } else if (type === 'machine') {
            [220, 330, 440, 554.37].forEach((freq, idx) => {
              const osc = ctx.createOscillator();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, now + idx * 0.06);
              const g = ctx.createGain();
              g.gain.setValueAtTime(0.001, now + idx * 0.06);
              g.gain.linearRampToValueAtTime(0.35, now + idx * 0.06 + 0.03);
              g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);
              osc.connect(g);
              g.connect(master);
              osc.start(now + idx * 0.06);
              osc.stop(now + idx * 0.06 + 0.38);
            });
          } else if (type === 'chime') {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.22);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.4, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc.connect(g);
            g.connect(master);
            osc.start(now);
            osc.stop(now + 0.42);
          }
        }
      }

      const audio = new AudioEngine();

      // =========================================================================
      // 3. PROCEDURAL PBR TEXTURES
      // =========================================================================
      function createWoodTexture(baseHex, grainHex, scratches) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 512, 512);

        // Planks
        for (let p = 0; p < 6; p++) {
          const y = p * (512 / 6);
          ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,220,165,0.04)';
          ctx.fillRect(0, y, 512, 512 / 6);
          ctx.fillStyle = 'rgba(15, 7, 3, 0.45)';
          ctx.fillRect(0, y, 512, 2);
        }

        // Grain
        ctx.strokeStyle = grainHex;
        for (let i = 0; i < 180; i++) {
          ctx.globalAlpha = 0.08 + Math.random() * 0.14;
          ctx.lineWidth = 1 + Math.random() * 2.2;
          ctx.beginPath();
          const y0 = Math.random() * 512;
          ctx.moveTo(0, y0);
          ctx.bezierCurveTo(170, y0 + (Math.random() - 0.5) * 14, 340, y0 + (Math.random() - 0.5) * 14, 512, y0 + (Math.random() - 0.5) * 8);
          ctx.stroke();
        }

        if (scratches) {
          ctx.strokeStyle = 'rgba(235, 195, 138, 0.18)';
          for (let s = 0; s < 45; s++) {
            ctx.globalAlpha = 0.12 + Math.random() * 0.18;
            ctx.lineWidth = 0.8;
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.5) * 18);
            ctx.stroke();
          }
        }

        ctx.globalAlpha = 1;
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      }

      function createBrassTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 256, 256);
        grad.addColorStop(0, '#c6933d');
        grad.addColorStop(0.5, '#9d6b24');
        grad.addColorStop(1, '#d7a952');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 300; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,230,170,0.08)' : 'rgba(35,20,8,0.12)';
          ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 14, 1);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      }

      function createPaperTexture(hexColor) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = hexColor;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90,60,30,0.04)' : 'rgba(255,255,255,0.05)';
          ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
        }
        // Subtle fold lines
        ctx.strokeStyle = 'rgba(70, 45, 22, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(128, 128);
        ctx.lineTo(256, 0);
        ctx.stroke();

        const tex = new THREE.CanvasTexture(canvas);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      }

      function createGearGeometry(teeth, outerR, innerR, depth) {
        const shape = new THREE.Shape();
        const step = (Math.PI * 2) / teeth;
        for (let i = 0; i < teeth; i++) {
          const a0 = i * step;
          const a1 = a0 + step * 0.22;
          const a2 = a0 + step * 0.45;
          const a3 = a0 + step * 0.68;
          const rIn = outerR * 0.82;
          if (i === 0) shape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
          else shape.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
          shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
          shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
          shape.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
        }
        shape.closePath();
        const hole = new THREE.Path();
        hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
        shape.holes.push(hole);

        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: depth,
          bevelEnabled: true,
          bevelThickness: depth * 0.15,
          bevelSize: outerR * 0.03,
          bevelSegments: 2
        });
        geo.center();
        return geo;
      }

      // =========================================================================
      // 4. THREE.JS SCENE SETUP
      // =========================================================================
      const container = env.$('canvas-container');
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#120a06');
      scene.fog = new THREE.FogExp2('#160c07', 0.052);

      const camera = new THREE.PerspectiveCamera(44, env.W() / env.H(), 0.1, 60);

      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(env.W(), env.H());
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      // Materials library
      const woodCounterTex = createWoodTexture('#5a351d', '#2d160a', true);
      woodCounterTex.repeat.set(3, 1.5);
      const woodDarkTex = createWoodTexture('#2f1b0f', '#190c06', false);
      woodDarkTex.repeat.set(2, 2);
      const brassTex = createBrassTexture();

      const matWoodCounter = new THREE.MeshStandardMaterial({
        map: woodCounterTex,
        bumpMap: woodCounterTex,
        bumpScale: 0.03,
        roughness: 0.68,
        metalness: 0.05
      });
      const matWoodDark = new THREE.MeshStandardMaterial({
        map: woodDarkTex,
        roughness: 0.84,
        metalness: 0.02
      });
      const matBrass = new THREE.MeshStandardMaterial({
        map: brassTex,
        color: '#dca84d',
        roughness: 0.3,
        metalness: 0.88
      });
      const matDarkMetal = new THREE.MeshStandardMaterial({
        color: '#2c221b',
        roughness: 0.45,
        metalness: 0.78
      });
      const matCopper = new THREE.MeshStandardMaterial({
        color: '#a35b32',
        roughness: 0.36,
        metalness: 0.82
      });
      const matInkGlass = new THREE.MeshPhysicalMaterial({
        color: '#11161f',
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1
      });
      const matWaxCandle = new THREE.MeshStandardMaterial({
        color: '#efe0be',
        roughness: 0.75,
        metalness: 0.0
      });
      const matFlame = new THREE.MeshBasicMaterial({ color: '#ffdf88' });
      const matGlowGold = new THREE.MeshStandardMaterial({
        color: '#ffbe47',
        emissive: '#ff9d22',
        emissiveIntensity: 2.2,
        roughness: 0.25,
        metalness: 0.2
      });

      // Interactive registry
      const interactiveMeshes = [];
      function registerInteractive(obj, meta) {
        obj.traverse((child) => {
          if (child.isMesh) {
            child.userData.interactive = meta;
            interactiveMeshes.push(child);
          }
        });
      }

      // =========================================================================
      // 5. LIGHTING ARCHITECTURE
      // =========================================================================
      const hemiLight = new THREE.HemisphereLight('#ffd599', '#201008', 0.48);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight('#ffcb85', 0.95);
      keyLight.position.set(3.8, 5.2, 4.5);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -5.5;
      keyLight.shadow.camera.right = 5.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -3;
      keyLight.shadow.bias = -0.0008;
      scene.add(keyLight);

      // Practical Lights matching Image #9
      const machineLight = new THREE.PointLight('#ffaa2b', 2.4, 7.5, 1.6);
      machineLight.position.set(-2.35, 1.05, 0.2);
      scene.add(machineLight);

      const trailLight = new THREE.PointLight('#ffbe47', 1.35, 6.0, 1.8);
      trailLight.position.set(-0.9, 2.05, -0.35);
      scene.add(trailLight);

      const candleRightLight = new THREE.PointLight('#ffad42', 1.85, 5.5, 1.7);
      candleRightLight.position.set(2.85, 0.72, 1.05);
      scene.add(candleRightLight);

      const candleCenterLight = new THREE.PointLight('#ffb752', 1.35, 4.8, 1.8);
      candleCenterLight.position.set(-0.22, 0.62, -0.22);
      scene.add(candleCenterLight);

      const rimLight = new THREE.PointLight('#5d7fa8', 0.55, 10, 2);
      rimLight.position.set(0.5, 3.6, -3.5);
      scene.add(rimLight);

      // =========================================================================
      // 6. ENVIRONMENT RECONSTRUCTION (FAITHFUL TO IMAGE #9)
      // =========================================================================

      // --- 6.1 Room Architecture & Background Shelves (360° enclosure) ---
      const roomGroup = new THREE.Group();
      scene.add(roomGroup);

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), matWoodDark);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.6;
      floor.receiveShadow = true;
      roomGroup.add(floor);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 7.5, 0.3), matWoodDark);
      backWall.position.set(0, 2.1, -3.1);
      backWall.receiveShadow = true;
      roomGroup.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 10), matWoodDark);
      leftWall.position.set(-5.6, 2.1, 1.0);
      roomGroup.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.5, 10), matWoodDark);
      rightWall.position.set(5.6, 2.1, 1.0);
      roomGroup.add(rightWall);

      // Background wooden shelves with scrolls, books & parcels
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(0, 0, -2.65);
      roomGroup.add(shelfGroup);

      [-2.8, -0.4, 2.1, 4.2].forEach((sx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 0.65), matWoodDark);
        post.position.set(sx, 2.1, 0);
        shelfGroup.add(post);
      });
      [0.6, 1.75, 2.9, 4.05].forEach((sy) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 0.68), matWoodCounter);
        plank.position.set(0.6, sy, 0);
        shelfGroup.add(plank);
      });

      // Instanced background books & scrolls for depth
      const bookGeo = new THREE.BoxGeometry(0.12, 0.46, 0.32);
      const bookColors = ['#5b2c20', '#2a3d4f', '#6b4d27', '#422c3c', '#3c4a32'];
      const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
      const bookInst = new THREE.InstancedMesh(bookGeo, bookMat, 56);
      const dummy = new THREE.Object3D();
      const tmpColor = new THREE.Color();
      let bIdx = 0;
      [0.88, 2.03, 3.18].forEach((sy) => {
        for (let bx = -2.5; bx <= 3.9; bx += 0.34) {
          if (bIdx >= 56) break;
          if (Math.random() < 0.2) continue;
          dummy.position.set(bx, sy + (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.08);
          dummy.rotation.set(0, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.06);
          dummy.scale.set(0.8 + Math.random() * 0.5, 0.85 + Math.random() * 0.35, 1);
          dummy.updateMatrix();
          bookInst.setMatrixAt(bIdx, dummy.matrix);
          tmpColor.set(bookColors[bIdx % bookColors.length]);
          bookInst.setColorAt(bIdx, tmpColor);
          bIdx++;
        }
      });
      bookInst.count = bIdx;
      shelfGroup.add(bookInst);

      // Rolled parchment scrolls on top-middle shelf
      for (let r = 0; r < 5; r++) {
        const scroll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.52, 12),
          new THREE.MeshStandardMaterial({ color: '#cbb38a', roughness: 0.88 })
        );
        scroll.rotation.x = Math.PI / 2;
        scroll.position.set(0.15 + (r % 3) * 0.19, 3.07 + Math.floor(r / 3) * 0.15, 0.05);
        shelfGroup.add(scroll);
      }

      // --- 6.2 Foreground Wooden Counter & Props ---
      const counterGroup = new THREE.Group();
      scene.add(counterGroup);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.26, 2.85), matWoodCounter);
      counterTop.position.set(0, -0.13, 0.55);
      counterTop.receiveShadow = true;
      counterTop.castShadow = true;
      counterGroup.add(counterTop);

      const counterBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.5, 2.35), matWoodDark);
      counterBase.position.set(0, -1.0, 0.52);
      counterGroup.add(counterBase);

      // Inkwell (black glass bottle)
      const inkwellGroup = new THREE.Group();
      inkwellGroup.position.set(-0.98, 0.0, 1.05);
      const inkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 16), matInkGlass);
      inkBody.position.y = 0.12;
      inkBody.castShadow = true;
      const inkNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.1, 14), matInkGlass);
      inkNeck.position.y = 0.27;
      const inkRim = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 8, 16), matBrass);
      inkRim.rotation.x = Math.PI / 2;
      inkRim.position.y = 0.31;
      inkwellGroup.add(inkBody, inkNeck, inkRim);
      counterGroup.add(inkwellGroup);
      registerInteractive(inkwellGroup, { type: 'write', label: 'Tinteiro — Escrever nova carta' });

      // Brass wax stamps (two sinetes)
      function createStamp(x, z, scale) {
        const g = new THREE.Group();
        g.position.set(x, 0, z);
        const pts = [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.085 * scale, 0.0),
          new THREE.Vector2(0.07 * scale, 0.05 * scale),
          new THREE.Vector2(0.035 * scale, 0.11 * scale),
          new THREE.Vector2(0.065 * scale, 0.22 * scale),
          new THREE.Vector2(0.045 * scale, 0.29 * scale),
          new THREE.Vector2(0.0, 0.31 * scale)
        ];
        const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), matBrass);
        mesh.castShadow = true;
        g.add(mesh);
        return g;
      }
      const stamp1 = createStamp(-1.52, 1.18, 0.95);
      const stamp2 = createStamp(-1.28, 1.12, 1.15);
      counterGroup.add(stamp1, stamp2);
      registerInteractive(stamp1, { type: 'write', label: 'Sinete de Latão — Selar nova carta' });
      registerInteractive(stamp2, { type: 'write', label: 'Sinete de Latão — Personalizar selo' });

      // Stack of blank envelopes on counter center-right
      const stackGroup = new THREE.Group();
      stackGroup.position.set(0.95, 0.02, 1.12);
      for (let i = 0; i < 4; i++) {
        const env = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, 0.018, 0.56),
          new THREE.MeshStandardMaterial({ map: createPaperTexture('#f0e0c4'), roughness: 0.85 })
        );
        env.position.set((i - 1.5) * 0.03, i * 0.019, (i % 2) * 0.03);
        env.rotation.y = -0.18 + i * 0.09;
        env.castShadow = true;
        env.receiveShadow = true;
        stackGroup.add(env);
      }
      counterGroup.add(stackGroup);
      registerInteractive(stackGroup, { type: 'write', label: 'Envelopes em Branco — Criar carta' });

      // Closed Keepsake Box ("Guardar sem enviar") on counter
      const keepsakeGroup = new THREE.Group();
      keepsakeGroup.position.set(-0.22, 0.0, 1.18);
      const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.19, 0.38), matWoodDark);
      boxBody.position.y = 0.095;
      boxBody.castShadow = true;
      const boxTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.035, 0.4), matBrass);
      boxTrim.position.y = 0.185;
      const boxClasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.04), matBrass);
      boxClasp.position.set(0, 0.16, 0.2);
      keepsakeGroup.add(boxBody, boxTrim, boxClasp);
      counterGroup.add(keepsakeGroup);
      registerInteractive(keepsakeGroup, { type: 'archive', label: 'Caixa de Guarda — Cartas não enviadas' });

      // White Quill Feather on right
      const quillGroup = new THREE.Group();
      quillGroup.position.set(2.05, 0.12, 0.92);
      quillGroup.rotation.set(0.15, -0.35, -0.58);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.022, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: '#f3ede0', roughness: 0.5 })
      );
      shaft.position.y = 0.62;
      const vane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.98),
        new THREE.MeshStandardMaterial({ color: '#fbf7ef', roughness: 0.72, side: THREE.DoubleSide })
      );
      vane.position.set(0.05, 0.78, 0);
      const nib = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 8), matDarkMetal);
      nib.rotation.x = Math.PI;
      nib.position.y = -0.06;
      quillGroup.add(shaft, vane, nib);
      counterGroup.add(quillGroup);
      registerInteractive(quillGroup, { type: 'write', label: 'Pena de Escrita — Escrever carta' });

      // Brass pot & Candles (right + center)
      const candleFlames = [];
      function createCandle(x, y, z, height, radius, withHolder) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        if (withHolder) {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 2.1, radius * 2.5, 0.08, 16), matBrass);
          base.position.y = 0.04;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.7, radius * 1.1, 0.18, 14), matBrass);
          stem.position.y = 0.16;
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.6, radius * 1.0, 0.08, 16), matBrass);
          cup.position.y = 0.27;
          g.add(base, stem, cup);
        }
        const yOff = withHolder ? 0.3 : 0;
        const wax = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, height, 14), matWaxCandle);
        wax.position.y = yOff + height / 2;
        wax.castShadow = true;
        const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), matDarkMetal);
        wick.position.y = yOff + height + 0.02;
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), matFlame);
        flame.scale.set(0.7, 1.85, 0.7);
        flame.position.y = yOff + height + 0.085;
        candleFlames.push({ mesh: flame, baseY: flame.position.y, phase: Math.random() * 6.28 });
        g.add(wax, wick, flame);
        return g;
      }

      const candleRight1 = createCandle(2.68, 0.0, 1.12, 0.34, 0.085, true);
      const candleRight2 = createCandle(2.96, 0.0, 0.92, 0.56, 0.105, false);
      const candleCenter = createCandle(-0.22, 0.0, -0.25, 0.42, 0.115, false);
      counterGroup.add(candleRight1, candleRight2, candleCenter);
      registerInteractive(candleRight1, { type: 'candles', label: 'Velas — Alternar chama das velas' });
      registerInteractive(candleRight2, { type: 'candles', label: 'Velas — Alternar chama das velas' });
      registerInteractive(candleCenter, { type: 'candles', label: 'Vela Central — Alternar chama' });

      // --- 6.3 Brass Steampunk Postal Machine (Left) ---
      const machineGroup = new THREE.Group();
      machineGroup.position.set(-2.45, 0.0, 0.15);
      machineGroup.rotation.y = 0.26;
      scene.add(machineGroup);

      const mBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.25), matWoodCounter);
      mBase.position.y = 0.11;
      mBase.castShadow = true;
      machineGroup.add(mBase);

      const mDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.32, 24), matBrass);
      mDrum.rotation.z = Math.PI / 2;
      mDrum.position.set(0, 0.72, 0);
      mDrum.castShadow = true;
      machineGroup.add(mDrum);

      // Decorative brass ribs around drum
      [-0.48, -0.16, 0.16, 0.48].forEach((rx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.042, 10, 24), matCopper);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(rx, 0.72, 0);
        machineGroup.add(ring);
      });

      // Glowing front porthole lens
      const portholeFrame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 20), matBrass);
      portholeFrame.rotation.y = Math.PI / 2;
      portholeFrame.position.set(0.68, 0.72, 0);
      const portholeGlow = new THREE.Mesh(new THREE.CircleGeometry(0.21, 20), matGlowGold);
      portholeGlow.rotation.y = Math.PI / 2;
      portholeGlow.position.set(0.69, 0.72, 0);
      machineGroup.add(portholeFrame, portholeGlow);

      // Top energy emitter collar
      const emitterCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.22, 18), matBrass);
      emitterCollar.position.set(-0.18, 1.24, 0);
      const emitterCore = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), matGlowGold);
      emitterCore.position.set(-0.18, 1.35, 0);
      machineGroup.add(emitterCollar, emitterCore);

      // Rotating gears on machine
      const machineGears = [];
      const g1 = new THREE.Mesh(createGearGeometry(12, 0.32, 0.08, 0.08), matBrass);
      g1.position.set(0.15, 0.72, 0.52);
      const g2 = new THREE.Mesh(createGearGeometry(8, 0.21, 0.05, 0.08), matCopper);
      g2.position.set(-0.32, 0.56, 0.52);
      machineGroup.add(g1, g2);
      machineGears.push({ mesh: g1, speed: 0.7 }, { mesh: g2, speed: -1.05 });

      // Interactive Machine Lever
      const leverPivot = new THREE.Group();
      leverPivot.position.set(0.42, 0.55, 0.55);
      const leverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), matDarkMetal);
      leverRod.position.y = 0.26;
      const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), matCopper);
      leverKnob.position.y = 0.54;
      leverPivot.add(leverRod, leverKnob);
      leverPivot.rotation.z = -0.35;
      machineGroup.add(leverPivot);

      registerInteractive(machineGroup, { type: 'machine', label: 'Máquina Postal de Latão — Acionar trilhas' });

      // --- 6.4 Suspended 6-Slot Pigeonhole Rack (Upper Left) ---
      const rackGroup = new THREE.Group();
      rackGroup.position.set(-1.62, 2.38, -0.58);
      rackGroup.rotation.y = 0.24;
      scene.add(rackGroup);

      // Outer frame
      const rackBack = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.36, 0.08), matDarkMetal);
      rackBack.position.z = -0.28;
      rackGroup.add(rackBack);

      const rackTop = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.1, 0.66), matBrass);
      rackTop.position.set(0, 0.68, 0);
      const rackMid = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.62), matBrass);
      rackMid.position.set(0, 0, 0);
      const rackBot = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.1, 0.66), matBrass);
      rackBot.position.set(0, -0.68, 0);
      rackGroup.add(rackTop, rackMid, rackBot);

      [-1.28, -0.42, 0.42, 1.28].forEach((vx) => {
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.64), matDarkMetal);
        div.position.set(vx, 0, 0);
        rackGroup.add(div);
      });

      // Slot hitboxes & world anchor positions
      const slotAnchors = [];
      const slotCoords = [
        [-0.85, 0.32], [0.0, 0.32], [0.85, 0.32],
        [-0.85, -0.34], [0.0, -0.34], [0.85, -0.34]
      ];
      slotCoords.forEach((sc, idx) => {
        const anchor = new THREE.Group();
        anchor.position.set(sc[0], sc[1], 0.05);
        rackGroup.add(anchor);
        slotAnchors.push(anchor);

        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.56, 0.5),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
        );
        hit.position.set(sc[0], sc[1], 0.06);
        rackGroup.add(hit);
        registerInteractive(hit, { type: 'slot', slotIndex: idx, label: `Nicho ${idx + 1} — ${SLOT_LABELS[idx]}` });
      });

      // --- 6.5 Golden Luminous Energy Trails & Spark Particles ---
      const trailCurves = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.62, 1.35, 0.15),
          new THREE.Vector3(-3.35, 1.85, 0.05),
          new THREE.Vector3(-3.05, 2.55, -0.35),
          new THREE.Vector3(-2.65, 2.75, -0.5)
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.55, 1.35, 0.25),
          new THREE.Vector3(-2.15, 1.62, 0.45),
          new THREE.Vector3(-0.75, 1.75, 0.42),
          new THREE.Vector3(0.05, 1.98, 0.15),
          new THREE.Vector3(-0.45, 2.22, -0.25)
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.25, 2.55, -0.1),
          new THREE.Vector3(1.15, 2.72, -0.25),
          new THREE.Vector3(1.95, 2.55, -0.35),
          new THREE.Vector3(2.65, 2.95, -0.45)
        ])
      ];

      const trailMat = new THREE.MeshBasicMaterial({
        color: '#ffc957',
        transparent: true,
        opacity: 0.72
      });
      trailCurves.forEach((curve) => {
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.018, 6, false), trailMat);
        scene.add(tube);
      });

      // Animated golden square sparks along trails + ambient dust
      const SPARK_COUNT = 84;
      const sparkGeo = new THREE.PlaneGeometry(0.055, 0.055);
      const sparkMat = new THREE.MeshBasicMaterial({
        color: '#ffe082',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
      const sparkData = [];
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkData.push({
          curveIdx: i % trailCurves.length,
          t: Math.random(),
          speed: 0.09 + Math.random() * 0.14,
          jitter: new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2)
        });
      }
      scene.add(sparkInst);

      // --- 6.6 Postman Character (Artisan Gnome, Right Behind Counter) ---
      const postmanGroup = new THREE.Group();
      postmanGroup.position.set(1.48, 0.02, -0.38);
      postmanGroup.rotation.y = -0.34;
      scene.add(postmanGroup);

      const matCoat = new THREE.MeshStandardMaterial({ color: '#264164', roughness: 0.82 });
      const matLeather = new THREE.MeshStandardMaterial({ color: '#6b3e1f', roughness: 0.65 });
      const matSkin = new THREE.MeshStandardMaterial({ color: '#e6b18a', roughness: 0.72 });
      const matBeard = new THREE.MeshStandardMaterial({ color: '#f0ece4', roughness: 0.88 });

      // Torso & coat
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 1.05, 18), matCoat);
      torso.position.y = 0.52;
      torso.castShadow = true;
      postmanGroup.add(torso);

      // Leather belt & brass buckle
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.59, 0.15, 18), matLeather);
      belt.position.y = 0.26;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.08), matBrass);
      buckle.position.set(0, 0.26, 0.58);
      postmanGroup.add(belt, buckle);

      // Gold coat buttons
      [0.48, 0.68].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), matBrass);
        btn.position.set(0, by, 0.5);
        postmanGroup.add(btn);
      });

      // Head Group (articulates softly to watch active letter)
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 1.24, 0.05);
      postmanGroup.add(headGroup);

      const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 18), matSkin);
      headSphere.castShadow = true;
      headGroup.add(headSphere);

      // Ears
      [-0.39, 0.39].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 10), matSkin);
        ear.position.set(ex, 0.02, -0.02);
        ear.rotation.z = ex < 0 ? 1.15 : -1.15;
        headGroup.add(ear);
      });

      // Nose
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 14), new THREE.MeshStandardMaterial({ color: '#df9975', roughness: 0.68 }));
      nose.position.set(0, -0.02, 0.37);
      headGroup.add(nose);

      // Volumetric white beard & mustache
      const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), matBeard);
      beardMain.scale.set(1.08, 0.92, 0.85);
      beardMain.position.set(0, -0.25, 0.18);
      headGroup.add(beardMain);

      [-0.14, 0.14].forEach((mx) => {
        const stache = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), matBeard);
        stache.scale.set(1.4, 0.72, 0.78);
        stache.position.set(mx, -0.1, 0.34);
        stache.rotation.z = mx < 0 ? 0.22 : -0.22;
        headGroup.add(stache);
      });

      // Round spectacles + eyes
      [-0.14, 0.14].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), new THREE.MeshStandardMaterial({ color: '#241812', roughness: 0.2 }));
        eye.position.set(ex, 0.07, 0.34);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 20), matDarkMetal);
        rim.position.set(ex, 0.07, 0.38);
        headGroup.add(eye, rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.015), matDarkMetal);
      bridge.position.set(0, 0.07, 0.38);
      headGroup.add(bridge);

      // Blue postman cap with leather strap & brass buckle
      const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), matCoat);
      capCrown.position.set(0, 0.14, -0.02);
      capCrown.rotation.x = -0.16;
      const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.12, 20), matLeather);
      capBand.position.set(0, 0.21, 0.02);
      capBand.rotation.x = -0.16;
      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 20, 1, false, -0.9, 1.8), matCoat);
      capBrim.position.set(0, 0.16, 0.15);
      capBrim.rotation.x = 0.08;
      const capBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.04), matBrass);
      capBuckle.position.set(0.06, 0.24, 0.41);
      headGroup.add(capCrown, capBand, capBrim, capBuckle);

      // Arms holding an envelope carefully
      const armsGroup = new THREE.Group();
      armsGroup.position.set(0, 0.72, 0.28);
      postmanGroup.add(armsGroup);

      [-0.44, 0.44].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.58, 12), matCoat);
        arm.position.set(ax, -0.04, 0.18);
        arm.rotation.x = Math.PI / 2.2;
        arm.rotation.z = ax < 0 ? -0.35 : 0.35;
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.14, 12), matLeather);
        cuff.position.set(ax * 0.78, -0.06, 0.44);
        cuff.rotation.x = Math.PI / 2.2;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), matSkin);
        hand.position.set(ax * 0.62, -0.04, 0.56);
        armsGroup.add(arm, cuff, hand);
      });

      // Envelope held by postman
      const heldEnv = createEnvelopeMesh('#eef2f6', '#3a86d6', 0.92);
      heldEnv.position.set(0, -0.01, 0.62);
      heldEnv.rotation.set(-0.1, 0, 0.04);
      armsGroup.add(heldEnv);

      registerInteractive(postmanGroup, { type: 'postman', label: 'Carteiro — Receber boas-vindas ou criar carta' });

      // =========================================================================
      // 7. 3D ENVELOPE FACTORY & DYNAMIC SCENE SYNC
      // =========================================================================
      function createEnvelopeMesh(paperColor, waxColor, scale) {
        const g = new THREE.Group();
        const s = scale || 1;
        const pMat = new THREE.MeshStandardMaterial({
          map: createPaperTexture(paperColor),
          roughness: 0.82,
          metalness: 0.02
        });

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.62 * s, 0.4 * s, 0.03 * s), pMat);
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(body);

        // Articulated triangular flap
        const flapPivot = new THREE.Group();
        flapPivot.position.set(0, 0.2 * s, 0.016 * s);
        const flapShape = new THREE.Shape();
        flapShape.moveTo(-0.31 * s, 0);
        flapShape.lineTo(0.31 * s, 0);
        flapShape.lineTo(0, -0.22 * s);
        flapShape.closePath();
        const flapGeo = new THREE.ShapeGeometry(flapShape);
        const flapMesh = new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({
          color: paperColor,
          roughness: 0.86,
          side: THREE.DoubleSide
        }));
        flapPivot.add(flapMesh);
        g.add(flapPivot);
        g.userData.flapPivot = flapPivot;

        // Wax seal
        const seal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068 * s, 0.074 * s, 0.024 * s, 16),
          new THREE.MeshStandardMaterial({ color: waxColor, roughness: 0.42, metalness: 0.08 })
        );
        seal.rotation.x = Math.PI / 2;
        seal.position.set(0, -0.01 * s, 0.026 * s);
        g.add(seal);

        return g;
      }

      const dynamicEnvelopesGroup = new THREE.Group();
      scene.add(dynamicEnvelopesGroup);
      let floatingEnvelopeEntries = [];

      function rebuildDynamicEnvelopes() {
        // Clear previous dynamic meshes & remove from raycast list
        while (dynamicEnvelopesGroup.children.length > 0) {
          dynamicEnvelopesGroup.remove(dynamicEnvelopesGroup.children[0]);
        }
        slotAnchors.forEach((anchor) => {
          while (anchor.children.length > 0) anchor.remove(anchor.children[0]);
        });
        for (let i = interactiveMeshes.length - 1; i >= 0; i--) {
          if (interactiveMeshes[i].userData.interactive && interactiveMeshes[i].userData.interactive.type === 'letter') {
            interactiveMeshes.splice(i, 1);
          }
        }
        floatingEnvelopeEntries = [];

        // Track how many letters per slot
        const slotCounts = [0, 0, 0, 0, 0, 0];
        let floatIdx = 0;

        const floatSpots = [
          { pos: new THREE.Vector3(-0.78, 1.62, 0.42), rot: new THREE.Euler(0.05, 0.16, 0.12) },
          { pos: new THREE.Vector3(-0.35, 1.12, 0.36), rot: new THREE.Euler(0.08, 0.12, 0.24) },
          { pos: new THREE.Vector3(0.42, 2.52, -0.08), rot: new THREE.Euler(0.04, -0.1, 0.14) },
          { pos: new THREE.Vector3(2.38, 2.75, -0.45), rot: new THREE.Euler(0.05, -0.22, 0.08) },
          { pos: new THREE.Vector3(0.18, 1.92, 0.28), rot: new THREE.Euler(-0.04, 0.08, -0.12) },
          { pos: new THREE.Vector3(1.22, 2.38, -0.28), rot: new THREE.Euler(0.04, -0.18, -0.08) }
        ];

        appState.letters.forEach((letter) => {
          if (letter.dest === 'slot') {
            const si = Math.max(0, Math.min(5, letter.slotIndex || 0));
            const stackNum = slotCounts[si]++;
            const env = createEnvelopeMesh(letter.paperColor, letter.waxColor, 0.96);
            env.position.set(0, -0.03 + stackNum * 0.045, 0.05 + stackNum * 0.038);
            env.rotation.x = -0.18;
            slotAnchors[si].add(env);
            registerInteractive(env, {
              type: 'letter',
              letterId: letter.id,
              label: `Carta (${SLOT_LABELS[si]}): ${letter.recipient || 'Sem destinatário'}`
            });
          } else if (letter.dest === 'floating') {
            const spot = floatSpots[floatIdx % floatSpots.length];
            const extraRing = Math.floor(floatIdx / floatSpots.length);
            const env = createEnvelopeMesh(letter.paperColor, letter.waxColor, 1.0);
            const basePos = spot.pos.clone();
            if (extraRing > 0) {
              basePos.x += (extraRing % 2 === 0 ? 1 : -1) * 0.42;
              basePos.y += extraRing * 0.28;
            }
            env.position.copy(basePos);
            env.rotation.copy(spot.rot);
            dynamicEnvelopesGroup.add(env);
            floatingEnvelopeEntries.push({
              mesh: env,
              basePos: basePos,
              baseRot: spot.rot.clone(),
              phase: floatIdx * 1.15
            });
            registerInteractive(env, {
              type: 'letter',
              letterId: letter.id,
              label: `Carta flutuante: ${letter.recipient || 'Sem destinatário'}`
            });
            floatIdx++;
          }
        });

        updateLetterUI();
      }

      // =========================================================================
      // 8. SMOOTH ORBIT CAMERA RIG WITH COLLISION LIMITS & POIs
      // =========================================================================
      const POIS = {
        original:  { target: new THREE.Vector3(0.1, 1.15, -0.15), spherical: { radius: 6.25, theta: 0.04, phi: 1.44 } },
        balcao:    { target: new THREE.Vector3(0.35, 0.25, 0.95), spherical: { radius: 2.85, theta: 0.12, phi: 1.12 } },
        maquina:   { target: new THREE.Vector3(-2.35, 0.85, 0.15), spherical: { radius: 2.95, theta: -0.32, phi: 1.32 } },
        escaninho: { target: new THREE.Vector3(-1.55, 2.32, -0.52), spherical: { radius: 3.15, theta: -0.18, phi: 1.48 } },
        carteiro:  { target: new THREE.Vector3(1.38, 1.05, -0.25), spherical: { radius: 2.85, theta: 0.35, phi: 1.42 } },
        trilhas:   { target: new THREE.Vector3(0.05, 1.95, 0.05), spherical: { radius: 4.5, theta: 0.0, phi: 1.38 } }
      };

      const camState = {
        target: POIS.original.target.clone(),
        goalTarget: POIS.original.target.clone(),
        radius: POIS.original.spherical.radius,
        goalRadius: POIS.original.spherical.radius,
        theta: POIS.original.spherical.theta,
        goalTheta: POIS.original.spherical.theta,
        phi: POIS.original.spherical.phi,
        goalPhi: POIS.original.spherical.phi
      };

      function goToPOI(name) {
        const p = POIS[name] || POIS.original;
        camState.goalTarget.copy(p.target);
        camState.goalRadius = p.spherical.radius;
        camState.goalTheta = p.spherical.theta;
        camState.goalPhi = p.spherical.phi;
      }

      function updateCamera() {
        const lerp = appState.reducedMotion ? 0.25 : 0.09;
        camState.target.lerp(camState.goalTarget, lerp);
        camState.radius += (camState.goalRadius - camState.radius) * lerp;
        camState.theta += (camState.goalTheta - camState.theta) * lerp;
        camState.phi += (camState.goalPhi - camState.phi) * lerp;

        const sinPhi = Math.sin(camState.phi);
        const x = camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta);
        const y = Math.max(0.22, camState.target.y + camState.radius * Math.cos(camState.phi));
        const z = Math.min(8.2, Math.max(-2.1, camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta)));
        camera.position.set(x, y, z);
        camera.lookAt(camState.target);
      }

      // Pointer / Touch orbit + Raycasting
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      const hoverPill = env.$('hover-pill');

      let isDragging = false;
      let dragMoved = false;
      let prevX = 0;
      let prevY = 0;
      let activeTouches = new Map();
      let lastPinchDist = 0;

      function clampCameraGoals() {
        camState.goalTheta = Math.max(-1.08, Math.min(1.08, camState.goalTheta));
        camState.goalPhi = Math.max(0.75, Math.min(1.66, camState.goalPhi));
        camState.goalRadius = Math.max(2.1, Math.min(8.4, camState.goalRadius));
      }

      function getHit(clientX, clientY) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(interactiveMeshes, false);
        return hits.length > 0 ? hits[0].object.userData.interactive : null;
      }

      renderer.domElement.addEventListener('pointerdown', (e) => {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size === 1) {
          isDragging = true;
          dragMoved = false;
          prevX = e.clientX;
          prevY = e.clientY;
        } else if (activeTouches.size === 2) {
          const pts = Array.from(activeTouches.values());
          lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
      });

      renderer.domElement.addEventListener('pointermove', (e) => {
        if (activeTouches.has(e.pointerId)) {
          activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (activeTouches.size === 2) {
          const pts = Array.from(activeTouches.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (lastPinchDist > 0) {
            camState.goalRadius -= (dist - lastPinchDist) * 0.014;
            clampCameraGoals();
          }
          lastPinchDist = dist;
          dragMoved = true;
          return;
        }

        if (isDragging) {
          const dx = e.clientX - prevX;
          const dy = e.clientY - prevY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
          camState.goalTheta -= dx * 0.0048;
          camState.goalPhi -= dy * 0.0042;
          clampCameraGoals();
          prevX = e.clientX;
          prevY = e.clientY;
          hoverPill.classList.remove('show');
        } else if (e.pointerType === 'mouse') {
          const hit = getHit(e.clientX, e.clientY);
          if (hit) {
            renderer.domElement.style.cursor = 'pointer';
            hoverPill.textContent = hit.label;
            hoverPill.style.left = e.clientX + 'px';
            hoverPill.style.top = e.clientY + 'px';
            hoverPill.classList.add('show');
          } else {
            renderer.domElement.style.cursor = 'grab';
            hoverPill.classList.remove('show');
          }
        }
      });

      function onPointerEnd(e) {
        activeTouches.delete(e.pointerId);
        if (activeTouches.size < 2) lastPinchDist = 0;
        if (isDragging && !dragMoved && activeTouches.size === 0) {
          const hit = getHit(e.clientX, e.clientY);
          if (hit) handleSceneInteraction(hit);
        }
        if (activeTouches.size === 0) isDragging = false;
      }

      renderer.domElement.addEventListener('pointerup', onPointerEnd);
      renderer.domElement.addEventListener('pointercancel', onPointerEnd);

      renderer.domElement.addEventListener('wheel', (e) => {
        e.preventDefault();
        camState.goalRadius += e.deltaY * 0.0032;
        clampCameraGoals();
      }, { passive: false });

      // =========================================================================
      // 9. INTERACTIVE ACTIONS, HISTORY & PERSISTENCE
      // =========================================================================
      let captionTimer = null;
      function showCaption(msg) {
        if (!appState.captionsEnabled) return;
        const bar = env.$('caption-bar');
        bar.textContent = msg;
        bar.classList.add('show');
        clearTimeout(captionTimer);
        captionTimer = env.timeout(() => bar.classList.remove('show'), 3200);
      }

      function addSessionLog(desc) {
        const now = new Date();
        const ts = now.toTimeString().slice(0, 8);
        appState.sessionLog.push(`[${ts}] ${desc}`);
        if (appState.sessionLog.length > 60) appState.sessionLog.shift();
        const box = env.$('session-log');
        box.textContent = appState.sessionLog.join('\n');
        box.scrollTop = box.scrollHeight;
      }

      function saveLocalState() {
        try {
          const cleanLetters = appState.letters.map((l) => ({
            ...l,
            audioUrl: null // Blob URLs are session-scoped
          }));
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            letters: cleanLetters,
            atmosphere: appState.atmosphere
          }));
        } catch (err) {
          // Ignore storage errors in sandboxed contexts
        }
      }

      function loadLocalState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.letters) && parsed.letters.length > 0) {
              appState.letters = parsed.letters;
              if (parsed.atmosphere) appState.atmosphere = parsed.atmosphere;
              return;
            }
          }
        } catch (err) {
          // Fallback to default
        }
        appState.letters = JSON.parse(JSON.stringify(DEFAULT_LETTERS));
      }

      function pushHistory() {
        const snap = JSON.stringify(appState.letters.map((l) => ({ ...l, audioUrl: null })));
        appState.history = appState.history.slice(0, appState.historyIndex + 1);
        appState.history.push(snap);
        if (appState.history.length > 25) appState.history.shift();
        appState.historyIndex = appState.history.length - 1;
        updateHistoryButtons();
      }

      function updateHistoryButtons() {
        env.$('btn-undo').disabled = appState.historyIndex <= 0;
        env.$('btn-redo').disabled = appState.historyIndex >= appState.history.length - 1;
      }

      function undo() {
        if (appState.historyIndex <= 0) return;
        appState.historyIndex--;
        appState.letters = JSON.parse(appState.history[appState.historyIndex]);
        rebuildDynamicEnvelopes();
        saveLocalState();
        updateHistoryButtons();
        audio.playSfx('paper');
        showCaption('Ação anterior restaurada.');
      }

      function redo() {
        if (appState.historyIndex >= appState.history.length - 1) return;
        appState.historyIndex++;
        appState.letters = JSON.parse(appState.history[appState.historyIndex]);
        rebuildDynamicEnvelopes();
        saveLocalState();
        updateHistoryButtons();
        audio.playSfx('paper');
        showCaption('Ação refeita.');
      }

      function triggerMachinePulse() {
        appState.machineEnergy = 1.65;
        leverPivot.rotation.z = 0.42;
        env.timeout(() => { leverPivot.rotation.z = -0.35; }, 520);
        audio.playSfx('machine');
        showCaption('Som de engrenagens de latão e faíscas percorrendo as trilhas douradas.');
        addSessionLog('Acionou a máquina postal de latão.');
      }

      function toggleCandles() {
        appState.candlesLit = !appState.candlesLit;
        candleFlames.forEach((f) => { f.mesh.visible = appState.candlesLit; });
        applyAtmosphere(appState.atmosphere);
        audio.playSfx('chime');
        showCaption(appState.candlesLit ? 'Chamas das velas acesas.' : 'Velas suavizadas — luz apenas das trilhas.');
        addSessionLog(appState.candlesLit ? 'Acendeu as velas do balcão.' : 'Apagou as velas do balcão.');
      }

      function handleSceneInteraction(hit) {
        if (hit.type === 'write') {
          goToPOI('balcao');
          openLetterModal(null);
        } else if (hit.type === 'machine') {
          goToPOI('maquina');
          triggerMachinePulse();
        } else if (hit.type === 'candles') {
          toggleCandles();
        } else if (hit.type === 'slot') {
          goToPOI('escaninho');
          const inSlot = appState.letters.filter((l) => l.dest === 'slot' && l.slotIndex === hit.slotIndex);
          if (inSlot.length > 0) {
            openLetterModal(inSlot[inSlot.length - 1].id);
          } else {
            openLetterModal(null, 'slot', hit.slotIndex);
          }
        } else if (hit.type === 'letter') {
          openLetterModal(hit.letterId);
        } else if (hit.type === 'archive') {
          openDrawer();
          showCaption('Caixa de guarda aberta no painel lateral.');
        } else if (hit.type === 'postman') {
          goToPOI('carteiro');
          postmanNodTimer = 1.4;
          audio.playSfx('chime');
          showCaption('O carteiro acena com calma: "Você pode escrever, guardar ou simplesmente não enviar."');
          addSessionLog('Interagiu com o carteiro.');
        }
      }

      // =========================================================================
      // 10. ATMOSPHERE & PERFORMANCE PROFILES
      // =========================================================================
      function applyAtmosphere(preset) {
        appState.atmosphere = preset;
        const candleMult = appState.candlesLit ? 1.0 : 0.08;
        if (preset === 'velas') {
          scene.background.set('#120a06');
          scene.fog.color.set('#160c07');
          hemiLight.color.set('#ffd599');
          hemiLight.intensity = 0.48;
          keyLight.color.set('#ffcb85');
          keyLight.intensity = 0.95;
          candleRightLight.intensity = 1.85 * candleMult;
          candleCenterLight.intensity = 1.35 * candleMult;
          rimLight.color.set('#5d7fa8');
          rimLight.intensity = 0.55;
        } else if (preset === 'ambar') {
          scene.background.set('#0c0604');
          scene.fog.color.set('#120805');
          hemiLight.color.set('#e89948');
          hemiLight.intensity = 0.34;
          keyLight.color.set('#ff9e3d');
          keyLight.intensity = 0.72;
          candleRightLight.intensity = 2.35 * candleMult;
          candleCenterLight.intensity = 1.75 * candleMult;
          rimLight.color.set('#8f4c1c');
          rimLight.intensity = 0.42;
        } else if (preset === 'amanhecer') {
          scene.background.set('#1c1824');
          scene.fog.color.set('#221c29');
          hemiLight.color.set('#d8e2ff');
          hemiLight.intensity = 0.76;
          keyLight.color.set('#ffe4c2');
          keyLight.intensity = 1.2;
          candleRightLight.intensity = 1.15 * candleMult;
          candleCenterLight.intensity = 0.9 * candleMult;
          rimLight.color.set('#88b3e8');
          rimLight.intensity = 0.95;
        }
        saveLocalState();
      }

      function applyQuality(profile) {
        appState.quality = profile;
        const dpr = window.devicePixelRatio || 1;
        if (profile === 'baixo') {
          renderer.setPixelRatio(Math.min(dpr, 1));
          renderer.shadowMap.enabled = false;
          sparkInst.count = 28;
        } else if (profile === 'medio') {
          renderer.setPixelRatio(Math.min(dpr, 1.5));
          renderer.shadowMap.enabled = true;
          sparkInst.count = 56;
        } else {
          renderer.setPixelRatio(Math.min(dpr, 2));
          renderer.shadowMap.enabled = true;
          sparkInst.count = SPARK_COUNT;
        }
      }

      // =========================================================================
      // 11. LETTER STUDIO (WRITE, DRAW, RECORD VOICE)
      // =========================================================================
      const letterModal = env.$('letter-modal');
      const drawCanvas = env.$('draw-canvas');
      const drawCtx = drawCanvas.getContext('2d');
      let drawingActive = false;

      function resetDrawCanvas(bgHex, existingDataUrl) {
        drawCtx.fillStyle = bgHex || activePaperColor;
        drawCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
        hasDrawing = false;
        if (existingDataUrl) {
          const img = new Image();
          img.onload = () => {
            drawCtx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
            hasDrawing = true;
          };
          img.src = existingDataUrl;
        }
      }

      function getCanvasPt(e) {
        const rect = drawCanvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * drawCanvas.width,
          y: ((e.clientY - rect.top) / rect.height) * drawCanvas.height
        };
      }

      drawCanvas.addEventListener('pointerdown', (e) => {
        drawingActive = true;
        hasDrawing = true;
        const pt = getCanvasPt(e);
        drawCtx.strokeStyle = activeInkColor;
        drawCtx.lineWidth = 3.2;
        drawCtx.lineCap = 'round';
        drawCtx.lineJoin = 'round';
        drawCtx.beginPath();
        drawCtx.moveTo(pt.x, pt.y);
      });
      drawCanvas.addEventListener('pointermove', (e) => {
        if (!drawingActive) return;
        const pt = getCanvasPt(e);
        drawCtx.lineTo(pt.x, pt.y);
        drawCtx.stroke();
      });
      env.listen('pointerup', () => { drawingActive = false; });

      function setModalTab(tab) {
        ['write', 'draw', 'voice'].forEach((t) => {
          env.$('tab-' + t).classList.toggle('btn-active', t === tab);
          env.$('tab-' + t).setAttribute('aria-selected', String(t === tab));
          env.$('panel-' + t).style.display = t === tab ? 'block' : 'none';
        });
      }

      function setDestinationUI(dest) {
        activeDest = dest;
        env.qsa('.dest-card').forEach((c) => {
          c.classList.toggle('selected', c.dataset.dest === dest);
        });
        env.$('slot-picker-wrap').style.display = dest === 'slot' ? 'block' : 'none';
      }

      function openLetterModal(letterId, presetDest, presetSlot) {
        editingLetterId = letterId;
        const existing = letterId ? appState.letters.find((l) => l.id === letterId) : null;

        env.$('letter-modal-title').textContent = existing
          ? 'Reabrir ou Transformar Carta'
          : 'Nova Carta — Balcão de Escrita';
        env.$('inp-recipient').value = existing ? existing.recipient : '';
        env.$('inp-message').value = existing ? existing.message : '';
        activePaperColor = existing ? existing.paperColor : '#eeddc2';
        activeWaxColor = existing ? existing.waxColor : '#3a86d6';
        currentAudioUrl = existing ? existing.audioUrl : null;

        env.qsa('.paper-swatch').forEach((b) => b.classList.toggle('selected', b.dataset.paper === activePaperColor));
        env.qsa('.wax-swatch').forEach((b) => b.classList.toggle('selected', b.dataset.wax === activeWaxColor));

        const dest = existing ? existing.dest : (presetDest || 'floating');
        setDestinationUI(dest);
        env.$('sel-slot').value = String(existing ? (existing.slotIndex || 0) : (presetSlot || 0));
        env.$('btn-delete-letter').style.display = existing ? 'inline-flex' : 'none';

        const preview = env.$('voice-preview');
        if (currentAudioUrl) {
          preview.src = currentAudioUrl;
          preview.style.display = 'block';
          env.$('voice-status').textContent = 'Gravação anexada';
        } else {
          preview.style.display = 'none';
          env.$('voice-status').textContent = 'Pronto para gravar';
        }

        resetDrawCanvas(activePaperColor, existing ? existing.drawing : null);
        setModalTab('write');
        letterModal.classList.add('open');
        audio.playSfx('paper');
      }

      function closeLetterModal() {
        letterModal.classList.remove('open');
        if (isRecording && mediaRecorder) {
          mediaRecorder.stop();
        }
      }

      function saveLetterFromModal() {
        const recipient = env.$('inp-recipient').value.trim();
        const message = env.$('inp-message').value.trim();
        const slotIndex = parseInt(env.$('sel-slot').value, 10) || 0;
        const drawing = hasDrawing ? drawCanvas.toDataURL('image/png') : null;

        if (!recipient && !message && !drawing && !currentAudioUrl) {
          showCaption('Escreva uma palavra, faça um traço ou grave um som antes de selar.');
          return;
        }

        if (editingLetterId) {
          const idx = appState.letters.findIndex((l) => l.id === editingLetterId);
          if (idx >= 0) {
            appState.letters[idx] = {
              ...appState.letters[idx],
              recipient,
              message,
              paperColor: activePaperColor,
              waxColor: activeWaxColor,
              dest: activeDest,
              slotIndex,
              drawing,
              audioUrl: currentAudioUrl
            };
            addSessionLog(`Transformou carta (${activeDest === 'slot' ? SLOT_LABELS[slotIndex] : activeDest === 'floating' ? 'flutuante' : 'guardada sem enviar'}).`);
          }
        } else {
          appState.letters.push({
            id: 'ltr-' + Date.now(),
            recipient,
            message,
            paperColor: activePaperColor,
            waxColor: activeWaxColor,
            dest: activeDest,
            slotIndex,
            drawing,
            audioUrl: currentAudioUrl,
            createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
          });
          addSessionLog(`Criou e selou nova carta (${activeDest === 'slot' ? SLOT_LABELS[slotIndex] : activeDest === 'floating' ? 'flutuante' : 'guardada sem enviar'}).`);
        }

        pushHistory();
        rebuildDynamicEnvelopes();
        saveLocalState();
        closeLetterModal();
        audio.playSfx('seal');
        appState.machineEnergy = Math.max(appState.machineEnergy, 1.1);
        showCaption(
          activeDest === 'keep'
            ? 'Carta dobrada, selada e guardada na caixa fechada — sem envio.'
            : activeDest === 'slot'
              ? `Carta selada e colocada no Nicho ${slotIndex + 1} (${SLOT_LABELS[slotIndex]}).`
              : 'Carta dobrada, selada e solta nas trilhas luminosas.'
        );
      }

      // Voice Recording (Browser MediaRecorder with graceful fallback)
      env.$('btn-record-voice').addEventListener('click', async () => {
        const statusEl = env.$('voice-status');
        const btn = env.$('btn-record-voice');
        if (isRecording && mediaRecorder) {
          mediaRecorder.stop();
          return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
          statusEl.textContent = 'Gravação indisponível neste navegador.';
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioChunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = (ev) => { if (ev.data.size > 0) audioChunks.push(ev.data); };
          mediaRecorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const blob = new Blob(audioChunks, { type: 'audio/webm' });
            currentAudioUrl = URL.createObjectURL(blob);
            const prev = env.$('voice-preview');
            prev.src = currentAudioUrl;
            prev.style.display = 'block';
            isRecording = false;
            btn.textContent = '⏺ Gravar novamente';
            statusEl.textContent = 'Áudio salvo localmente na carta';
          };
          mediaRecorder.start();
          isRecording = true;
          btn.textContent = '⏹ Parar gravação';
          statusEl.textContent = 'Gravando...';
        } catch (err) {
          statusEl.textContent = 'Permissão de microfone não concedida.';
        }
      });

      // =========================================================================
      // 12. UI BINDINGS & DRAWER
      // =========================================================================
      function updateLetterUI() {
        env.$('letter-count').textContent = String(appState.letters.length);
        const list = env.$('drawer-letter-list');
        list.innerHTML = '';
        if (appState.letters.length === 0) {
          list.innerHTML = '<div style="font-size:0.76rem; color:var(--text-soft);">Nenhuma carta ainda. Clique no balcão ou em "Escrever Carta".</div>';
          return;
        }
        appState.letters.forEach((l) => {
          const item = document.createElement('div');
          item.className = 'letter-item';
          const destText = l.dest === 'floating'
            ? 'Flutuando nas trilhas'
            : l.dest === 'keep'
              ? 'Guardada sem enviar'
              : `Nicho ${(l.slotIndex || 0) + 1}: ${SLOT_LABELS[l.slotIndex || 0]}`;
          item.innerHTML = `
            <div class="letter-meta">
              <strong>${escapeHtml(l.recipient || 'Carta sem destinatário')}</strong>
              <span>${escapeHtml(destText)}</span>
            </div>
            <span class="wax-badge" style="background:${l.waxColor};" title="Selo de cera"></span>
          `;
          item.addEventListener('click', () => openLetterModal(l.id));
          list.appendChild(item);
        });
      }

      function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
      }

      function openDrawer() {
        const drawer = env.$('side-drawer');
        drawer.classList.add('open');
        env.$('btn-drawer').setAttribute('aria-expanded', 'true');
      }
      function closeDrawer() {
        const drawer = env.$('side-drawer');
        drawer.classList.remove('open');
        env.$('btn-drawer').setAttribute('aria-expanded', 'false');
      }

      function openConfirm(msg, onYes) {
        env.$('confirm-message').textContent = msg;
        pendingConfirmCallback = onYes;
        env.$('confirm-modal').classList.add('open');
      }
      function closeConfirm() {
        env.$('confirm-modal').classList.remove('open');
        pendingConfirmCallback = null;
      }

      // Wire buttons
      env.$('btn-new-letter').addEventListener('click', () => openLetterModal(null));
      env.$('btn-pulse-machine').addEventListener('click', triggerMachinePulse);
      env.$('btn-open-archive').addEventListener('click', openDrawer);
      env.$('btn-undo').addEventListener('click', undo);
      env.$('btn-redo').addEventListener('click', redo);
      env.$('btn-recenter').addEventListener('click', () => {
        goToPOI('original');
        showCaption('Câmera retornando ao enquadramento original.');
      });
      env.$('btn-contemplation').addEventListener('click', () => {
        __shell.classList.toggle('contemplation');
      });
      env.$('exit-contemplation').addEventListener('click', () => {
        __shell.classList.remove('contemplation');
      });
      env.$('btn-reset').addEventListener('click', () => {
        openConfirm('Deseja restaurar as cartas iniciais e o enquadramento padrão da agência?', () => {
          appState.letters = JSON.parse(JSON.stringify(DEFAULT_LETTERS));
          appState.candlesLit = true;
          candleFlames.forEach((f) => { f.mesh.visible = true; });
          applyAtmosphere('velas');
          env.$('atmosphere-select').value = 'velas';
          goToPOI('original');
          pushHistory();
          rebuildDynamicEnvelopes();
          saveLocalState();
          showCaption('Agência restaurada para o estado inicial.');
          addSessionLog('Restaurou a cena para o estado inicial.');
        });
      });

      env.$('btn-audio').addEventListener('click', (e) => {
        const on = audio.toggle();
        e.currentTarget.textContent = on ? 'Som: On' : 'Som: Off';
        e.currentTarget.setAttribute('aria-pressed', String(on));
        if (on) {
          audio.playSfx('chime');
          showCaption('Paisagem sonora suave ativada.');
        }
      });

      env.$('vol-ambient').addEventListener('input', (e) => {
        audio.setVolumes(e.target.value / 100, env.$('vol-sfx').value / 100);
      });
      env.$('vol-sfx').addEventListener('input', (e) => {
        audio.setVolumes(env.$('vol-ambient').value / 100, e.target.value / 100);
      });

      env.$('mode-select').addEventListener('change', (e) => {
        appState.mode = e.target.value;
        const guidedCard = env.$('guided-card');
        const medBox = env.$('mediation-box');
        guidedCard.classList.toggle('visible', appState.mode === 'orientada');
        medBox.style.display = appState.mode === 'mediacao' ? 'block' : 'none';
        if (appState.mode === 'orientada') {
          env.$('guided-text').textContent = GUIDED_PROMPTS[appState.promptIndex];
        }
        if (appState.mode === 'mediacao') openDrawer();
        addSessionLog(`Alterou para modo: ${appState.mode}.`);
      });

      env.$('atmosphere-select').addEventListener('change', (e) => {
        applyAtmosphere(e.target.value);
        addSessionLog(`Alterou iluminação para: ${e.target.value}.`);
      });

      env.$('quality-select').addEventListener('change', (e) => {
        applyQuality(e.target.value);
      });

      env.$('btn-drawer').addEventListener('click', () => {
        const drawer = env.$('side-drawer');
        if (drawer.classList.contains('open')) closeDrawer();
        else openDrawer();
      });
      env.$('btn-close-drawer').addEventListener('click', closeDrawer);

      env.qsa('.poi-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          goToPOI(btn.dataset.poi);
          addSessionLog(`Moveu câmera para ponto de interesse: ${btn.textContent}.`);
        });
      });

      env.$('btn-next-prompt').addEventListener('click', () => {
        appState.promptIndex = (appState.promptIndex + 1) % GUIDED_PROMPTS.length;
        env.$('guided-text').textContent = GUIDED_PROMPTS[appState.promptIndex];
      });
      env.$('btn-hide-prompt').addEventListener('click', () => {
        env.$('guided-card').classList.remove('visible');
      });

      env.$('btn-apply-prompt').addEventListener('click', () => {
        const txt = env.$('custom-prompt-input').value.trim();
        if (!txt) return;
        env.$('guided-text').textContent = txt;
        env.$('guided-card').classList.add('visible');
        addSessionLog('Exibiu convite personalizado de mediação.');
      });

      env.$('btn-export-json').addEventListener('click', () => {
        const payload = {
          ambiente: 'Correio das Palavras Não Ditas',
          exportadoEm: new Date().toISOString(),
          aviso: 'Registro puramente descritivo e voluntário, sem classificação diagnóstica.',
          cartas: appState.letters.map((l) => ({ ...l, audioUrl: undefined })),
          registroDescritivo: appState.sessionLog
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'correio_palavras_nao_ditas_registro.json';
        a.click();
        showCaption('Registro descritivo exportado em JSON.');
      });

      env.$('btn-export-png').addEventListener('click', () => {
        renderer.render(scene, camera);
        const a = document.createElement('a');
        a.href = renderer.domElement.toDataURL('image/png');
        a.download = 'correio_palavras_nao_ditas_cena.png';
        a.click();
        showCaption('Captura da cena salva em PNG.');
      });

      env.$('btn-wipe-data').addEventListener('click', () => {
        openConfirm('Apagar todas as cartas salvas localmente e limpar o registro desta sessão?', () => {
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
          appState.letters = [];
          appState.sessionLog = [];
          env.$('session-log').textContent = 'Registro limpo.';
          pushHistory();
          rebuildDynamicEnvelopes();
          showCaption('Todos os dados locais foram apagados.');
        });
      });

      // Accessibility toggles
      env.$('chk-reduced-motion').addEventListener('change', (e) => {
        appState.reducedMotion = e.target.checked;
        sparkInst.visible = !appState.reducedMotion;
      });
      env.$('chk-captions').addEventListener('change', (e) => {
        appState.captionsEnabled = e.target.checked;
      });
      env.$('chk-contrast').addEventListener('change', (e) => {
        appState.highContrast = e.target.checked;
        __shell.classList.toggle('high-contrast', appState.highContrast);
      });

      // Letter modal controls
      env.$('btn-close-letter-modal').addEventListener('click', closeLetterModal);
      env.$('btn-cancel-letter').addEventListener('click', closeLetterModal);
      env.$('btn-save-letter').addEventListener('click', saveLetterFromModal);
      env.$('btn-delete-letter').addEventListener('click', () => {
        if (!editingLetterId) return;
        const targetId = editingLetterId;
        openConfirm('Deseja descartar simbolicamente esta carta? Ela será removida da agência.', () => {
          appState.letters = appState.letters.filter((l) => l.id !== targetId);
          pushHistory();
          rebuildDynamicEnvelopes();
          saveLocalState();
          closeLetterModal();
          audio.playSfx('paper');
          showCaption('Carta descartada simbolicamente.');
          addSessionLog('Descartou simbolicamente uma carta.');
        });
      });

      env.$('tab-write').addEventListener('click', () => setModalTab('write'));
      env.$('tab-draw').addEventListener('click', () => setModalTab('draw'));
      env.$('tab-voice').addEventListener('click', () => setModalTab('voice'));
      env.$('btn-clear-draw').addEventListener('click', () => resetDrawCanvas(activePaperColor, null));

      env.qsa('.ink-swatch').forEach((b) => {
        b.addEventListener('click', () => {
          activeInkColor = b.dataset.ink;
          env.qsa('.ink-swatch').forEach((x) => x.classList.toggle('selected', x === b));
        });
      });
      env.qsa('.paper-swatch').forEach((b) => {
        b.addEventListener('click', () => {
          activePaperColor = b.dataset.paper;
          env.qsa('.paper-swatch').forEach((x) => x.classList.toggle('selected', x === b));
          if (!hasDrawing) resetDrawCanvas(activePaperColor, null);
        });
      });
      env.qsa('.wax-swatch').forEach((b) => {
        b.addEventListener('click', () => {
          activeWaxColor = b.dataset.wax;
          env.qsa('.wax-swatch').forEach((x) => x.classList.toggle('selected', x === b));
        });
      });
      env.qsa('.dest-card').forEach((c) => {
        c.addEventListener('click', () => setDestinationUI(c.dataset.dest));
      });

      // Help & Confirm modals
      const helpModal = env.$('help-modal');
      env.$('btn-help').addEventListener('click', () => helpModal.classList.add('open'));
      env.$('btn-close-help').addEventListener('click', () => helpModal.classList.remove('open'));
      env.$('btn-ok-help').addEventListener('click', () => helpModal.classList.remove('open'));
      env.$('btn-close-confirm').addEventListener('click', closeConfirm);
      env.$('btn-confirm-no').addEventListener('click', closeConfirm);
      env.$('btn-confirm-yes').addEventListener('click', () => {
        const cb = pendingConfirmCallback;
        closeConfirm();
        if (cb) cb();
      });

      // Keyboard shortcuts
      env.listen('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redo();
        } else if (e.key.toLowerCase() === 'r') {
          goToPOI('original');
        } else if (e.key.toLowerCase() === 'c') {
          __shell.classList.toggle('contemplation');
        } else if (e.key.toLowerCase() === 'm') {
          env.$('btn-audio').click();
        } else if (e.key === 'ArrowLeft') {
          camState.goalTheta -= 0.1; clampCameraGoals();
        } else if (e.key === 'ArrowRight') {
          camState.goalTheta += 0.1; clampCameraGoals();
        } else if (e.key === 'ArrowUp') {
          camState.goalPhi -= 0.08; clampCameraGoals();
        } else if (e.key === 'ArrowDown') {
          camState.goalPhi += 0.08; clampCameraGoals();
        } else if (e.key === 'Escape') {
          closeLetterModal();
          helpModal.classList.remove('open');
          closeConfirm();
          closeDrawer();
        }
      });

      // Resize handling
      env.listen('resize', () => {
        camera.aspect = env.W() / env.H();
        camera.updateProjectionMatrix();
        renderer.setSize(env.W(), env.H());
      });

      // =========================================================================
      // 13. MAIN ANIMATION LOOP
      // =========================================================================
      const clock = new THREE.Clock();
      const sparkDummy = new THREE.Object3D();
      const sparkPt = new THREE.Vector3();
      let postmanNodTimer = 0;

      function animate() {
        env.raf(animate);
        if (document.hidden) return;

        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        const motionMult = appState.reducedMotion ? 0.0 : 1.0;

        // Smooth camera
        updateCamera();

        // Machine energy decay & gear rotation
        appState.machineEnergy += (0.45 - appState.machineEnergy) * Math.min(1, dt * 1.6);
        machineLight.intensity = 2.0 + appState.machineEnergy * 1.15 + Math.sin(t * 4.5) * 0.14 * motionMult;
        matGlowGold.emissiveIntensity = 1.8 + appState.machineEnergy * 0.9;

        machineGears.forEach((g) => {
          g.mesh.rotation.z += dt * g.speed * (0.6 + appState.machineEnergy) * motionMult;
        });

        // Candle flicker
        if (appState.candlesLit) {
          candleFlames.forEach((f) => {
            const flick = Math.sin(t * 7.5 + f.phase) * 0.08 * motionMult;
            f.mesh.scale.set(0.7 + flick * 0.5, 1.85 + flick * 1.4, 0.7 + flick * 0.5);
            f.mesh.position.y = f.baseY + flick * 0.04;
          });
        }

        // Floating envelopes gentle buoyancy
        floatingEnvelopeEntries.forEach((entry) => {
          const bob = Math.sin(t * 1.45 + entry.phase) * 0.08 * motionMult;
          const sway = Math.cos(t * 1.05 + entry.phase) * 0.06 * motionMult;
          entry.mesh.position.y = entry.basePos.y + bob;
          entry.mesh.rotation.z = entry.baseRot.z + sway;
        });

        // Golden sparks traveling along energy trails
        if (!appState.reducedMotion) {
          for (let i = 0; i < sparkInst.count; i++) {
            const sd = sparkData[i];
            sd.t = (sd.t + dt * sd.speed * (0.7 + appState.machineEnergy * 0.8)) % 1;
            trailCurves[sd.curveIdx].getPointAt(sd.t, sparkPt);
            sparkDummy.position.copy(sparkPt).addScaledVector(sd.jitter, 0.65);
            sparkDummy.quaternion.copy(camera.quaternion);
            const sc = 0.55 + Math.sin(sd.t * Math.PI) * 0.9;
            sparkDummy.scale.setScalar(sc);
            sparkDummy.updateMatrix();
            sparkInst.setMatrixAt(i, sparkDummy.matrix);
          }
          sparkInst.instanceMatrix.needsUpdate = true;
        }

        // Postman gentle breathing & nod
        postmanGroup.position.y = 0.02 + Math.sin(t * 1.6) * 0.015 * motionMult;
        if (postmanNodTimer > 0) {
          postmanNodTimer = Math.max(0, postmanNodTimer - dt);
          headGroup.rotation.x = Math.sin(postmanNodTimer * 6.5) * 0.14;
        } else {
          headGroup.rotation.x = Math.sin(t * 0.9) * 0.03 * motionMult;
          headGroup.rotation.y = Math.sin(t * 0.55) * 0.08 * motionMult;
        }

        renderer.render(scene, camera);
      }

      // =========================================================================
      // 14. INITIALIZE
      // =========================================================================
      loadLocalState();
      env.$('atmosphere-select').value = appState.atmosphere;
      applyAtmosphere(appState.atmosphere);
      applyQuality('auto');
      rebuildDynamicEnvelopes();
      pushHistory();
      // respeita a preferência de movimento reduzido do sistema
      try {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const reduce = env.$('chk-reduced-motion');
          reduce.checked = true;
          reduce.dispatchEvent(new Event('change'));
        }
      } catch (e) { /* sem matchMedia */ }
      animate();
    })();

  return () => { __scene.dispose(); __runtime.dispose(); };
}
