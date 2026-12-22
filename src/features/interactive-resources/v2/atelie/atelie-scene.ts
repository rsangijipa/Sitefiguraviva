// @ts-nocheck — cena portada do HTML "Ateliê do Gesto Lento"; o motor é legado e foi preservado.
import { createLegacyRuntime, createSceneEnv, type SceneEnv } from "../universe/legacy/three-legacy";

/** Monta a cena dentro de `root` (que contém a marcação com os ids que o motor espera). Devolve a limpeza. */
export function mount(root: HTMLElement): () => void {
  const __runtime = createLegacyRuntime();
  const THREE = __runtime.THREE;
  const __scene = createSceneEnv(root);
  const env: SceneEnv = __scene.env;

(function () {
      'use strict';

      // =========================================================================
      // 1. STATE & PHENOMENOLOGICAL TEXTS
      // =========================================================================
      const APP_STATE = {
        activeResource: 1,       // 1 = Torno & Forma Livre, 2 = Prática Guiada & Marcas
        activeTool: 'shape',     // 'shape' | 'smooth' | 'carve'
        scope: 'ring',           // 'ring' (Faixa Inteira) | 'local' (Toque Local Assimétrico)
        carvePattern: 'groove',  // 'groove' | 'wave' | 'leaf' | 'spiral'
        intensity: 0.55,
        wheelSpinning: true,
        wheelSpeed: 0.42,        // 0..1 normalized
        selectedBand: 22,        // Keyboard band index (0..N_RINGS-1)
        lightPresetIndex: 0,
        contemplationMode: false,
        audioEnabled: false,
        practiceStep: 0,
        shelfPieces: []
      };

      const TOOL_REFLECTIONS = {
        shape: '"Arraste para dentro ou para fora com calma. Perceba como a parede de barro cede ao seu ritmo, mesmo quando fica assimétrica."',
        smooth: '"Passe a esponja úmida sobre as regiões que deseja suavizar. Alisar não apaga a história da peça; apenas acalma a superfície."',
        carve: '"Toque a argila com a esteca de madeira ou com um carimbo botânico. Deixar marca é afirmar presença sem precisar de perfeição."',
        reset: '"A argila volta ao centro da bancada, pronta para outro começo. Nada foi perdido: o gesto já aconteceu."'
      };

      const PRACTICE_STEPS = [
        {
          title: '1. Chegar — Luz e Presença',
          desc: 'Observe a luz lateral tocando a bancada de madeira e o barro ainda quieto. Respire fundo uma vez antes do primeiro toque.',
          recommendTool: 'shape'
        },
        {
          title: '2. Tocar — O Primeiro Gesto',
          desc: 'Com a ferramenta Modelar (1), faça um único gesto lento na parede da argila. Note a resposta imediata entre sua pressão e a forma que surge.',
          recommendTool: 'shape'
        },
        {
          title: '3. Experimentar — Marcar sem Julgar',
          desc: 'Ative Marcar com Esteca (3) ou o Toque Local. Experimente deixar um sulco visível ou um contorno irregular sem tentar consertar de imediato.',
          recommendTool: 'carve'
        },
        {
          title: '4. Acolher — Água e Suavidade',
          desc: 'Com Alisar com Água (2), passe a esponja apenas onde sentir vontade. Olhe para as curvas e marcas que ficaram como parte viva da peça.',
          recommendTool: 'smooth'
        },
        {
          title: '5. Encerrar — Guardar ou Recomeçar',
          desc: 'Sua peça guarda o tempo do seu gesto. Você pode guardá-la na Estante 3D do Ateliê com uma palavra, fotografá-la ou recomeçar quando quiser.',
          recommendTool: 'shape'
        }
      ];

      const LIGHT_PRESETS = [
        {
          name: 'Sol da Tarde',
          dotClass: 'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
          keyColor: 0xffb870,
          keyIntensity: 2.35,
          hemiSky: 0xffe4c4,
          hemiGround: 0x3b281c,
          hemiIntensity: 0.62,
          fogColor: 0x1a130e,
          exposure: 1.12
        },
        {
          name: 'Manhã Clara',
          dotClass: 'bg-sky-300 shadow-[0_0_8px_#7dd3fc]',
          keyColor: 0xfff3e0,
          keyIntensity: 2.45,
          hemiSky: 0xdbeafe,
          hemiGround: 0x443527,
          hemiIntensity: 0.78,
          fogColor: 0x1e2022,
          exposure: 1.18
        },
        {
          name: 'Lamparina Noturna',
          dotClass: 'bg-orange-500 shadow-[0_0_8px_#f97316]',
          keyColor: 0xff8c42,
          keyIntensity: 2.1,
          hemiSky: 0x6b442a,
          hemiGround: 0x18100b,
          hemiIntensity: 0.42,
          fogColor: 0x100b08,
          exposure: 0.98
        }
      ];

      function showToast(msg) {
        const el = env.$('toast-msg');
        if (!el) return;
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(showToast._timer);
        showToast._timer = env.timeout(() => {
          el.style.opacity = '0';
        }, 2800);
      }

      // =========================================================================
      // 2. WEB AUDIO API — PROCEDURAL STUDIO & TACTILE ASMR SYNTHESIZER
      // =========================================================================
      class CeramicAudioEngine {
        constructor() {
          this.ctx = null;
          this.masterGain = null;
          this.contactGain = null;
          this.contactFilter = null;
          this.isReady = false;
        }

        init() {
          if (this.isReady) return;
          try {
            this.ctx = env.audio();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = APP_STATE.audioEnabled ? 0.45 : 0.0;
            this.masterGain.connect(this.ctx.destination);

            // Create 2-second pink/brown noise buffer for continuous studio ambience & clay contact
            const bufferSize = this.ctx.sampleRate * 2;
            const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            let lastOut = 0.0;
            for (let i = 0; i < bufferSize; i++) {
              const white = Math.random() * 2 - 1;
              data[i] = (lastOut + (0.04 * white)) / 1.04;
              lastOut = data[i];
              data[i] *= 1.8;
            }

            // Subtle room air / window breeze ambience
            const ambSource = this.ctx.createBufferSource();
            ambSource.buffer = noiseBuffer;
            ambSource.loop = true;
            const ambFilter = this.ctx.createBiquadFilter();
            ambFilter.type = 'lowpass';
            ambFilter.frequency.value = 165;
            const ambGain = this.ctx.createGain();
            ambGain.gain.value = 0.08;
            ambSource.connect(ambFilter);
            ambFilter.connect(ambGain);
            ambGain.connect(this.masterGain);
            ambSource.start();

            // Tactile contact loop (modulated dynamically during clay touch)
            const contactSource = this.ctx.createBufferSource();
            contactSource.buffer = noiseBuffer;
            contactSource.loop = true;
            this.contactFilter = this.ctx.createBiquadFilter();
            this.contactFilter.type = 'bandpass';
            this.contactFilter.frequency.value = 380;
            this.contactFilter.Q.value = 2.5;
            this.contactGain = this.ctx.createGain();
            this.contactGain.gain.value = 0.0001;

            contactSource.connect(this.contactFilter);
            this.contactFilter.connect(this.contactGain);
            this.contactGain.connect(this.masterGain);
            contactSource.start();

            this.isReady = true;
          } catch (e) {
            // Ignore audio errors if blocked
          }
        }

        resumeIfNeeded() {
          if (!this.isReady) this.init();
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
          }
        }

        setMuted(muted) {
          APP_STATE.audioEnabled = !muted;
          if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(APP_STATE.audioEnabled ? 0.45 : 0.0, this.ctx.currentTime, 0.08);
          }
        }

        updateContactSound(active, tool, speedNorm) {
          if (!this.isReady || !this.ctx || !APP_STATE.audioEnabled) return;
          const now = this.ctx.currentTime;
          if (!active) {
            this.contactGain.gain.setTargetAtTime(0.0001, now, 0.08);
            return;
          }
          const v = Math.min(1.0, Math.max(0.15, speedNorm));
          if (tool === 'shape') {
            this.contactFilter.frequency.setTargetAtTime(250 + v * 240, now, 0.05);
            this.contactFilter.Q.setTargetAtTime(2.2, now, 0.05);
            this.contactGain.gain.setTargetAtTime(0.18 * v, now, 0.04);
          } else if (tool === 'smooth') {
            this.contactFilter.frequency.setTargetAtTime(680 + v * 520, now, 0.05);
            this.contactFilter.Q.setTargetAtTime(1.6, now, 0.05);
            this.contactGain.gain.setTargetAtTime(0.14 * v, now, 0.04);
          } else if (tool === 'carve') {
            this.contactFilter.frequency.setTargetAtTime(980 + v * 760, now, 0.03);
            this.contactFilter.Q.setTargetAtTime(4.0, now, 0.03);
            this.contactGain.gain.setTargetAtTime(0.22 * v, now, 0.03);
          }
        }

        playSoftKneadSound() {
          this.resumeIfNeeded();
          if (!this.isReady || !this.ctx || !APP_STATE.audioEnabled) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(108, now);
          osc.frequency.exponentialRampToValueAtTime(52, now + 0.35);
          gain.gain.setValueAtTime(0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.4);
        }

        playWaterDipSound() {
          this.resumeIfNeeded();
          if (!this.isReady || !this.ctx || !APP_STATE.audioEnabled) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(690, now + 0.14);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.18);
        }
      }

      const audioEngine = new CeramicAudioEngine();

      // =========================================================================
      // 3. THREE.JS SCENE, CAMERA, LIGHTING & PBR TEXTURE INITIALIZATION
      // =========================================================================
      const container = env.$('canvas-container');
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x1a130e);
      scene.fog = new THREE.FogExp2(0x1a130e, 0.085);

      const camera = new THREE.PerspectiveCamera(38, env.W() / env.H(), 0.1, 30);
      const cameraRig = {
        theta: 0.18,
        phi: 1.16,
        radius: 2.38,
        target: new THREE.Vector3(0, 0.34, 0),
        desiredTheta: 0.18,
        desiredPhi: 1.16,
        desiredRadius: 2.38,
        desiredTarget: new THREE.Vector3(0, 0.34, 0)
      };

      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(env.W(), env.H());
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(renderer.domElement);

      // Build textures from preloaded embedded <img> tags with procedural fallback
      function createTextureFromImgElement(imgId, repeatX, repeatY, fallbackColor) {
        const cnv = document.createElement('canvas');
        cnv.width = 512;
        cnv.height = 512;
        const ctx = cnv.getContext('2d');
        ctx.fillStyle = fallbackColor;
        ctx.fillRect(0, 0, 512, 512);
        // Add subtle organic grain fallback
        for (let i = 0; i < 6000; i++) {
          ctx.fillStyle = (i % 2 === 0) ? 'rgba(255,230,210,0.04)' : 'rgba(20,10,5,0.05)';
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }

        const tex = new THREE.CanvasTexture(cnv);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.encoding = THREE.sRGBEncoding;

        const imgEl = env.$(imgId);
        const drawImg = () => {
          try {
            if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
              ctx.drawImage(imgEl, 0, 0, 512, 512);
              tex.needsUpdate = true;
            }
          } catch (e) {}
        };
        if (imgEl) {
          if (imgEl.complete) drawImg();
          else imgEl.addEventListener('load', drawImg);
        }
        return tex;
      }

      const clayAlbedoTex = createTextureFromImgElement('tex-clay-src', 2.5, 2.0, '#b55938');
      const woodAlbedoTex = createTextureFromImgElement('tex-wood-src', 2.0, 1.2, '#6e472b');

      // Lighting Setup: Dramatic Lateral Window Light + Soft Studio Fill
      const hemiLight = new THREE.HemisphereLight(0xffe4c4, 0x3b281c, 0.62);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffb870, 2.35);
      keyLight.position.set(-3.4, 2.35, 1.35);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 2048;
      keyLight.shadow.mapSize.height = 2048;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 10;
      const d = 1.65;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0x70acca, 0.55, 5.5);
      rimLight.position.set(1.9, 1.4, -1.3);
      scene.add(rimLight);

      const warmBounceLight = new THREE.PointLight(0xd97742, 0.48, 3.5);
      warmBounceLight.position.set(0.4, 0.35, 1.2);
      scene.add(warmBounceLight);

      // =========================================================================
      // 4. STUDIO ARCHITECTURE, WORKBENCH & INTERACTIVE 3D PROPS
      // =========================================================================
      const studioGroup = new THREE.Group();
      scene.add(studioGroup);

      // 4.1 Rustic Hardwood Workbench
      const benchMat = new THREE.MeshStandardMaterial({
        map: woodAlbedoTex,
        roughness: 0.78,
        metalness: 0.04,
        bumpMap: woodAlbedoTex,
        bumpScale: 0.012
      });
      const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.65), benchMat);
      benchTop.position.set(0, -0.06, 0);
      benchTop.receiveShadow = true;
      studioGroup.add(benchTop);

      // Subtle clay dust patch on the workbench around the wheel
      const dustPatchGeo = new THREE.CircleGeometry(0.55, 48);
      dustPatchGeo.rotateX(-Math.PI / 2);
      const dustPatchMat = new THREE.MeshStandardMaterial({
        color: 0xa8583b,
        roughness: 0.95,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      });
      const dustPatch = new THREE.Mesh(dustPatchGeo, dustPatchMat);
      dustPatch.position.set(0, 0.002, 0.02);
      studioGroup.add(dustPatch);

      // 4.2 Rotating Wooden Banding Wheel (Torno Manual de Mesa)
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 0, 0);
      studioGroup.add(wheelGroup);

      const wheelBaseMat = new THREE.MeshStandardMaterial({
        color: 0x3b2d24,
        roughness: 0.65,
        metalness: 0.25
      });
      const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 48), wheelBaseMat);
      wheelBase.position.y = 0.025;
      wheelBase.castShadow = true;
      wheelBase.receiveShadow = true;
      studioGroup.add(wheelBase);

      const wheelHeadMat = new THREE.MeshStandardMaterial({
        map: woodAlbedoTex,
        color: 0x9c6b49,
        roughness: 0.62,
        metalness: 0.08
      });
      const wheelHead = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.036, 64), wheelHeadMat);
      wheelHead.position.y = 0.072;
      wheelHead.castShadow = true;
      wheelHead.receiveShadow = true;
      wheelGroup.add(wheelHead);

      // Concentric centering grooves on the banding wheel
      [0.12, 0.20, 0.28].forEach((radius) => {
        const ringGeo = new THREE.RingGeometry(radius - 0.003, radius + 0.003, 64);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x422a1b, transparent: true, opacity: 0.45 });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.y = 0.091;
        wheelGroup.add(ringMesh);
      });

      // 4.3 Interactive Workbench Props (Clickable 3D Tools!)
      const interactiveProps = [];

      // Raw Linen Cloth on the Left
      const linenGeo = new THREE.BoxGeometry(0.76, 0.012, 0.56, 16, 1, 16);
      const posAttr = linenGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        posAttr.setY(i, posAttr.getY(i) + Math.sin(vx * 14) * 0.004 + Math.cos(vz * 12) * 0.003);
      }
      linenGeo.computeVertexNormals();
      const linenMat = new THREE.MeshStandardMaterial({ color: 0xc8b9a6, roughness: 0.92 });
      const linenMesh = new THREE.Mesh(linenGeo, linenMat);
      linenMesh.position.set(-0.68, 0.006, 0.14);
      linenMesh.rotation.y = 0.08;
      linenMesh.receiveShadow = true;
      studioGroup.add(linenMesh);

      // Water Bowl & Porous Sea Sponge (Left Prop -> Activates 'smooth' tool)
      const smoothPropGroup = new THREE.Group();
      smoothPropGroup.position.set(-0.64, 0.012, 0.12);
      smoothPropGroup.userData = { propTool: 'smooth', label: 'Alisar com Água e Esponja' };
      studioGroup.add(smoothPropGroup);

      const bowlMat = new THREE.MeshStandardMaterial({
        map: clayAlbedoTex,
        color: 0x9e5136,
        roughness: 0.68
      });
      const bowlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.095, 0.095, 36, 1, true), bowlMat);
      bowlOuter.material.side = THREE.DoubleSide;
      bowlOuter.position.set(0.08, 0.048, -0.04);
      bowlOuter.castShadow = true;
      smoothPropGroup.add(bowlOuter);

      const waterSurfaceGeo = new THREE.CircleGeometry(0.128, 36);
      waterSurfaceGeo.rotateX(-Math.PI / 2);
      const waterSurfaceMat = new THREE.MeshStandardMaterial({
        color: 0x507d8a,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.82
      });
      const waterSurface = new THREE.Mesh(waterSurfaceGeo, waterSurfaceMat);
      waterSurface.position.set(0.08, 0.082, -0.04);
      smoothPropGroup.add(waterSurface);

      // Porous Sea Sponge Mesh
      const spongeGeo = new THREE.DodecahedronGeometry(0.085, 2);
      const spPos = spongeGeo.attributes.position;
      for (let i = 0; i < spPos.count; i++) {
        const vx = spPos.getX(i), vy = spPos.getY(i), vz = spPos.getZ(i);
        const n = 1 + 0.14 * Math.sin(vx * 35) * Math.cos(vy * 35) * Math.sin(vz * 35);
        spPos.setXYZ(i, vx * n * 1.15, vy * n * 0.78, vz * n);
      }
      spongeGeo.computeVertexNormals();
      const spongeMat = new THREE.MeshStandardMaterial({
        color: 0xd49b4b,
        roughness: 0.94,
        bumpMap: clayAlbedoTex,
        bumpScale: 0.02
      });
      const spongeMesh = new THREE.Mesh(spongeGeo, spongeMat);
      spongeMesh.position.set(-0.11, 0.055, 0.06);
      spongeMesh.castShadow = true;
      smoothPropGroup.add(spongeMesh);
      interactiveProps.push(bowlOuter, waterSurface, spongeMesh);

      // Wooden Esteca & Botanical Stamp Roller (Right Prop -> Activates 'carve' tool)
      const carvePropGroup = new THREE.Group();
      carvePropGroup.position.set(0.62, 0.015, 0.18);
      carvePropGroup.userData = { propTool: 'carve', label: 'Marcar com Esteca e Carimbo' };
      studioGroup.add(carvePropGroup);

      const estecaMat = new THREE.MeshStandardMaterial({
        map: woodAlbedoTex,
        color: 0xc8834b,
        roughness: 0.52
      });
      const estecaBenchGroup = new THREE.Group();
      const estecaHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 20), estecaMat);
      estecaHandle.rotation.z = Math.PI / 2;
      const estecaBlade = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 16), estecaMat);
      estecaBlade.scale.set(1, 1, 0.28);
      estecaBlade.rotation.z = -Math.PI / 2;
      estecaBlade.position.x = 0.17;
      estecaBenchGroup.add(estecaHandle, estecaBlade);
      estecaBenchGroup.rotation.y = -0.42;
      estecaBenchGroup.position.set(-0.04, 0.012, 0.06);
      estecaBenchGroup.castShadow = true;
      carvePropGroup.add(estecaBenchGroup);

      // Botanical Stamp Roller on Workbench
      const rollerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 28), estecaMat);
      rollerMesh.rotation.z = Math.PI / 2;
      rollerMesh.rotation.y = 0.35;
      rollerMesh.position.set(0.08, 0.036, -0.09);
      rollerMesh.castShadow = true;
      carvePropGroup.add(rollerMesh);
      interactiveProps.push(estecaHandle, estecaBlade, rollerMesh);

      // 4.4 Background Studio Wall, Window Frame, Volumetric Light Beam & 3D Shelf
      const backWallMat = new THREE.MeshStandardMaterial({
        color: 0x382c23,
        roughness: 0.94
      });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 4.5), backWallMat);
      backWall.position.set(0, 1.4, -1.55);
      backWall.receiveShadow = true;
      studioGroup.add(backWall);

      // Left Window Frame & Warm Sunlight Glow Plane
      const windowGroup = new THREE.Group();
      windowGroup.position.set(-2.15, 1.35, -0.35);
      windowGroup.rotation.y = Math.PI / 2.4;
      studioGroup.add(windowGroup);

      const windowGlowMat = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide
      });
      const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.65), windowGlowMat);
      windowGroup.add(windowGlow);

      // Volumetric Lateral Sunbeam Cone
      const beamGeo = new THREE.ConeGeometry(1.35, 3.8, 32, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffd296,
        transparent: true,
        opacity: 0.055,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sunBeam = new THREE.Mesh(beamGeo, beamMat);
      sunBeam.position.set(-1.15, 0.92, -0.05);
      sunBeam.rotation.z = -1.08;
      sunBeam.rotation.y = 0.25;
      studioGroup.add(sunBeam);

      // Background Wooden Shelf for Saved Pieces & Reference Pots
      const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.045, 0.34), benchMat);
      shelfBoard.position.set(0.25, 0.92, -1.35);
      shelfBoard.castShadow = true;
      shelfBoard.receiveShadow = true;
      studioGroup.add(shelfBoard);

      // Decorative Background Vessels on Upper Shelf
      const shelfBoardUpper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.045, 0.34), benchMat);
      shelfBoardUpper.position.set(0.25, 1.52, -1.35);
      studioGroup.add(shelfBoardUpper);

      [-0.65, -0.15, 0.42, 0.95].forEach((xPos, idx) => {
        const refGeo = new THREE.LatheGeometry([
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.07 + (idx % 2) * 0.02, 0.02),
          new THREE.Vector2(0.10 + (idx === 1 ? 0.03 : 0), 0.11),
          new THREE.Vector2(0.065, 0.20),
          new THREE.Vector2(0.08, 0.24)
        ], 24);
        const refMesh = new THREE.Mesh(refGeo, bowlMat);
        refMesh.position.set(xPos, 1.545, -1.34);
        studioGroup.add(refMesh);
      });

      const savedShelfGroup = new THREE.Group();
      savedShelfGroup.position.set(0.25, 0.945, -1.34);
      studioGroup.add(savedShelfGroup);

      // 4.5 Floating Dust Motes Illuminated by Lateral Light (220 particles)
      const DUST_COUNT = 220;
      const dustGeo = new THREE.BufferGeometry();
      const dustPositions = new Float32Array(DUST_COUNT * 3);
      const dustPhase = new Float32Array(DUST_COUNT);
      for (let i = 0; i < DUST_COUNT; i++) {
        dustPositions[i * 3] = (Math.random() - 0.5) * 3.0;
        dustPositions[i * 3 + 1] = 0.08 + Math.random() * 1.65;
        dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
        dustPhase[i] = Math.random() * Math.PI * 2;
      }
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0xffe4b8,
        size: 0.014,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const dustParticles = new THREE.Points(dustGeo, dustMat);
      scene.add(dustParticles);

      // 4.6 Active 3D Tool Follower (Visualizes Hands/Sponge/Esteca at Contact Point)
      const activeToolFollower = new THREE.Group();
      activeToolFollower.visible = false;
      scene.add(activeToolFollower);

      // Visual mesh for Esteca follower
      const followerEsteca = estecaBenchGroup.clone();
      followerEsteca.scale.set(0.75, 0.75, 0.75);
      activeToolFollower.add(followerEsteca);

      // Visual mesh for Sponge follower
      const followerSponge = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 16), spongeMat);
      followerSponge.scale.set(1.2, 0.85, 1.0);
      activeToolFollower.add(followerSponge);

      // Visual soft ring for Shape hand pressure
      const followerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.005, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0x2bb5c6, transparent: true, opacity: 0.75 })
      );
      activeToolFollower.add(followerRing);

      // Clay Crumbs / Water Droplets burst particles on contact
      const BURST_COUNT = 36;
      const burstGeo = new THREE.BufferGeometry();
      const burstPos = new Float32Array(BURST_COUNT * 3);
      const burstVel = [];
      for (let i = 0; i < BURST_COUNT; i++) {
        burstPos[i * 3 + 1] = -10;
        burstVel.push({ x: 0, y: 0, z: 0, life: 0 });
      }
      burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
      const burstMat = new THREE.PointsMaterial({
        color: 0xc86440,
        size: 0.016,
        transparent: true,
        opacity: 0.85
      });
      const burstPoints = new THREE.Points(burstGeo, burstMat);
      scene.add(burstPoints);

      function spawnContactParticle(worldPos, isWater) {
        burstMat.color.setHex(isWater ? 0x70acca : 0xb85d3b);
        for (let i = 0; i < BURST_COUNT; i++) {
          if (burstVel[i].life <= 0) {
            burstPos[i * 3] = worldPos.x + (Math.random() - 0.5) * 0.03;
            burstPos[i * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.03;
            burstPos[i * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.03;
            burstVel[i].x = (Math.random() - 0.5) * 0.45;
            burstVel[i].y = 0.15 + Math.random() * 0.35;
            burstVel[i].z = (Math.random() - 0.5) * 0.45;
            burstVel[i].life = 1.0;
            break;
          }
        }
      }

      // =========================================================================
      // 5. VISCOELASTIC DOUBLE-WALLED CLAY VESSEL SOLVER
      // =========================================================================
      const N_RINGS = 44;      // Vertical rings from base to rim
      const N_SEGS = 88;       // Radial segments around circumference
      const WALL_THICKNESS = 0.026;
      const BASE_Y = 0.092;    // Top of the rotating banding wheel

      // Clay state arrays:
      // radius[i][j], heightY[i], groove[i][j], wetness[i][j]
      const clayState = {
        radius: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
        heightY: new Float32Array(N_RINGS),
        groove: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
        wetness: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
        undoStack: [],
        redoStack: [],
        morphAnim: null
      };

      function getSeedProfile(seedName, t) {
        // t in [0..1] from bottom to top rim
        if (seedName === 'cylinder') {
          return {
            r: 0.165 + 0.008 * Math.sin(t * Math.PI),
            h: 0.44 * t
          };
        }
        if (seedName === 'bowl') {
          return {
            r: 0.12 + 0.16 * Math.pow(t, 0.62) - 0.015 * Math.pow(t, 3),
            h: 0.27 * t
          };
        }
        if (seedName === 'amphora') {
          const belly = Math.sin(t * Math.PI * 1.15) * 0.11;
          const neck = t > 0.68 ? -Math.sin(((t - 0.68) / 0.32) * Math.PI * 0.85) * 0.055 : 0;
          const lip = t > 0.90 ? ((t - 0.90) / 0.10) * 0.028 : 0;
          return {
            r: 0.13 + belly + neck + lip,
            h: 0.52 * t
          };
        }
        // Default: 'terracotta_pot' (faithful to uploaded image_2a34ce.jpg rounded belly + flared rim)
        const belly = Math.sin(Math.pow(t, 0.82) * Math.PI) * 0.115;
        const neckPinch = t > 0.72 ? -Math.sin(((t - 0.72) / 0.20) * Math.PI) * 0.036 : 0;
        const flaredLip = t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.4) * 0.024 : 0;
        return {
          r: 0.125 + belly + neckPinch + flaredLip,
          h: 0.45 * t
        };
      }

      function populateSeedData(seedName, targetRadius, targetHeight, targetGroove, targetWetness) {
        for (let i = 0; i < N_RINGS; i++) {
          const t = i / (N_RINGS - 1);
          const prof = getSeedProfile(seedName, t);
          targetHeight[i] = prof.h;
          for (let j = 0; j < N_SEGS; j++) {
            const angle = (j / N_SEGS) * Math.PI * 2;
            // Subtle organic handmade irregularity like real wheel-thrown clay
            const organicWobble = 0.0022 * Math.sin(angle * 3 + t * 5) + 0.0012 * Math.cos(angle * 5 - t * 8);
            targetRadius[i][j] = prof.r + organicWobble;
            targetGroove[i][j] = 0.003 * Math.sin(t * 42); // Subtle throwing rib lines
            targetWetness[i][j] = 0.65;
          }
        }
      }

      // Build Double-Walled Parametric BufferGeometry
      // Rings loop:
      // 0 .. N_RINGS-1 : Outer wall (bottom to top)
      // N_RINGS        : Rounded top lip peak
      // N_RINGS+1 .. 2*N_RINGS : Inner wall (top to inner bottom floor)
      // Plus center bottom cap vertex and inner floor center vertex
      const TOTAL_PROFILE_RINGS = N_RINGS * 2 + 2;
      const COLS = N_SEGS + 1; // +1 for UV seam
      const VERT_COUNT = TOTAL_PROFILE_RINGS * COLS;

      const clayGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(VERT_COUNT * 3);
      const uvs = new Float32Array(VERT_COUNT * 2);
      const colors = new Float32Array(VERT_COUNT * 3);
      const indices = [];

      for (let r = 0; r < TOTAL_PROFILE_RINGS - 1; r++) {
        for (let c = 0; c < N_SEGS; c++) {
          const a = r * COLS + c;
          const b = a + 1;
          const d = (r + 1) * COLS + c;
          const e = d + 1;
          indices.push(a, b, d);
          indices.push(b, e, d);
        }
      }

      for (let r = 0; r < TOTAL_PROFILE_RINGS; r++) {
        const vCoord = r / (TOTAL_PROFILE_RINGS - 1);
        for (let c = 0; c < COLS; c++) {
          const uCoord = c / N_SEGS;
          const idx = (r * COLS + c) * 2;
          uvs[idx] = uCoord;
          uvs[idx + 1] = vCoord;
        }
      }

      clayGeo.setIndex(indices);
      clayGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      clayGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      clayGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const clayMaterial = new THREE.MeshStandardMaterial({
        map: clayAlbedoTex,
        bumpMap: clayAlbedoTex,
        bumpScale: 0.016,
        vertexColors: true,
        roughness: 0.44,
        metalness: 0.04
      });

      const clayMesh = new THREE.Mesh(clayGeo, clayMaterial);
      clayMesh.castShadow = true;
      clayMesh.receiveShadow = true;
      wheelGroup.add(clayMesh);

      // Subtle highlight ring showing keyboard-selected band when adjusting via buttons/arrows
      const bandGuideGeo = new THREE.TorusGeometry(0.2, 0.0025, 8, 64);
      bandGuideGeo.rotateX(Math.PI / 2);
      const bandGuideMat = new THREE.MeshBasicMaterial({
        color: 0x2bb5c6,
        transparent: true,
        opacity: 0.0
      });
      const bandGuideMesh = new THREE.Mesh(bandGuideGeo, bandGuideMat);
      wheelGroup.add(bandGuideMesh);

      function updateClayGeometry() {
        const pos = clayGeo.attributes.position.array;
        const col = clayGeo.attributes.color.array;

        let sumWetness = 0;
        let sumGroove = 0;
        const totalCells = N_RINGS * N_SEGS;

        const setRingVertex = (ringRow, c, rad, yVal, grooveVal, wetVal) => {
          const j = c % N_SEGS;
          const theta = (j / N_SEGS) * Math.PI * 2;
          const vIdx = (ringRow * COLS + c) * 3;
          pos[vIdx] = Math.cos(theta) * rad;
          pos[vIdx + 1] = BASE_Y + yVal;
          pos[vIdx + 2] = Math.sin(theta) * rad;

          // Vertex color encodes subtle darkening in carved grooves and warm rich tone when wet
          const grooveShade = Math.max(-0.22, Math.min(0.14, grooveVal * 6.5));
          const wetBoost = wetVal * 0.08;
          col[vIdx] = Math.min(1.0, Math.max(0.45, 0.94 + grooveShade - wetBoost * 0.4));
          col[vIdx + 1] = Math.min(1.0, Math.max(0.40, 0.88 + grooveShade * 0.9 - wetBoost * 0.5));
          col[vIdx + 2] = Math.min(1.0, Math.max(0.35, 0.84 + grooveShade * 0.8 - wetBoost * 0.3));
        };

        // 1. Outer bottom center cap (ringRow = 0)
        for (let c = 0; c < COLS; c++) {
          setRingVertex(0, c, 0.001, 0.0, 0, 0.6);
        }

        // 2. Outer wall (ringRow = 1 .. N_RINGS)
        for (let i = 0; i < N_RINGS; i++) {
          const yVal = clayState.heightY[i];
          for (let c = 0; c < COLS; c++) {
            const j = c % N_SEGS;
            const rVal = clayState.radius[i][j] + clayState.groove[i][j];
            const gVal = clayState.groove[i][j];
            const wVal = clayState.wetness[i][j];
            if (c < N_SEGS) {
              sumWetness += wVal;
              sumGroove += Math.abs(gVal);
            }
            setRingVertex(i + 1, c, Math.max(0.04, rVal), yVal, gVal, wVal);
          }
        }

        // 3. Rounded Top Rim Peak (ringRow = N_RINGS + 1)
        const topIdx = N_RINGS - 1;
        for (let c = 0; c < COLS; c++) {
          const j = c % N_SEGS;
          const rTop = clayState.radius[topIdx][j] - WALL_THICKNESS * 0.5;
          const yTop = clayState.heightY[topIdx] + WALL_THICKNESS * 0.38;
          setRingVertex(N_RINGS + 1, c, Math.max(0.03, rTop), yTop, 0, clayState.wetness[topIdx][j]);
        }

        // 4. Inner wall descending (ringRow = N_RINGS + 2 .. 2 * N_RINGS)
        for (let k = 0; k < N_RINGS - 1; k++) {
          const srcRing = N_RINGS - 1 - k;
          const yInner = Math.max(0.024, clayState.heightY[srcRing]);
          for (let c = 0; c < COLS; c++) {
            const j = c % N_SEGS;
            const rInner = Math.max(0.025, clayState.radius[srcRing][j] - WALL_THICKNESS);
            setRingVertex(N_RINGS + 2 + k, c, rInner, yInner, -0.008, clayState.wetness[srcRing][j]);
          }
        }

        // 5. Inner floor center cap (ringRow = TOTAL_PROFILE_RINGS - 1)
        for (let c = 0; c < COLS; c++) {
          setRingVertex(TOTAL_PROFILE_RINGS - 1, c, 0.001, 0.024, -0.01, 0.65);
        }

        clayGeo.attributes.position.needsUpdate = true;
        clayGeo.attributes.color.needsUpdate = true;
        clayGeo.computeVertexNormals();

        // Seam normal welding so column 0 and column N_SEGS have identical smooth normals
        const norm = clayGeo.attributes.normal.array;
        for (let r = 0; r < TOTAL_PROFILE_RINGS; r++) {
          const i0 = (r * COLS + 0) * 3;
          const iN = (r * COLS + N_SEGS) * 3;
          const nx = (norm[i0] + norm[iN]) * 0.5;
          const ny = (norm[i0 + 1] + norm[iN + 1]) * 0.5;
          const nz = (norm[i0 + 2] + norm[iN + 2]) * 0.5;
          const len = Math.hypot(nx, ny, nz) || 1;
          norm[i0] = norm[iN] = nx / len;
          norm[i0 + 1] = norm[iN + 1] = ny / len;
          norm[i0 + 2] = norm[iN + 2] = nz / len;
        }
        clayGeo.attributes.normal.needsUpdate = true;

        // Update PBR surface roughness dynamically from average wetness
        const avgWet = sumWetness / totalCells;
        const avgTex = Math.min(1.0, (sumGroove / totalCells) * 140);
        clayMaterial.roughness = 0.62 - avgWet * 0.34;

        // Update UI tactile bars
        const wetBar = env.$('bar-wetness');
        const texBar = env.$('bar-texture');
        if (wetBar) wetBar.style.width = `${Math.round(avgWet * 100)}%`;
        if (texBar) texBar.style.width = `${Math.round(Math.min(100, 12 + avgTex * 88))}%`;
      }

      function cloneSnapshot() {
        return {
          radius: clayState.radius.map((row) => new Float32Array(row)),
          heightY: new Float32Array(clayState.heightY),
          groove: clayState.groove.map((row) => new Float32Array(row)),
          wetness: clayState.wetness.map((row) => new Float32Array(row))
        };
      }

      function restoreSnapshot(snap) {
        for (let i = 0; i < N_RINGS; i++) {
          clayState.radius[i].set(snap.radius[i]);
          clayState.groove[i].set(snap.groove[i]);
          clayState.wetness[i].set(snap.wetness[i]);
        }
        clayState.heightY.set(snap.heightY);
        updateClayGeometry();
      }

      function pushUndoState() {
        clayState.undoStack.push(cloneSnapshot());
        if (clayState.undoStack.length > 30) clayState.undoStack.shift();
        clayState.redoStack.length = 0;
      }

      // Smooth non-punitive morph animation when resetting or changing seed
      function animateMorphToSeed(seedName, isGentleReset) {
        pushUndoState();
        const startSnap = cloneSnapshot();
        const targetRadius = Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS));
        const targetHeight = new Float32Array(N_RINGS);
        const targetGroove = Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS));
        const targetWetness = Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS));
        populateSeedData(seedName, targetRadius, targetHeight, targetGroove, targetWetness);

        clayState.morphAnim = {
          startSnap,
          targetRadius,
          targetHeight,
          targetGroove,
          targetWetness,
          startTime: performance.now(),
          duration: isGentleReset ? 1350 : 750
        };

        audioEngine.playSoftKneadSound();
        if (isGentleReset) {
          env.$('micro-reflection-text').textContent = TOOL_REFLECTIONS.reset;
          showToast('A argila volta ao centro da bancada sem nota ou pressa.');
        }
      }

      // Initialize clay with the reference Terracotta Pot form
      populateSeedData('terracotta_pot', clayState.radius, clayState.heightY, clayState.groove, clayState.wetness);
      updateClayGeometry();

      // =========================================================================
      // 6. REAL-TIME TACTILE DEFORMATION OPERATORS (MODELAR, ALISAR, MARCAR)
      // =========================================================================
      function shortestAngleDist(a, b) {
        let diff = (a - b) % (Math.PI * 2);
        if (diff < -Math.PI) diff += Math.PI * 2;
        if (diff > Math.PI) diff -= Math.PI * 2;
        return diff;
      }

      function applyClayGesture(ringCenter, segCenter, deltaRadial, deltaVertical, tool, isStampClick) {
        const intensity = APP_STATE.intensity;
        const isRingScope = APP_STATE.scope === 'ring';
        const thetaCenter = (segCenter / N_SEGS) * Math.PI * 2;

        // Vertical & angular Gaussian widths
        const sigmaRing = tool === 'carve' ? 1.8 : 4.2;
        const sigmaTheta = tool === 'carve' ? 0.22 : 0.42;

        for (let i = 1; i < N_RINGS; i++) {
          const dRing = i - ringCenter;
          const wRing = Math.exp(-(dRing * dRing) / (2 * sigmaRing * sigmaRing));
          if (wRing < 0.01) continue;

          for (let j = 0; j < N_SEGS; j++) {
            let wTheta = 1.0;
            if (!isRingScope || (tool === 'carve' && (APP_STATE.carvePattern === 'leaf' || APP_STATE.carvePattern === 'spiral'))) {
              const theta = (j / N_SEGS) * Math.PI * 2;
              const dTheta = shortestAngleDist(theta, thetaCenter);
              wTheta = Math.exp(-(dTheta * dTheta) / (2 * sigmaTheta * sigmaTheta));
            }
            const weight = wRing * wTheta * intensity;
            if (weight < 0.005) continue;

            if (tool === 'shape') {
              // Plastic radial push/pull
              const nextR = clayState.radius[i][j] + deltaRadial * weight;
              clayState.radius[i][j] = Math.min(0.32, Math.max(0.062, nextR));
              clayState.wetness[i][j] = Math.min(1.0, clayState.wetness[i][j] + 0.03 * weight);
            } else if (tool === 'smooth') {
              // Laplacian curvature relaxation + groove soothing + water hydration
              const iPrev = Math.max(1, i - 1);
              const iNext = Math.min(N_RINGS - 1, i + 1);
              const jPrev = (j - 1 + N_SEGS) % N_SEGS;
              const jNext = (j + 1) % N_SEGS;
              const neighborAvg = (
                clayState.radius[iPrev][j] +
                clayState.radius[iNext][j] +
                clayState.radius[i][jPrev] +
                clayState.radius[i][jNext]
              ) * 0.25;

              const relaxRate = 0.26 * weight;
              clayState.radius[i][j] = clayState.radius[i][j] * (1 - relaxRate) + neighborAvg * relaxRate;
              clayState.groove[i][j] *= (1 - 0.32 * weight);
              clayState.wetness[i][j] = Math.min(1.0, clayState.wetness[i][j] + 0.22 * weight);
            } else if (tool === 'carve') {
              const pat = APP_STATE.carvePattern;
              const theta = (j / N_SEGS) * Math.PI * 2;
              const dTheta = shortestAngleDist(theta, thetaCenter);

              if (pat === 'groove') {
                // Sharp wooden esteca incision line
                const sharpRing = Math.exp(-(dRing * dRing) / 1.15);
                const sharpWeight = sharpRing * (isRingScope ? 1.0 : wTheta) * intensity;
                clayState.groove[i][j] = Math.max(-0.014, clayState.groove[i][j] - 0.0038 * sharpWeight);
              } else if (pat === 'wave') {
                const waveMod = Math.sin(theta * 8 + i * 0.45);
                clayState.groove[i][j] = Math.max(-0.014, Math.min(0.012, clayState.groove[i][j] + 0.0032 * waveMod * weight));
              } else if (pat === 'leaf' && isStampClick) {
                // Botanical leaf relief stamp around (ringCenter, thetaCenter)
                const u = dTheta * 4.8;
                const v = dRing / 3.2;
                const dist = Math.hypot(u, v);
                if (dist < 1.15) {
                  const vein = Math.cos(v * 9 - Math.abs(u) * 6) * (1 - dist / 1.15);
                  clayState.groove[i][j] = Math.max(-0.014, Math.min(0.014, clayState.groove[i][j] + 0.0075 * vein * intensity));
                }
              } else if (pat === 'spiral' && isStampClick) {
                const u = dTheta * 4.5;
                const v = dRing / 3.0;
                const rPol = Math.hypot(u, v);
                const angPol = Math.atan2(v, u);
                if (rPol < 1.2) {
                  const sp = Math.sin(rPol * 14 - angPol * 2) * (1 - rPol / 1.2);
                  clayState.groove[i][j] = Math.max(-0.014, Math.min(0.014, clayState.groove[i][j] + 0.0075 * sp * intensity));
                }
              }
            }
          }
        }

        // Gentle vertical stretching when dragging up/down with 'shape' tool
        if (tool === 'shape' && Math.abs(deltaVertical) > 0.0002) {
          const currentTop = clayState.heightY[N_RINGS - 1];
          const nextTop = Math.min(0.58, Math.max(0.24, currentTop + deltaVertical * intensity * 0.55));
          for (let i = 0; i < N_RINGS; i++) {
            clayState.heightY[i] = (i / (N_RINGS - 1)) * nextTop;
          }
        }

        updateClayGeometry();
      }

      // =========================================================================
      // 7. POINTER RAYCASTING, PROP SELECTION & ORBIT CAMERA INTERACTION
      // =========================================================================
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      let interactionMode = 'none'; // 'none' | 'sculpt' | 'orbit'
      let lastPointerX = 0;
      let lastPointerY = 0;
      let activeHitRing = 20;
      let activeHitSeg = 0;

      function updatePointerNDC(e) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }

      function computeLocalRingAndSeg(hitPointWorld) {
        const localPt = clayMesh.worldToLocal(hitPointWorld.clone());
        const yRel = Math.max(0, localPt.y - BASE_Y);
        const topH = clayState.heightY[N_RINGS - 1] || 0.45;
        const ringIdx = Math.min(N_RINGS - 1, Math.max(1, Math.round((yRel / topH) * (N_RINGS - 1))));
        let theta = Math.atan2(localPt.z, localPt.x);
        if (theta < 0) theta += Math.PI * 2;
        const segIdx = Math.floor((theta / (Math.PI * 2)) * N_SEGS) % N_SEGS;
        return { ringIdx, segIdx };
      }

      function updateToolFollowerPose(hitPoint, hitNormal) {
        activeToolFollower.visible = true;
        activeToolFollower.position.copy(hitPoint);
        const n = hitNormal.clone().transformDirection(clayMesh.matrixWorld).normalize();
        activeToolFollower.position.addScaledVector(n, 0.032);
        activeToolFollower.lookAt(hitPoint.clone().add(n));

        followerRing.visible = APP_STATE.activeTool === 'shape';
        followerSponge.visible = APP_STATE.activeTool === 'smooth';
        followerEsteca.visible = APP_STATE.activeTool === 'carve';
      }

      container.addEventListener('pointerdown', (e) => {
        audioEngine.resumeIfNeeded();
        updatePointerNDC(e);
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        raycaster.setFromCamera(pointerNDC, camera);

        // 1. Check if user clicked on a 3D Workbench Tool Prop (Sponge/Water Bowl or Esteca/Roller)
        const propHits = raycaster.intersectObjects(interactiveProps, true);
        if (propHits.length > 0) {
          let obj = propHits[0].object;
          while (obj && (!obj.userData || !obj.userData.propTool)) {
            obj = obj.parent;
          }
          if (obj && obj.userData && obj.userData.propTool) {
            selectTool(obj.userData.propTool);
            if (obj.userData.propTool === 'smooth') audioEngine.playWaterDipSound();
            showToast(`Ferramenta selecionada na bancada: ${obj.userData.label}`);
            return;
          }
        }

        // 2. Check if user touched the 3D Clay Vessel
        const clayHits = raycaster.intersectObject(clayMesh, false);
        if (clayHits.length > 0 && e.button === 0 && !e.altKey) {
          interactionMode = 'sculpt';
          container.classList.add('sculpting');
          pushUndoState();

          const hit = clayHits[0];
          const { ringIdx, segIdx } = computeLocalRingAndSeg(hit.point);
          activeHitRing = ringIdx;
          activeHitSeg = segIdx;
          APP_STATE.selectedBand = ringIdx;
          updateSelectedBandUI();

          updateToolFollowerPose(hit.point, hit.face ? hit.face.normal : new THREE.Vector3(0, 1, 0));
          spawnContactParticle(hit.point, APP_STATE.activeTool === 'smooth');

          // Apply immediate subtle touch (especially for botanical stamps or initial contact)
          applyClayGesture(activeHitRing, activeHitSeg, 0, 0, APP_STATE.activeTool, true);
          audioEngine.updateContactSound(true, APP_STATE.activeTool, 0.45);
          env.$('gesture-state-badge').textContent =
            APP_STATE.activeTool === 'shape' ? 'Modelando' :
            APP_STATE.activeTool === 'smooth' ? 'Alisando com água' : 'Marcando a argila';
        } else {
          // 3. Otherwise orbit gently around the workbench
          interactionMode = 'orbit';
        }
      });

      env.listen('pointermove', (e) => {
        updatePointerNDC(e);
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (interactionMode === 'sculpt') {
          raycaster.setFromCamera(pointerNDC, camera);
          const clayHits = raycaster.intersectObject(clayMesh, false);
          if (clayHits.length > 0) {
            const hit = clayHits[0];
            const { ringIdx, segIdx } = computeLocalRingAndSeg(hit.point);
            activeHitRing = ringIdx;
            activeHitSeg = segIdx;
            updateToolFollowerPose(hit.point, hit.face ? hit.face.normal : new THREE.Vector3(0, 1, 0));
            if (Math.random() < 0.45) {
              spawnContactParticle(hit.point, APP_STATE.activeTool === 'smooth');
            }
          }

          // Convert screen horizontal drag to radial push/pull relative to side of vessel
          const sideSign = pointerNDC.x >= 0 ? 1 : -1;
          const deltaRadial = (dx * 0.0012) * sideSign;
          const deltaVertical = -dy * 0.0012;

          applyClayGesture(
            activeHitRing,
            activeHitSeg,
            deltaRadial,
            deltaVertical,
            APP_STATE.activeTool,
            false
          );

          const speedNorm = Math.min(1.0, Math.hypot(dx, dy) / 18);
          audioEngine.updateContactSound(true, APP_STATE.activeTool, speedNorm);
        } else if (interactionMode === 'orbit') {
          cameraRig.desiredTheta -= dx * 0.0055;
          cameraRig.desiredPhi = Math.min(1.42, Math.max(0.52, cameraRig.desiredPhi - dy * 0.0045));
        }
      });

      env.listen('pointerup', () => {
        if (interactionMode === 'sculpt') {
          audioEngine.updateContactSound(false, APP_STATE.activeTool, 0);
          activeToolFollower.visible = false;
          container.classList.remove('sculpting');
          env.$('gesture-state-badge').textContent = 'Em escuta';
        }
        interactionMode = 'none';
      });

      container.addEventListener('wheel', (e) => {
        e.preventDefault();
        cameraRig.desiredRadius = Math.min(3.3, Math.max(1.45, cameraRig.desiredRadius + e.deltaY * 0.0012));
      }, { passive: false });

      // =========================================================================
      // 8. UI CONTROLS, RESOURCES 1 & 2, SHELF SAVING & EXPORT HANDLERS
      // =========================================================================
      function selectTool(toolName) {
        APP_STATE.activeTool = toolName;
        env.qsa('.tool-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-tool') === toolName);
        });
        const refl = env.$('micro-reflection-text');
        if (refl && TOOL_REFLECTIONS[toolName]) {
          refl.textContent = TOOL_REFLECTIONS[toolName];
        }
      }

      env.qsa('.tool-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioEngine.resumeIfNeeded();
          const t = btn.getAttribute('data-tool');
          selectTool(t);
          if (t === 'smooth') audioEngine.playWaterDipSound();
        });
      });

      // Switch between Resource 1 (Torno & Forma Livre) and Resource 2 (Prática Guiada & Marcas)
      const btnRes1 = env.$('btn-resource-1');
      const btnRes2 = env.$('btn-resource-2');
      const guidedCard = env.$('guided-practice-card');

      function setResourceMode(resNum) {
        APP_STATE.activeResource = resNum;
        btnRes1.classList.toggle('active', resNum === 1);
        btnRes2.classList.toggle('active', resNum === 2);
        if (resNum === 1) {
          cameraRig.desiredTheta = 0.18;
          cameraRig.desiredPhi = 1.16;
          cameraRig.desiredRadius = 2.38;
          guidedCard.classList.remove('ring-2', 'ring-cyan-400');
          showToast('Recurso 1: Torno & Modelagem Livre da Forma');
        } else {
          cameraRig.desiredTheta = -0.12;
          cameraRig.desiredPhi = 1.08;
          cameraRig.desiredRadius = 2.12;
          guidedCard.classList.add('ring-2', 'ring-cyan-400');
          showToast('Recurso 2: Bancada Sensorial, Marcas & Prática Guiada');
        }
      }

      btnRes1.addEventListener('click', () => setResourceMode(1));
      btnRes2.addEventListener('click', () => setResourceMode(2));

      // Scope Toggle (Faixa Inteira vs Toque Local)
      const btnScopeRing = env.$('btn-scope-ring');
      const btnScopeLocal = env.$('btn-scope-local');
      function setScope(scopeMode) {
        APP_STATE.scope = scopeMode;
        btnScopeRing.classList.toggle('active', scopeMode === 'ring');
        btnScopeLocal.classList.toggle('active', scopeMode === 'local');
      }
      btnScopeRing.addEventListener('click', () => setScope('ring'));
      btnScopeLocal.addEventListener('click', () => setScope('local'));

      // Wheel Speed & Toggle
      const sliderWheel = env.$('slider-wheel-speed');
      const btnToggleSpin = env.$('btn-toggle-spin');
      sliderWheel.addEventListener('input', () => {
        APP_STATE.wheelSpeed = parseFloat(sliderWheel.value) / 100;
        APP_STATE.wheelSpinning = APP_STATE.wheelSpeed > 0.01;
        btnToggleSpin.textContent = APP_STATE.wheelSpinning ? 'Girando (Espaço)' : 'Pausado (Espaço)';
      });
      btnToggleSpin.addEventListener('click', () => {
        APP_STATE.wheelSpinning = !APP_STATE.wheelSpinning;
        btnToggleSpin.textContent = APP_STATE.wheelSpinning ? 'Girando (Espaço)' : 'Pausado (Espaço)';
      });

      // Starting Forms (Sementes de Barro)
      env.qsa('.seed-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const seed = btn.getAttribute('data-seed');
          env.qsa('.seed-btn').forEach((b) => {
            b.className = 'seed-btn px-2 py-1.5 rounded-lg bg-white/5 hover:bg-amber-500/20 text-stone-200 border border-white/10 text-left';
          });
          btn.className = 'seed-btn px-2 py-1.5 rounded-lg bg-amber-500/20 text-amber-100 border border-amber-400/40 text-left';
          animateMorphToSeed(seed, false);
        });
      });

      // Carving Pattern Selector
      env.qsa('.pattern-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          APP_STATE.carvePattern = btn.getAttribute('data-pattern');
          env.qsa('.pattern-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          selectTool('carve');
          if (APP_STATE.carvePattern === 'leaf' || APP_STATE.carvePattern === 'spiral') {
            setScope('local');
          }
        });
      });

      // Intensity Slider
      const sliderIntensity = env.$('slider-intensity');
      const labelIntensity = env.$('label-intensity');
      sliderIntensity.addEventListener('input', () => {
        const val = parseInt(sliderIntensity.value, 10);
        APP_STATE.intensity = val / 100;
        const word = val < 40 ? 'Delicada' : val < 75 ? 'Suave' : 'Profunda';
        labelIntensity.textContent = `${word} (${val}%)`;
      });

      // Guided Practice 5-Step Navigation
      function renderPracticeStep() {
        const step = PRACTICE_STEPS[APP_STATE.practiceStep];
        env.$('practice-step-counter').textContent = `Convite ${APP_STATE.practiceStep + 1} / 5`;
        env.$('practice-step-title').textContent = step.title;
        env.$('practice-step-desc').textContent = step.desc;
        const dots = env.$('practice-dots').children;
        for (let i = 0; i < dots.length; i++) {
          dots[i].className = i === APP_STATE.practiceStep ? 'w-2.5 h-2 rounded-full bg-cyan-400 transition-all' : 'w-2 h-2 rounded-full bg-white/20 transition-all';
        }
      }
      env.$('btn-practice-prev').addEventListener('click', () => {
        APP_STATE.practiceStep = (APP_STATE.practiceStep + PRACTICE_STEPS.length - 1) % PRACTICE_STEPS.length;
        renderPracticeStep();
      });
      env.$('btn-practice-next').addEventListener('click', () => {
        APP_STATE.practiceStep = (APP_STATE.practiceStep + 1) % PRACTICE_STEPS.length;
        renderPracticeStep();
        selectTool(PRACTICE_STEPS[APP_STATE.practiceStep].recommendTool);
      });

      // Accessible Fine Adjustment Buttons
      function updateSelectedBandUI() {
        const ratio = APP_STATE.selectedBand / (N_RINGS - 1);
        const zone = ratio < 0.33 ? 'Base Inferior' : ratio < 0.68 ? 'Bojo Central' : 'Borda Superior';
        env.$('selected-band-label').textContent = `${zone} (${APP_STATE.selectedBand})`;
        const r = clayState.radius[APP_STATE.selectedBand][0] + 0.015;
        const y = BASE_Y + clayState.heightY[APP_STATE.selectedBand];
        bandGuideMesh.position.y = y;
        bandGuideMesh.scale.set(r / 0.2, 1, r / 0.2);
        bandGuideMat.opacity = 0.72;
        clearTimeout(updateSelectedBandUI._fadeTimer);
        updateSelectedBandUI._fadeTimer = env.timeout(() => {
          bandGuideMat.opacity = 0.0;
        }, 1600);
      }

      env.$('btn-band-up').addEventListener('click', () => {
        APP_STATE.selectedBand = Math.min(N_RINGS - 1, APP_STATE.selectedBand + 3);
        updateSelectedBandUI();
      });
      env.$('btn-band-down').addEventListener('click', () => {
        APP_STATE.selectedBand = Math.max(1, APP_STATE.selectedBand - 3);
        updateSelectedBandUI();
      });
      env.$('btn-band-out').addEventListener('click', () => {
        pushUndoState();
        applyClayGesture(APP_STATE.selectedBand, 0, 0.014, 0, 'shape', false);
        updateSelectedBandUI();
      });
      env.$('btn-band-in').addEventListener('click', () => {
        pushUndoState();
        applyClayGesture(APP_STATE.selectedBand, 0, -0.014, 0, 'shape', false);
        updateSelectedBandUI();
      });

      // Undo / Redo / Recenter / Reset
      env.$('btn-undo').addEventListener('click', () => {
        if (clayState.undoStack.length === 0) {
          showToast('Início do histórico de gestos.');
          return;
        }
        clayState.redoStack.push(cloneSnapshot());
        const prev = clayState.undoStack.pop();
        restoreSnapshot(prev);
        showToast('Gesto anterior restaurado.');
      });

      env.$('btn-redo').addEventListener('click', () => {
        if (clayState.redoStack.length === 0) return;
        clayState.undoStack.push(cloneSnapshot());
        const next = clayState.redoStack.pop();
        restoreSnapshot(next);
        showToast('Gesto refeito.');
      });

      env.$('btn-recenter').addEventListener('click', () => {
        cameraRig.desiredTheta = 0.18;
        cameraRig.desiredPhi = 1.16;
        cameraRig.desiredRadius = 2.38;
        showToast('Olhar recentrado na bancada.');
      });

      env.$('btn-reset-clay').addEventListener('click', () => {
        animateMorphToSeed('terracotta_pot', true);
      });

      // Lateral Light Preset Cycle
      env.$('btn-light-cycle').addEventListener('click', () => {
        APP_STATE.lightPresetIndex = (APP_STATE.lightPresetIndex + 1) % LIGHT_PRESETS.length;
        const p = LIGHT_PRESETS[APP_STATE.lightPresetIndex];
        env.$('light-label').textContent = p.name;
        env.$('light-dot').className = `w-2.5 h-2.5 rounded-full ${p.dotClass}`;
        keyLight.color.setHex(p.keyColor);
        keyLight.intensity = p.keyIntensity;
        hemiLight.color.setHex(p.hemiSky);
        hemiLight.groundColor.setHex(p.hemiGround);
        hemiLight.intensity = p.hemiIntensity;
        scene.background.setHex(p.fogColor);
        scene.fog.color.setHex(p.fogColor);
        renderer.toneMappingExposure = p.exposure;
      });

      // Audio Toggle
      env.$('btn-audio-toggle').addEventListener('click', () => {
        audioEngine.resumeIfNeeded();
        audioEngine.setMuted(APP_STATE.audioEnabled);
        env.$('audio-label').textContent = APP_STATE.audioEnabled ? 'Som ligado' : 'Sem som';
        env.$('audio-indicator').className = APP_STATE.audioEnabled ? 'w-2 h-2 rounded-full bg-emerald-400' : 'w-2 h-2 rounded-full bg-stone-500';
      });

      // Contemplation Mode
      function toggleContemplation() {
        APP_STATE.contemplationMode = !APP_STATE.contemplationMode;
        const hide = APP_STATE.contemplationMode;
        ['ui-header', 'ui-left-panel', 'ui-right-panel', 'ui-bottom-dock'].forEach((id) => {
          const el = env.$(id);
          if (el) el.classList.toggle('hidden', hide);
        });
        env.$('btn-exit-contemplation').classList.toggle('hidden', !hide);
      }
      env.$('btn-contemplation').addEventListener('click', toggleContemplation);
      env.$('btn-exit-contemplation').addEventListener('click', toggleContemplation);

      // Save pieces: 3D shelf (up to 4 in view) + persistent gallery in this browser
      const SAVED_KEY = 'fv:atelie:vasos';
      const MAX_SAVED = 24;
      const toB64 = (u8) => {
        let s = '';
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return btoa(s);
      };
      const fromB64 = (str) => {
        const s = atob(str);
        const u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        return u;
      };
      function encodeClay() {
        const n = N_RINGS * N_SEGS;
        const rad = new Int16Array(n);
        const gro = new Int16Array(n);
        const wet = new Uint8Array(n);
        const hei = new Int16Array(N_RINGS);
        for (let i = 0; i < N_RINGS; i++) {
          hei[i] = Math.round(clayState.heightY[i] * 10000);
          for (let j = 0; j < N_SEGS; j++) {
            const k = i * N_SEGS + j;
            rad[k] = Math.round(clayState.radius[i][j] * 10000);
            gro[k] = Math.round(clayState.groove[i][j] * 10000);
            wet[k] = Math.max(0, Math.min(255, Math.round(clayState.wetness[i][j] * 255)));
          }
        }
        return { r: toB64(new Uint8Array(rad.buffer)), g: toB64(new Uint8Array(gro.buffer)), w: toB64(wet), h: toB64(new Uint8Array(hei.buffer)) };
      }
      function decodeClay(d) {
        const rad = new Int16Array(fromB64(d.r).buffer);
        const gro = new Int16Array(fromB64(d.g).buffer);
        const wet = fromB64(d.w);
        const hei = new Int16Array(fromB64(d.h).buffer);
        const snap = {
          radius: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
          groove: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
          wetness: Array.from({ length: N_RINGS }, () => new Float32Array(N_SEGS)),
          heightY: new Float32Array(N_RINGS)
        };
        for (let i = 0; i < N_RINGS; i++) {
          snap.heightY[i] = hei[i] / 10000;
          for (let j = 0; j < N_SEGS; j++) {
            const k = i * N_SEGS + j;
            snap.radius[i][j] = rad[k] / 10000;
            snap.groove[i][j] = gro[k] / 10000;
            snap.wetness[i][j] = wet[k] / 255;
          }
        }
        return snap;
      }
      function readSaved() {
        try {
          const raw = localStorage.getItem(SAVED_KEY);
          const list = raw ? JSON.parse(raw) : [];
          return Array.isArray(list) ? list.filter((v) => v && v.id && v.r && v.g && v.w && v.h) : [];
        } catch (e) {
          return [];
        }
      }
      function writeSaved(list) {
        try {
          localStorage.setItem(SAVED_KEY, JSON.stringify(list));
          return true;
        } catch (e) {
          return false;
        }
      }
      function takeThumbnail() {
        renderer.render(scene, camera);
        const src = renderer.domElement;
        const side = Math.floor(Math.min(src.width, src.height) * 0.62);
        const out = document.createElement('canvas');
        out.width = 200;
        out.height = 200;
        const ctx = out.getContext('2d');
        ctx.drawImage(src, (src.width - side) / 2, (src.height - side) / 2 - side * 0.04, side, side, 0, 0, 200, 200);
        return out.toDataURL('image/jpeg', 0.82);
      }
      function refreshShelfInfo() {
        env.$('shelf-count').textContent = String(APP_STATE.shelfPieces.length);
        const listEl = env.$('shelf-tags-list');
        listEl.innerHTML = '';
        APP_STATE.shelfPieces.forEach((item) => {
          const chip = document.createElement('span');
          chip.className = 'px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30';
          chip.textContent = item.label;
          listEl.appendChild(chip);
        });
      }
      function placeOnShelf(label) {
        if (APP_STATE.shelfPieces.length >= 4) {
          const oldest = savedShelfGroup.children[0];
          if (oldest) savedShelfGroup.remove(oldest);
          APP_STATE.shelfPieces.shift();
        }
        const miniMesh = new THREE.Mesh(clayGeo.clone(), clayMaterial.clone());
        miniMesh.scale.set(0.45, 0.45, 0.45);
        miniMesh.castShadow = true;
        savedShelfGroup.add(miniMesh);
        APP_STATE.shelfPieces.push({ label, mesh: miniMesh });
        savedShelfGroup.children.forEach((child, idx) => {
          child.position.set(-0.72 + idx * 0.48, -BASE_Y * 0.45, 0);
        });
        refreshShelfInfo();
      }
      function renderSavedVases() {
        const list = readSaved();
        env.$('saved-count').textContent = String(list.length);
        env.$('saved-empty').style.display = list.length ? 'none' : 'block';
        const host = env.$('saved-vases-list');
        host.innerHTML = '';
        list.forEach((item) => {
          const card = document.createElement('div');
          card.className = 'rounded-xl bg-black/30 border border-white/10 p-1.5 flex flex-col gap-1';
          if (item.thumb) {
            const img = document.createElement('img');
            img.src = item.thumb;
            img.alt = '';
            img.className = 'w-full aspect-square object-cover rounded-lg';
            card.appendChild(img);
          }
          const name = document.createElement('span');
          name.className = 'text-[11px] text-amber-100 truncate';
          name.textContent = item.name;
          name.title = item.name;
          card.appendChild(name);
          const row = document.createElement('div');
          row.className = 'flex gap-1 text-[10px]';
          const open = document.createElement('button');
          open.type = 'button';
          open.className = 'flex-1 rounded-md bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-100 py-1';
          open.textContent = 'Abrir';
          open.setAttribute('aria-label', 'Abrir o vaso ' + item.name);
          open.addEventListener('click', () => {
            pushUndoState();
            clayState.morphAnim = null;
            restoreSnapshot(decodeClay(item));
            showToast('Vaso "' + item.name + '" de volta ao torno.');
          });
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'rounded-md bg-white/10 hover:bg-white/20 text-stone-200 px-2 py-1';
          del.textContent = 'Apagar';
          del.setAttribute('aria-label', 'Apagar o vaso ' + item.name);
          del.addEventListener('click', () => {
            writeSaved(readSaved().filter((v) => v.id !== item.id));
            renderSavedVases();
            showToast('Vaso apagado deste navegador.');
          });
          row.appendChild(open);
          row.appendChild(del);
          card.appendChild(row);
          host.appendChild(card);
        });
      }
      function restoreSavedVases() {
        // devolve à estante 3D os últimos vasos guardados
        const list = readSaved().slice(0, 4).reverse();
        if (list.length) {
          const keep = cloneSnapshot();
          list.forEach((item) => {
            restoreSnapshot(decodeClay(item));
            placeOnShelf(item.name);
          });
          restoreSnapshot(keep);
        }
        renderSavedVases();
      }

      env.$('btn-save-shelf').addEventListener('click', () => {
        const wordInput = env.$('input-piece-word');
        const saved = readSaved();
        const label = (wordInput.value || '').trim() || 'Vaso ' + (saved.length + 1);
        wordInput.value = '';
        const entry = { id: Date.now().toString(36), name: label, at: Date.now(), thumb: takeThumbnail(), ...encodeClay() };
        const next = [entry, ...saved].slice(0, MAX_SAVED);
        const stored = writeSaved(next);
        placeOnShelf(label);
        renderSavedVases();
        showToast(stored ? 'Vaso "' + label + '" guardado e pousado na estante.' : 'Pousado na estante, mas este navegador não permitiu guardar.');
      });

      // Export Studio Snapshot as PNG
      env.$('btn-export-png').addEventListener('click', () => {
        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'peca_atelie_do_gesto_lento.png';
        a.click();
        showToast('Fotografia PNG da peça exportada.');
      });

      // Export 3D Mesh as Wavefront .OBJ
      env.$('btn-export-obj').addEventListener('click', () => {
        const pos = clayGeo.attributes.position.array;
        const idx = clayGeo.index.array;
        let objText = '# Atelie do Gesto Lento - Instituto Gestaltear\no PecaCeramica\n';
        for (let i = 0; i < pos.length; i += 3) {
          objText += `v ${pos[i].toFixed(5)} ${pos[i + 1].toFixed(5)} ${pos[i + 2].toFixed(5)}\n`;
        }
        for (let i = 0; i < idx.length; i += 3) {
          objText += `f ${idx[i] + 1} ${idx[i + 1] + 1} ${idx[i + 2] + 1}\n`;
        }
        const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'peca_ceramica_gesto_lento.obj';
        a.click();
        showToast('Malha 3D (.OBJ) exportada com sucesso.');
      });

      // Apagar vasos guardados (com confirmação)
      env.$('btn-wipe-data').addEventListener('click', () => {
        if (readSaved().length && !window.confirm('Apagar todos os vasos guardados neste navegador? Isso não pode ser desfeito.')) return;
        while (savedShelfGroup.children.length > 0) {
          savedShelfGroup.remove(savedShelfGroup.children[0]);
        }
        APP_STATE.shelfPieces = [];
        clayState.undoStack = [];
        clayState.redoStack = [];
        writeSaved([]);
        refreshShelfInfo();
        renderSavedVases();
        animateMorphToSeed('terracotta_pot', true);
        showToast('Vasos guardados apagados deste navegador.');
      });

      // Keyboard Shortcuts
      env.listen('keydown', (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const key = e.key.toLowerCase();
        if (key === '1') selectTool('shape');
        else if (key === '2') selectTool('smooth');
        else if (key === '3') selectTool('carve');
        else if (key === 'g') setScope(APP_STATE.scope === 'ring' ? 'local' : 'ring');
        else if (key === ' ') {
          e.preventDefault();
          btnToggleSpin.click();
        } else if (key === 'r') animateMorphToSeed('terracotta_pot', true);
        else if (key === 'c') toggleContemplation();
        else if (key === 'l') env.$('btn-light-cycle').click();
        else if (key === 'm') env.$('btn-audio-toggle').click();
        else if ((e.ctrlKey || e.metaKey) && key === 'z') {
          e.preventDefault();
          env.$('btn-undo').click();
        } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
          e.preventDefault();
          env.$('btn-redo').click();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          env.$('btn-band-up').click();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          env.$('btn-band-down').click();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          env.$('btn-band-out').click();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          env.$('btn-band-in').click();
        }
      });

      // Responsive Resize
      env.listen('resize', () => {
        camera.aspect = env.W() / env.H();
        camera.updateProjectionMatrix();
        renderer.setSize(env.W(), env.H());
      });

      // =========================================================================
      // 9. MAIN ANIMATION & PHYSICS LOOP
      // =========================================================================
      let lastFrameTime = performance.now();

      function animate(now) {
        env.raf(animate);
        const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        // 1. Rotate manual wheel smoothly
        if (APP_STATE.wheelSpinning) {
          wheelGroup.rotation.y += dt * (0.35 + APP_STATE.wheelSpeed * 2.1);
        }

        // 2. Smooth morph interpolation if resetting or changing seed form
        if (clayState.morphAnim) {
          const anim = clayState.morphAnim;
          const tRaw = Math.min(1.0, (now - anim.startTime) / anim.duration);
          // Ease cubic-bezier approximation
          const ease = 1 - Math.pow(1 - tRaw, 3);
          for (let i = 0; i < N_RINGS; i++) {
            clayState.heightY[i] = anim.startSnap.heightY[i] * (1 - ease) + anim.targetHeight[i] * ease;
            for (let j = 0; j < N_SEGS; j++) {
              clayState.radius[i][j] = anim.startSnap.radius[i][j] * (1 - ease) + anim.targetRadius[i][j] * ease;
              clayState.groove[i][j] = anim.startSnap.groove[i][j] * (1 - ease) + anim.targetGroove[i][j] * ease;
              clayState.wetness[i][j] = anim.startSnap.wetness[i][j] * (1 - ease) + anim.targetWetness[i][j] * ease;
            }
          }
          updateClayGeometry();
          if (tRaw >= 1.0) clayState.morphAnim = null;
        }

        // 3. Subtle natural evaporation of surface wetness over time
        if (Math.random() < 0.15) {
          for (let i = 0; i < N_RINGS; i += 4) {
            for (let j = 0; j < N_SEGS; j += 8) {
              if (clayState.wetness[i][j] > 0.38) {
                clayState.wetness[i][j] -= 0.002;
              }
            }
          }
        }

        // 4. Update floating studio dust motes in lateral light beam
        const dPos = dustGeo.attributes.position.array;
        for (let i = 0; i < DUST_COUNT; i++) {
          const ph = dustPhase[i] + now * 0.0006;
          dPos[i * 3] += Math.sin(ph) * 0.0004;
          dPos[i * 3 + 1] += Math.cos(ph * 0.8) * 0.0003;
          if (dPos[i * 3 + 1] > 1.75) dPos[i * 3 + 1] = 0.12;
        }
        dustGeo.attributes.position.needsUpdate = true;

        // 5. Update clay/water contact burst particles
        const bPos = burstGeo.attributes.position.array;
        let burstDirty = false;
        for (let i = 0; i < BURST_COUNT; i++) {
          if (burstVel[i].life > 0) {
            burstDirty = true;
            bPos[i * 3] += burstVel[i].x * dt;
            bPos[i * 3 + 1] += burstVel[i].y * dt;
            bPos[i * 3 + 2] += burstVel[i].z * dt;
            burstVel[i].y -= 1.8 * dt;
            burstVel[i].life -= dt * 2.2;
            if (burstVel[i].life <= 0 || bPos[i * 3 + 1] < 0.01) {
              bPos[i * 3 + 1] = -10;
              burstVel[i].life = 0;
            }
          }
        }
        if (burstDirty) burstGeo.attributes.position.needsUpdate = true;

        // 6. Smooth camera damping
        cameraRig.theta += (cameraRig.desiredTheta - cameraRig.theta) * 0.09;
        cameraRig.phi += (cameraRig.desiredPhi - cameraRig.phi) * 0.09;
        cameraRig.radius += (cameraRig.desiredRadius - cameraRig.radius) * 0.09;
        cameraRig.target.lerp(cameraRig.desiredTarget, 0.09);

        camera.position.x = cameraRig.target.x + cameraRig.radius * Math.sin(cameraRig.phi) * Math.sin(cameraRig.theta);
        camera.position.y = cameraRig.target.y + cameraRig.radius * Math.cos(cameraRig.phi);
        camera.position.z = cameraRig.target.z + cameraRig.radius * Math.sin(cameraRig.phi) * Math.cos(cameraRig.theta);
        camera.lookAt(cameraRig.target);

        renderer.render(scene, camera);
      }

      renderPracticeStep();
      restoreSavedVases();
      animate(performance.now());
    })();

  return () => { __scene.dispose(); __runtime.dispose(); };
}
