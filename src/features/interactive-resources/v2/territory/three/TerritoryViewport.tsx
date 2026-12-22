import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundscape } from '../audio/soundscape';
import {
  applyGentleSnap,
  clampToTray,
  distanceBetween,
  sandHeightAt,
  THEME_PRESETS,
  TRAY_HALF_D,
  TRAY_HALF_W,
} from '../state/territoryLogic';
import { useTerritoryStore } from '../state/useTerritoryStore';
import type { ScreenAnchor } from '../types/territory';
import {
  buildBoundaryGroup,
  buildPathGroup,
  buildSandtrayEnvironment,
  buildTerritoryObjectGroup,
  createMaterialPalette,
  type MaterialPalette,
} from './geometries';
import { createProceduralTextures } from './textures';

// Pre-allocated scratch math helpers (zero GC inside animation/projection loops)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function TerritoryViewport({
  onDistanceHint,
}: {
  onDistanceHint: (hint: string | null) => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const storeRef = useRef(useTerritoryStore.getState());
  const requestRenderRef = useRef<() => void>(() => {});
  const syncSceneRef = useRef<() => void>(() => {});
  const exportFnRef = useRef<() => void>(() => {});
  const resetCamFnRef = useRef<() => void>(() => {});
  const onDistanceHintRef = useRef(onDistanceHint);
  onDistanceHintRef.current = onDistanceHint;

  // Keep store ref synced without re-mounting WebGL
  useEffect(() => {
    const unsub = useTerritoryStore.subscribe((state) => {
      storeRef.current = state;
      syncSceneRef.current();
      requestRenderRef.current();
    });
    return unsub;
  }, []);

  // Watch export trigger
  const exportTrigger = useTerritoryStore((s) => s.exportTrigger);
  useEffect(() => {
    if (exportTrigger > 0) {
      exportFnRef.current();
    }
  }, [exportTrigger]);

  // Watch reset camera trigger
  const resetCameraTrigger = useTerritoryStore((s) => s.resetCameraTrigger);
  useEffect(() => {
    if (resetCameraTrigger > 0) {
      resetCamFnRef.current();
    }
  }, [resetCameraTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 768;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-testid', 'territory-canvas');

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialTheme = THEME_PRESETS[storeRef.current.scene.theme];
    scene.background = new THREE.Color(initialTheme.background);
    scene.fog = new THREE.FogExp2(initialTheme.fogColor, 0.044);

    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(isMobile ? 44 : 36, aspect, 0.2, 60);
    const mobileScale = aspect < 0.9 ? Math.min(1.55, 0.95 / Math.max(0.45, aspect)) : 1;
    const defaultCamPos = new THREE.Vector3(
      0,
      (isMobile ? 6.8 : 5.4) * mobileScale,
      (isMobile ? 7.8 : 6.95) * mobileScale,
    );
    const defaultTarget = new THREE.Vector3(0, 0.05, 0.15);
    camera.position.copy(defaultCamPos);

    // Mandatory studio environment reflection via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Contemplative Late-Afternoon Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialTheme.hemiSky,
      initialTheme.hemiGround,
      initialTheme.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialTheme.keyColor, initialTheme.keyIntensity);
    keyLight.position.set(-7.2, 6.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    const shadowResolution = isSoftwareGl ? 512 : isMobile ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowResolution, shadowResolution);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 6.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3;
    scene.add(keyLight);

    // Subtle cool/warm rim backlight to separate silhouettes from the wooden tray
    const rimLight = new THREE.DirectionalLight(0xc9d9eb, 0.52);
    rimLight.position.set(5.5, 4.5, -6.2);
    scene.add(rimLight);

    // Procedural Textures & Materials
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(maxAnisotropy);
    const palette: MaterialPalette = createMaterialPalette(textures, isSoftwareGl);

    // Static Sandtray & Wooden Table
    const env = buildSandtrayEnvironment(textures);
    env.sandMaterial.color.setHex(initialTheme.sandTint);
    scene.add(env.trayGroup);

    // Instanced decorative natural pebbles along riverbanks and tray corners (42 instances)
    const pebbleCount = 42;
    const pebbleGeo = new THREE.IcosahedronGeometry(0.095, 1);
    pebbleGeo.scale(1.15, 0.52, 0.92);
    const pebbleInstanced = new THREE.InstancedMesh(pebbleGeo, palette.stoneMat, pebbleCount);
    pebbleInstanced.castShadow = true;
    pebbleInstanced.receiveShadow = true;
    for (let i = 0; i < pebbleCount; i++) {
      // Deterministic scatter mostly along river edges & corners
      const seedA = Math.sin(i * 19.37) * 0.5 + 0.5;
      const seedB = Math.cos(i * 41.13) * 0.5 + 0.5;
      let px = (seedA - 0.5) * (TRAY_HALF_W * 1.82);
      let pz = 0;
      if (i < 26) {
        // Along river banks
        const riverZ = 1.25 - 0.24 * px + Math.sin(px * 0.65) * 0.35;
        const side = i % 2 === 0 ? 1 : -1;
        pz = riverZ + side * (0.48 + seedB * 0.35);
      } else {
        // Quiet tray corners
        px = (i % 2 === 0 ? -1 : 1) * (2.6 + seedA * 1.75);
        pz = (i % 4 < 2 ? -1 : 1) * (1.8 + seedB * 1.15);
      }
      const clamped = clampToTray(px, pz);
      const py = sandHeightAt(clamped.x, clamped.z) - 0.015;
      _dummy.position.set(clamped.x, py, clamped.z);
      _dummy.rotation.set(seedA * 0.2, seedB * Math.PI * 2, seedA * 0.15);
      const sc = 0.65 + (i % 5) * 0.18;
      _dummy.scale.set(sc, sc * 0.85, sc);
      _dummy.updateMatrix();
      pebbleInstanced.setMatrixAt(i, _dummy.matrix);
      const shade = 0.72 + seedB * 0.36;
      _color.setRGB(shade, shade * 0.98, shade * 0.94);
      pebbleInstanced.setColorAt(i, _color);
    }
    pebbleInstanced.instanceMatrix.needsUpdate = true;
    if (pebbleInstanced.instanceColor) pebbleInstanced.instanceColor.needsUpdate = true;
    pebbleInstanced.computeBoundingSphere();
    scene.add(pebbleInstanced);

    // Tiny scattered mineral grains add irregular highlights to the raked sand.
    // Instancing keeps the extra geometric detail to a single draw call.
    const grainCount = isSoftwareGl ? 200 : isMobile ? 900 : 1800;
    const grainGeo = new THREE.IcosahedronGeometry(0.012, 0);
    const grainMat = new THREE.MeshStandardMaterial({
      color: 0xd7c6a5, roughness: 0.86, metalness: 0.02,
    });
    const grains = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
    for (let i = 0; i < grainCount; i++) {
      const random = (n: number) => {
        const value = Math.sin((i + 1) * n) * 43758.5453;
        return value - Math.floor(value);
      };
      const x = (random(12.9898) - 0.5) * (TRAY_HALF_W * 1.96);
      const z = (random(78.233) - 0.5) * (TRAY_HALF_D * 1.96);
      _dummy.position.set(x, sandHeightAt(x, z) + 0.004, z);
      _dummy.rotation.set(random(22.1) * Math.PI, random(39.7) * Math.PI, 0);
      const size = 0.35 + random(62.8) * 1.2;
      _dummy.scale.set(size, size * 0.5, size);
      _dummy.updateMatrix();
      grains.setMatrixAt(i, _dummy.matrix);
      const shade = 0.72 + random(41.3) * 0.28;
      _color.setRGB(shade, shade * 0.96, shade * 0.87);
      grains.setColorAt(i, _color);
    }
    grains.instanceMatrix.needsUpdate = true;
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    grains.computeBoundingSphere();
    scene.add(grains);

    // Soft, individually varied airborne dust, animated in the vertex shader.
    // Points keep hundreds of particles in one draw call without per-frame CPU updates.
    const dustCount = isSoftwareGl ? 45 : isMobile ? 180 : 360;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustVariation = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const random = (n: number) => {
        const value = Math.sin((i + 1) * n) * 43758.5453;
        return value - Math.floor(value);
      };
      dustPositions.set([(random(12.9898) - 0.5) * 9, 0.2 + random(78.233) * 3.3, (random(37.719) - 0.5) * 6.5], i * 3);
      dustVariation.set([random(19.19), random(53.13), random(91.73)], i * 3);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('variation', new THREE.BufferAttribute(dustVariation, 3));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uColor: { value: new THREE.Color(0xffdfad) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 variation;
        varying float vOpacity;
        void main() {
          vec3 p = position;
          float phase = variation.x * 6.28318;
          p.x += sin(uTime * (0.12 + variation.y * 0.16) + phase) * 0.17;
          p.y += cos(uTime * (0.10 + variation.z * 0.12) + phase) * 0.10;
          p.z += sin(uTime * 0.09 + phase * 1.7) * 0.14;
          vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * viewPosition;
          gl_PointSize = clamp((2.0 + variation.y * 4.0) * uPixelRatio * (5.0 / max(1.0, -viewPosition.z)), 1.0, 12.0);
          vOpacity = (0.16 + variation.z * 0.36) * (0.8 + 0.2 * sin(uTime * 0.6 + phase));
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vOpacity;
        void main() {
          float radius = length(gl_PointCoord - vec2(0.5));
          float glow = 1.0 - smoothstep(0.05, 0.5, radius);
          gl_FragColor = vec4(uColor, glow * vOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    // Dynamic groups
    const objectsRoot = new THREE.Group();
    const boundariesRoot = new THREE.Group();
    const pathsRoot = new THREE.Group();
    const previewPathRoot = new THREE.Group();
    scene.add(boundariesRoot, pathsRoot, previewPathRoot, objectsRoot);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2.22;
    controls.minDistance = 4.2;
    controls.maxDistance = 13.5;
    controls.panSpeed = 0.7;
    controls.rotateSpeed = isMobile ? 0.55 : 0.75;
    controls.update();

    // Map of active 3D object groups & animation lift state
    const objectMeshMap = new Map<string, THREE.Group>();
    const liftMap = new Map<string, number>();
    const boundaryMeshMap = new Map<string, THREE.Group>();
    let lastRenderedSignature = '';

    // Camera reset animation state
    let cameraResetting = false;

    const projectAnchors = () => {
      const state = storeRef.current;
      const w = renderer.domElement.clientWidth || width;
      const h = renderer.domElement.clientHeight || height;
      const anchors: ScreenAnchor[] = [];

      if (state.showLabels) {
        for (const obj of state.scene.objects) {
          if (!obj.label) continue;
          const group = objectMeshMap.get(obj.id);
          const worldY = group ? group.position.y : sandHeightAt(obj.x, obj.z);
          const heightOffset =
            obj.kind.startsWith('tree') ? 1.12 : obj.kind.startsWith('portal') ? 0.96 : 0.78;
          _vec3.set(obj.x, worldY + heightOffset * obj.scale, obj.z);
          _vec3.project(camera);
          const visible = _vec3.z > -1 && _vec3.z < 1;
          anchors.push({
            id: obj.id,
            kind: 'object',
            text: obj.label,
            x: ((_vec3.x + 1) / 2) * w,
            y: ((-_vec3.y + 1) / 2) * h,
            visible,
            selected: state.selection?.type === 'object' && state.selection.id === obj.id,
            subtitle: obj.name,
          });
        }

        for (const b of state.scene.boundaries) {
          if (!b.label) continue;
          _vec3.set(b.x, Math.max(0, sandHeightAt(b.x, b.z)) + 0.14, b.z - b.radius * 0.85);
          _vec3.project(camera);
          anchors.push({
            id: b.id,
            kind: 'boundary',
            text: b.label,
            x: ((_vec3.x + 1) / 2) * w,
            y: ((-_vec3.y + 1) / 2) * h,
            visible: _vec3.z > -1 && _vec3.z < 1,
            selected: state.selection?.type === 'boundary' && state.selection.id === b.id,
          });
        }

        for (const lbl of state.scene.standaloneLabels) {
          _vec3.set(lbl.x, sandHeightAt(lbl.x, lbl.z) + 0.18, lbl.z);
          _vec3.project(camera);
          anchors.push({
            id: lbl.id,
            kind: 'label',
            text: lbl.text,
            x: ((_vec3.x + 1) / 2) * w,
            y: ((-_vec3.y + 1) / 2) * h,
            visible: _vec3.z > -1 && _vec3.z < 1,
            selected: state.selection?.type === 'label' && state.selection.id === lbl.id,
          });
        }
      }

      const previous = storeRef.current.screenAnchors;
      const changed = previous.length !== anchors.length || anchors.some((anchor, i) => {
        const old = previous[i];
        return !old || anchor.id !== old.id || anchor.text !== old.text ||
          anchor.subtitle !== old.subtitle || anchor.visible !== old.visible ||
          anchor.selected !== old.selected || Math.abs(anchor.x - old.x) > 0.2 ||
          Math.abs(anchor.y - old.y) > 0.2;
      });
      if (changed) storeRef.current.setScreenAnchors(anchors);
    };

    const syncSceneWithStore = () => {
      const state = storeRef.current;
      const theme = THEME_PRESETS[state.scene.theme];

      // Update theme lighting & atmosphere
      if (scene.background instanceof THREE.Color) {
        scene.background.setHex(theme.background);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(theme.fogColor);
      }
      keyLight.color.setHex(theme.keyColor);
      keyLight.intensity = theme.keyIntensity;
      hemiLight.color.setHex(theme.hemiSky);
      hemiLight.groundColor.setHex(theme.hemiGround);
      hemiLight.intensity = theme.hemiIntensity;
      env.sandMaterial.color.setHex(theme.sandTint);

      const sig = JSON.stringify({
        objects: state.scene.objects,
        boundaries: state.scene.boundaries,
        paths: state.scene.paths,
        selection: state.selection,
        groupSelectionIds: state.groupSelectionIds,
        activePathPoints: state.activePathPoints,
        pathDrawMode: state.pathDrawMode,
      });

      if (sig === lastRenderedSignature) return;
      lastRenderedSignature = sig;

      // Rebuild/sync objects cleanly
      const activeIds = new Set(state.scene.objects.map((o) => o.id));
      for (const [id, mesh] of objectMeshMap.entries()) {
        if (!activeIds.has(id)) {
          objectsRoot.remove(mesh);
          objectMeshMap.delete(id);
          liftMap.delete(id);
        }
      }

      for (const obj of state.scene.objects) {
        const existing = objectMeshMap.get(obj.id);
        let group: THREE.Group;
        if (
          !existing ||
          existing.userData.kind !== obj.kind ||
          existing.userData.tone !== obj.tone
        ) {
          if (existing) objectsRoot.remove(existing);
          group = buildTerritoryObjectGroup(obj, palette);
          group.userData.tone = obj.tone;
          objectMeshMap.set(obj.id, group);
          objectsRoot.add(group);
        } else {
          group = existing;
        }

        const isSelected =
          (state.selection?.type === 'object' && state.selection.id === obj.id) ||
          state.groupSelectionIds.includes(obj.id);
        const lift = liftMap.get(obj.id) ?? 0;
        const groundY = sandHeightAt(obj.x, obj.z);
        group.position.set(obj.x, groundY + lift, obj.z);
        group.rotation.y = obj.rotationY;
        group.scale.setScalar(obj.scale);

        const ring = group.getObjectByName('__selection_ring');
        if (ring) {
          ring.visible = isSelected;
          ring.position.y = 0.016 - lift;
        }
        const shadow = group.getObjectByName('__contact_shadow') as THREE.Mesh | undefined;
        if (shadow) {
          shadow.position.y = 0.012 - lift;
          const sMat = shadow.material as THREE.MeshBasicMaterial;
          sMat.opacity = lift > 0.02 ? 0.68 : isSelected ? 0.58 : 0.45;
          const sScale = 1 + lift * 0.65;
          shadow.scale.set(sScale, 1, sScale);
        }
      }

      // Rebuild boundaries
      while (boundariesRoot.children.length > 0) {
        boundariesRoot.remove(boundariesRoot.children[0]);
      }
      boundaryMeshMap.clear();
      for (const b of state.scene.boundaries) {
        const isSel = state.selection?.type === 'boundary' && state.selection.id === b.id;
        const bGroup = buildBoundaryGroup(b, isSel);
        boundaryMeshMap.set(b.id, bGroup);
        boundariesRoot.add(bGroup);
      }

      // Rebuild paths
      while (pathsRoot.children.length > 0) {
        pathsRoot.remove(pathsRoot.children[0]);
      }
      for (const p of state.scene.paths) {
        const isSel = state.selection?.type === 'path' && state.selection.id === p.id;
        const pGroup = buildPathGroup(p, palette, isSel);
        pathsRoot.add(pGroup);
      }

      // Rebuild live path drawing preview
      while (previewPathRoot.children.length > 0) {
        previewPathRoot.remove(previewPathRoot.children[0]);
      }
      if (state.pathDrawMode !== 'none' && state.activePathPoints.length >= 2) {
        const previewGroup = buildPathGroup(
          {
            id: '__preview',
            points: state.activePathPoints,
            style: state.pathDrawMode,
          },
          palette,
          true,
        );
        previewPathRoot.add(previewGroup);
      }
    };

    syncSceneRef.current = syncSceneWithStore;

    // Coalesced on-demand render loop + software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed || renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTickTime) / 1000));
        lastTickTime = now;

        let needsFollowUp = false;

        // Exponential damping for lifted objects (selection/drag feedback)
        const state = storeRef.current;
        for (const obj of state.scene.objects) {
          const isBeingDragged = dragState.active && dragState.kind === 'object' && dragState.id === obj.id;
          const isSelected = state.selection?.type === 'object' && state.selection.id === obj.id;
          const targetLift = isBeingDragged ? 0.14 : isSelected ? 0.035 : 0;
          const curLift = liftMap.get(obj.id) ?? 0;
          const nextLift = prefersReducedMotion
            ? targetLift
            : THREE.MathUtils.damp(curLift, targetLift, 14, dt);
          if (Math.abs(nextLift - targetLift) > 0.002) {
            liftMap.set(obj.id, nextLift);
            needsFollowUp = true;
          } else {
            liftMap.set(obj.id, targetLift);
          }

          const group = objectMeshMap.get(obj.id);
          if (group) {
            const groundY = sandHeightAt(obj.x, obj.z);
            group.position.y = groundY + (liftMap.get(obj.id) ?? 0);
            const ring = group.getObjectByName('__selection_ring');
            if (ring) ring.position.y = 0.016 - (liftMap.get(obj.id) ?? 0);
            const shadow = group.getObjectByName('__contact_shadow') as THREE.Mesh | undefined;
            if (shadow) {
              shadow.position.y = 0.012 - (liftMap.get(obj.id) ?? 0);
              const sScale = 1 + (liftMap.get(obj.id) ?? 0) * 0.65;
              shadow.scale.set(sScale, 1, sScale);
            }
          }
        }

        // Camera smooth reset damping
        if (cameraResetting) {
          const factor = prefersReducedMotion ? 1 : 1 - Math.exp(-8 * dt);
          camera.position.lerp(defaultCamPos, factor);
          controls.target.lerp(defaultTarget, factor);
          if (
            camera.position.distanceTo(defaultCamPos) < 0.02 &&
            controls.target.distanceTo(defaultTarget) < 0.02
          ) {
            camera.position.copy(defaultCamPos);
            controls.target.copy(defaultTarget);
            cameraResetting = false;
          } else {
            needsFollowUp = true;
          }
        }

        // Pause ambient animation in hidden tabs and respect reduced motion.
        if (!prefersReducedMotion && !isSoftwareGl && !document.hidden) {
          dustMat.uniforms.uTime.value = now * 0.001;
          needsFollowUp = true;
        }

        const controlsChanged = controls.update();
        if (controlsChanged) {
          // Keep orbit target softly clamped over the table
          controls.target.x = THREE.MathUtils.clamp(controls.target.x, -3.5, 3.5);
          controls.target.y = THREE.MathUtils.clamp(controls.target.y, -0.2, 1.5);
          controls.target.z = THREE.MathUtils.clamp(controls.target.z, -2.8, 2.8);
          if (!isSoftwareGl && controls.enableDamping) {
            needsFollowUp = true;
          }
        }

        renderer.render(scene, camera);
        projectAnchors();

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsFollowUp) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    // Export PNG handler (must call renderer.render synchronously before toDataURL)
    exportFnRef.current = () => {
      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `territorio-dos-vinculos-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      storeRef.current.setStatusMessage('Imagem do território exportada');
    };

    resetCamFnRef.current = () => {
      cameraResetting = true;
      requestRender();
    };

    // Drag & Interaction State
    const dragState: {
      active: boolean;
      kind: 'object' | 'boundary' | 'path' | null;
      id: string | null;
      offsetX: number;
      offsetZ: number;
      lastX: number;
      lastZ: number;
      snapshotCommitted: boolean;
      pathPoints: Array<{ x: number; z: number }>;
    } = {
      active: false,
      kind: null,
      id: null,
      offsetX: 0,
      offsetZ: 0,
      lastX: 0,
      lastZ: 0,
      snapshotCommitted: false,
      pathPoints: [],
    };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findObjectIdFromHit = (obj: THREE.Object3D): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.objectId === 'string') return cur.userData.objectId;
        cur = cur.parent;
      }
      return null;
    };

    const findBoundaryIdFromHit = (obj: THREE.Object3D): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.boundaryId === 'string') return cur.userData.boundaryId;
        cur = cur.parent;
      }
      return null;
    };

    const findPathIdFromHit = (obj: THREE.Object3D): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.pathId === 'string') return cur.userData.pathId;
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      updatePointer(e);
      _raycaster.setFromCamera(_pointer, camera);

      const state = storeRef.current;

      // 1. Drawing path mode
      if (state.pathDrawMode !== 'none') {
        const sandHits = _raycaster.intersectObject(env.sandMesh, false);
        if (sandHits.length > 0) {
          controls.enabled = false;
          const pt = clampToTray(sandHits[0].point.x, sandHits[0].point.z);
          dragState.active = true;
          dragState.kind = 'path';
          dragState.pathPoints = [pt];
          state.setActivePathPoints([pt]);
          soundscape.playSandSlide(0.6);
          requestRender();
        }
        return;
      }

      // 2. Placing standalone label mode
      if (state.placingLabelMode) {
        const sandHits = _raycaster.intersectObject(env.sandMesh, false);
        if (sandHits.length > 0) {
          state.addStandaloneLabel('novo ponto', sandHits[0].point.x, sandHits[0].point.z);
          soundscape.playWoodTap(1.1);
          requestRender();
        }
        return;
      }

      // 3. Hit test interactive objects first
      const objHits = _raycaster.intersectObjects(objectsRoot.children, true);
      if (objHits.length > 0) {
        const hitId = findObjectIdFromHit(objHits[0].object);
        if (hitId) {
          const hitObj = state.scene.objects.find((o) => o.id === hitId);
          if (hitObj) {
            if (e.shiftKey) {
              state.toggleGroupObject(hitId);
            } else {
              if (!state.groupSelectionIds.includes(hitId)) {
                state.clearGroupSelection();
              }
              state.setSelection({ type: 'object', id: hitId });
            }

            controls.enabled = false;
            _dragPlane.constant = -sandHeightAt(hitObj.x, hitObj.z);
            _raycaster.ray.intersectPlane(_dragPlane, _hitPoint);

            dragState.active = true;
            dragState.kind = 'object';
            dragState.id = hitId;
            dragState.offsetX = hitObj.x - _hitPoint.x;
            dragState.offsetZ = hitObj.z - _hitPoint.z;
            dragState.lastX = hitObj.x;
            dragState.lastZ = hitObj.z;
            dragState.snapshotCommitted = false;

            soundscape.playWoodTap(hitObj.kind.startsWith('stone') ? 0.72 : 1.05);
            requestRender();
            return;
          }
        }
      }

      // 4. Hit test boundaries (ring or disc)
      const bndHits = _raycaster.intersectObjects(boundariesRoot.children, true);
      if (bndHits.length > 0) {
        const bId = findBoundaryIdFromHit(bndHits[0].object);
        if (bId) {
          const bnd = state.scene.boundaries.find((b) => b.id === bId);
          if (bnd) {
            state.setSelection({ type: 'boundary', id: bId });
            controls.enabled = false;
            _dragPlane.constant = 0;
            _raycaster.ray.intersectPlane(_dragPlane, _hitPoint);
            dragState.active = true;
            dragState.kind = 'boundary';
            dragState.id = bId;
            dragState.offsetX = bnd.x - _hitPoint.x;
            dragState.offsetZ = bnd.z - _hitPoint.z;
            dragState.snapshotCommitted = false;
            requestRender();
            return;
          }
        }
      }

      // 5. Hit test paths
      const pathHits = _raycaster.intersectObjects(pathsRoot.children, true);
      if (pathHits.length > 0) {
        const pId = findPathIdFromHit(pathHits[0].object);
        if (pId) {
          state.setSelection({ type: 'path', id: pId });
          requestRender();
          return;
        }
      }

      // 6. Empty sand click deselects
      if (state.selection) {
        state.setSelection(null);
        state.clearGroupSelection();
        onDistanceHintRef.current(null);
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragState.active) return;
      updatePointer(e);
      _raycaster.setFromCamera(_pointer, camera);
      const state = storeRef.current;

      if (dragState.kind === 'path' && state.pathDrawMode !== 'none') {
        const sandHits = _raycaster.intersectObject(env.sandMesh, false);
        if (sandHits.length > 0) {
          const pt = clampToTray(sandHits[0].point.x, sandHits[0].point.z);
          const last = dragState.pathPoints[dragState.pathPoints.length - 1];
          if (!last || Math.hypot(pt.x - last.x, pt.z - last.z) >= 0.16) {
            dragState.pathPoints.push(pt);
            state.setActivePathPoints([...dragState.pathPoints]);
            soundscape.playSandSlide(0.55);
            requestRender();
          }
        }
        return;
      }

      if (dragState.kind === 'object' && dragState.id) {
        _dragPlane.constant = 0;
        if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          if (!dragState.snapshotCommitted) {
            state.commitSnapshot();
            dragState.snapshotCommitted = true;
          }
          const rawX = _hitPoint.x + dragState.offsetX;
          const rawZ = _hitPoint.z + dragState.offsetZ;

          if (
            state.groupSelectionIds.length > 1 &&
            state.groupSelectionIds.includes(dragState.id)
          ) {
            const clamped = clampToTray(rawX, rawZ);
            const dx = clamped.x - dragState.lastX;
            const dz = clamped.z - dragState.lastZ;
            dragState.lastX = clamped.x;
            dragState.lastZ = clamped.z;
            state.moveGroupDelta(state.groupSelectionIds, dx, dz);
          } else {
            const snapped = applyGentleSnap(
              rawX,
              rawZ,
              state.scene.boundaries,
              state.snapEnabled,
            );
            state.updateObjectPosition(dragState.id, snapped.x, snapped.z, false);

            // Compute subtle distance hint to nearest neighbor
            let nearestName = '';
            let nearestDist = Infinity;
            for (const other of state.scene.objects) {
              if (other.id === dragState.id) continue;
              const d = distanceBetween(snapped, other);
              if (d < nearestDist) {
                nearestDist = d;
                nearestName = other.label || other.name;
              }
            }
            if (nearestName && nearestDist < 4.5) {
              const cm = Math.round(nearestDist * 10);
              onDistanceHintRef.current(`Distância até ${nearestName}: ~${cm} cm`);
            } else {
              onDistanceHintRef.current(null);
            }
          }

          soundscape.playSandSlide(0.45);
          requestRender();
        }
        return;
      }

      if (dragState.kind === 'boundary' && dragState.id) {
        _dragPlane.constant = 0;
        if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          if (!dragState.snapshotCommitted) {
            state.commitSnapshot();
            dragState.snapshotCommitted = true;
          }
          const rawX = _hitPoint.x + dragState.offsetX;
          const rawZ = _hitPoint.z + dragState.offsetZ;
          state.updateBoundary(dragState.id, { x: rawX, z: rawZ }, false);
          requestRender();
        }
      }
    };

    const onPointerUp = () => {
      if (!dragState.active) return;
      const state = storeRef.current;

      if (dragState.kind === 'path' && state.pathDrawMode !== 'none') {
        if (dragState.pathPoints.length >= 2) {
          state.finishDrawingPath(dragState.pathPoints, state.pathDrawMode);
          soundscape.playStoneSettle();
        } else {
          state.setActivePathPoints([]);
        }
      } else if (dragState.kind === 'object' && dragState.snapshotCommitted) {
        soundscape.playStoneSettle();
      }

      dragState.active = false;
      dragState.kind = null;
      dragState.id = null;
      dragState.pathPoints = [];
      controls.enabled = true;
      onDistanceHintRef.current(null);
      requestRender();
    };

    const cancelOrbitOnStart = () => {
      cameraResetting = false;
      requestRender();
    };
    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', cancelOrbitOnStart);

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextAspect = w / h;
      const nextIsMobile = w < 768;
      camera.aspect = nextAspect;
      camera.fov = nextIsMobile ? 44 : 36;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (nextIsMobile && !dragState.active) {
        const sc = nextAspect < 0.9 ? Math.min(1.55, 0.95 / Math.max(0.45, nextAspect)) : 1;
        camera.position.set(0, 6.8 * sc, 7.8 * sc);
        controls.update();
      }
      requestRender();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObserver?.observe(container);
    document.addEventListener('visibilitychange', requestRender);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    const onContextRestored = () => {
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Initial populate & shader warm-up
    syncSceneWithStore();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      controls.removeEventListener('start', cancelOrbitOnStart);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', requestRender);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      pebbleGeo.dispose();
      grainGeo.dispose();
      grainMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      env.dispose();
      palette.dispose();
      textures.dispose();
      envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full relative select-none" />;
}
