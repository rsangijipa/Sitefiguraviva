import * as THREE from 'three';
import { nextFrame, type View } from '../core/engine';
import { barkSampler, groundSampler, makeTexSet, pbrMaterial, shingleSampler, stoneSampler, woodSampler, type TexSet } from '../core/pbr';
import {
  addWind,
  cloneSky,
  createDust,
  createFallingLeaves,
  createFireflies,
  createRain,
  createSky,
  leafTexture,
  lerpSky,
  skyParams,
  type SkyParams,
} from '../core/effects';
import { boxUV, cylinderBetween, ellipsoid, mergeStatic, mesh, rockGeometry, taperedTube } from '../core/model';
import { fbmT, rng } from '../core/noise';
import type { SceneBuilder } from '../types';

/**
 * CASA DA ÁRVORE DAS EMOÇÕES — clareira com uma árvore antiga e uma casa no alto.
 * Cada sentir muda o "clima" da clareira: luz, céu, vento, chuva, vaga-lumes e folhas.
 * O clima é uma metáfora de acolhimento; nenhuma emoção é tratada como certa ou errada.
 */

interface Climate {
  key: string;
  label: string;
  message: string;
  sky: SkyParams;
  sunPos: THREE.Vector3;
  sunColor: THREE.Color;
  sunI: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
  env: number;
  fog: THREE.Color;
  fogDensity: number;
  exposure: number;
  wind: number;
  rain: number;
  leaves: number;
  fireflies: number;
  pollen: number;
  lamps: number;
  wet: number;
  petals: boolean;
  lift: THREE.Vector3;
  gain: THREE.Vector3;
  audio: { birds: number; wind: number; rain: number; crickets: number };
}

const climate = (c: Omit<Climate, 'sunPos' | 'sunColor' | 'hemiSky' | 'hemiGround' | 'fog' | 'lift' | 'gain'> & {
  sunPos: [number, number, number];
  sunColor: string;
  hemi: [string, string];
  fog: string;
  lift: [number, number, number];
  gain: [number, number, number];
}): Climate => ({
  ...c,
  sunPos: new THREE.Vector3(...c.sunPos),
  sunColor: new THREE.Color(c.sunColor),
  hemiSky: new THREE.Color(c.hemi[0]),
  hemiGround: new THREE.Color(c.hemi[1]),
  fog: new THREE.Color(c.fog),
  lift: new THREE.Vector3(...c.lift),
  gain: new THREE.Vector3(...c.gain),
});

const CLIMATES: Record<string, Climate> = {
  Alegria: climate({
    key: 'Alegria',
    label: 'sol quente na clareira',
    message: 'Alegria: o sol aquece a clareira e a brisa passa leve pelas folhas.',
    sky: skyParams({ top: '#3f78c8', horizon: '#cfe3f2', bottom: '#6b7a55', sun: '#fff1d6', sunDir: [26, 30, 16], sunSize: 0.03, clouds: 0.34, cloudColor: '#ffffff' }),
    sunPos: [26, 30, 16],
    sunColor: '#fff0d4',
    sunI: 4.2,
    hemi: ['#cfe2ff', '#5d6b3a'],
    hemiI: 0.55,
    env: 0.6,
    fog: '#c9dbe6',
    fogDensity: 0.006,
    exposure: 0.95,
    wind: 0.55,
    rain: 0,
    leaves: 0.08,
    fireflies: 0,
    pollen: 1,
    lamps: 0.15,
    wet: 0,
    petals: false,
    lift: [0, 0.004, 0.01],
    gain: [1.02, 1.01, 0.98],
    audio: { birds: 0.6, wind: 0.2, rain: 0, crickets: 0 },
  }),
  Tristeza: climate({
    key: 'Tristeza',
    label: 'chuva mansa',
    message: 'Tristeza: uma chuva mansa cai sobre as folhas. A casa continua abrigando.',
    sky: skyParams({ top: '#4c5868', horizon: '#8d98a3', bottom: '#3c4238', sun: '#9aa6b2', sunDir: [10, 25, -12], sunSize: 0.02, clouds: 0.98, cloudColor: '#7b8592' }),
    sunPos: [10, 25, -12],
    sunColor: '#aeb9c6',
    sunI: 0.9,
    hemi: ['#9aa7b6', '#3a4033'],
    hemiI: 0.75,
    env: 0.45,
    fog: '#7f8a94',
    fogDensity: 0.022,
    exposure: 1.15,
    wind: 0.35,
    rain: 1,
    leaves: 0.12,
    fireflies: 0,
    pollen: 0,
    lamps: 0.75,
    wet: 1,
    petals: false,
    lift: [0, 0.008, 0.02],
    gain: [0.95, 0.98, 1.04],
    audio: { birds: 0, wind: 0.25, rain: 0.8, crickets: 0 },
  }),
  Medo: climate({
    key: 'Medo',
    label: 'noite com lanternas',
    message: 'Medo: a noite chega, mas as lanternas se acendem e a casa fica iluminada.',
    sky: skyParams({ top: '#040814', horizon: '#16213c', bottom: '#06080b', sun: '#bccbff', sunDir: [-14, 26, -10], sunSize: 0.022, clouds: 0.2, cloudColor: '#1d2740', stars: 1 }),
    sunPos: [-14, 26, -10],
    sunColor: '#8aa2ff',
    sunI: 0.55,
    hemi: ['#26345a', '#0b0d0a'],
    hemiI: 0.22,
    env: 0.12,
    fog: '#0d1424',
    fogDensity: 0.016,
    exposure: 1.5,
    wind: 0.15,
    rain: 0,
    leaves: 0,
    fireflies: 1,
    pollen: 0,
    lamps: 1.6,
    wet: 0.3,
    petals: false,
    lift: [0, 0.008, 0.026],
    gain: [0.98, 0.99, 1.04],
    audio: { birds: 0, wind: 0.1, rain: 0, crickets: 0.7 },
  }),
  Raiva: climate({
    key: 'Raiva',
    label: 'vento forte na copa',
    message: 'Raiva: o vento sopra forte na copa. As raízes seguram firme a árvore.',
    sky: skyParams({ top: '#3a2d3a', horizon: '#e0703a', bottom: '#3a2a20', sun: '#ff8a4a', sunDir: [-30, 7, 14], sunSize: 0.04, clouds: 0.72, cloudColor: '#8a4a3a' }),
    sunPos: [-30, 7, 14],
    sunColor: '#ff8a4a',
    sunI: 3.6,
    hemi: ['#e08a6a', '#3a2a1c'],
    hemiI: 0.35,
    env: 0.35,
    fog: '#a0624a',
    fogDensity: 0.012,
    exposure: 1.05,
    wind: 2.4,
    rain: 0,
    leaves: 1,
    fireflies: 0,
    pollen: 0,
    lamps: 0.35,
    wet: 0,
    petals: false,
    lift: [0.02, 0.006, 0],
    gain: [1.06, 0.98, 0.92],
    audio: { birds: 0, wind: 0.9, rain: 0, crickets: 0 },
  }),
  Surpresa: climate({
    key: 'Surpresa',
    label: 'caleidoscópio de folhas e luz',
    message: 'Surpresa: a luz muda de cor e pétalas giram pelo ar. O que você percebe primeiro?',
    sky: skyParams({ top: '#4a3d8a', horizon: '#f2a6c8', bottom: '#4a3a50', sun: '#ffc6e0', sunDir: [-20, 10, -18], sunSize: 0.035, clouds: 0.5, cloudColor: '#f5b8d8' }),
    sunPos: [-20, 10, -18],
    sunColor: '#ffc2dc',
    sunI: 3.2,
    hemi: ['#d8b8ff', '#4a4040'],
    hemiI: 0.5,
    env: 0.5,
    fog: '#c8a0c8',
    fogDensity: 0.01,
    exposure: 1.05,
    wind: 0.9,
    rain: 0,
    leaves: 1,
    fireflies: 0.8,
    pollen: 0.6,
    lamps: 0.6,
    wet: 0,
    petals: true,
    lift: [0.01, 0, 0.02],
    gain: [1.03, 0.98, 1.04],
    audio: { birds: 0.3, wind: 0.3, rain: 0, crickets: 0 },
  }),
};
const ORDER = ['Alegria', 'Tristeza', 'Medo', 'Raiva', 'Surpresa'];

const DECK_Y = 4.8;

export const buildCasaArvore: SceneBuilder = async (host) => {
  const { engine, audio } = host;
  const { scene } = engine;
  const q = engine.quality;
  const hi = q === 'alta';
  const lo = q === 'baixa';
  const S = Math.min(512, engine.texSize);
  const aniso = engine.aniso;
  const step = async (p: number, label: string) => {
    host.setLoading(p, label);
    await nextFrame();
  };

  /* ------------------------------- texturas -------------------------------- */
  await step(0.05, 'Desenhando a casca da árvore antiga');
  const barkSet = makeTexSet({ size: S, aniso, normalStrength: 3.2, sample: barkSampler(6) });
  await step(0.15, 'Preparando o solo da clareira');
  const groundSet = makeTexSet({ size: S, aniso, normalStrength: 1.8, sample: groundSampler(9) });
  groundSet.map.repeat.set(40, 40);
  groundSet.normalMap.repeat.set(40, 40);
  groundSet.roughnessMap.repeat.set(40, 40);
  await step(0.24, 'Serrando tábuas e telhas de madeira');
  const deckSet = makeTexSet({ size: S, aniso, normalStrength: 2.4, sample: woodSampler({ light: '#9a7552', dark: '#4a3322', planks: 6, gloss: 0.15, weathered: 0.45, seed: 31 }) });
  const boardSet = makeTexSet({ size: S, aniso, normalStrength: 2.2, sample: woodSampler({ light: '#a8784a', dark: '#5a3a22', planks: 5, gloss: 0.2, weathered: 0.25, seed: 37 }) });
  rotateSet(boardSet);
  const shingleSet = makeTexSet({ size: S, aniso, normalStrength: 3, sample: shingleSampler(2) });
  const beamSet = makeTexSet({ size: Math.min(256, S), aniso, normalStrength: 1.6, sample: woodSampler({ light: '#6b4a30', dark: '#2e1e12', gloss: 0.2, seed: 41 }) });
  const stoneSet = makeTexSet({ size: Math.min(256, S), aniso, normalStrength: 2.4, sample: stoneSampler('#9a968a', '#55524a', 22, 1) });

  /* ------------------------------- materiais ------------------------------- */
  const bark = pbrMaterial(barkSet, {}, 1.6);
  const groundMat = pbrMaterial(groundSet, {}, 1);
  const deck = pbrMaterial(deckSet, {}, 1);
  const boards = pbrMaterial(boardSet, {}, 1);
  const shingles = pbrMaterial(shingleSet, {}, 1.4);
  const beams = pbrMaterial(beamSet, {}, 1);
  const stone = pbrMaterial(stoneSet, {}, 1.2);
  const rope = new THREE.MeshStandardMaterial({ color: '#b39a72', roughness: 0.95 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2b2a28', roughness: 0.5, metalness: 0.7 });
  const windowGlow = new THREE.MeshStandardMaterial({ color: '#2a1c10', emissive: new THREE.Color('#ffb062'), emissiveIntensity: 1.2, roughness: 0.2 });
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: new THREE.Color('#ffb45c'), emissiveIntensity: 3, roughness: 0.3 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf8a').multiplyScalar(4) });
  const windStrength = { value: 0.5 };
  const windTime = { value: 0 };

  /* ------------------------------ céu e terreno ----------------------------- */
  await step(0.32, 'Abrindo o céu e moldando a clareira');
  const sky = createSky(600);
  scene.add(sky.object);
  scene.fog = new THREE.FogExp2('#c9dbe6', 0.006);

  const groundGeo = new THREE.PlaneGeometry(240, 240, lo ? 96 : 160, lo ? 96 : 160);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position as THREE.BufferAttribute;
  const heightAt = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const hill = (fbmT(x / 60 + 0.5, z / 60 + 0.5, 4, 4, 3) - 0.45) * 16;
    const k = THREE.MathUtils.smoothstep(r, 20, 60);
    return hill * k + Math.sin(x * 0.15) * Math.cos(z * 0.13) * 0.15 * (1 - k);
  };
  for (let i = 0; i < gp.count; i++) gp.setY(i, heightAt(gp.getX(i), gp.getZ(i)));
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // linha de árvores distantes (silhuetas em camadas de neblina)
  const farTree = new THREE.Group();
  const coneGeo = new THREE.ConeGeometry(1, 1, 7);
  const blobGeo = new THREE.IcosahedronGeometry(1, 1);
  const farMat = new THREE.MeshStandardMaterial({ color: '#1f3320', roughness: 1 });
  const fr = rng(19);
  const farCount = lo ? 120 : 260;
  const farCones = new THREE.InstancedMesh(coneGeo, farMat, farCount);
  const farBlobs = new THREE.InstancedMesh(blobGeo, farMat, farCount);
  const m4 = new THREE.Matrix4();
  const tq = new THREE.Quaternion();
  for (let i = 0; i < farCount; i++) {
    const a = fr() * Math.PI * 2;
    const r = 46 + fr() * 70;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = 8 + fr() * 8;
    const y = heightAt(x, z);
    farCones.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y + h / 2, z), tq, new THREE.Vector3(h * 0.28, h, h * 0.28)));
    const b = 3 + fr() * 3;
    farBlobs.setMatrixAt(i, m4.compose(new THREE.Vector3(x + 3, y + b * 0.9, z - 2), tq, new THREE.Vector3(b, b * 0.85, b)));
  }
  farTree.add(farCones, farBlobs);
  scene.add(farTree);

  // pedras com líquen
  for (const [x, z, s, seed] of [
    [5.5, 3.8, 0.7, 3],
    [-6.2, 2.4, 0.9, 7],
    [3.2, -5.5, 0.5, 11],
    [-3.8, -4.6, 1.1, 5],
    [7.4, -1.6, 0.4, 13],
  ] as [number, number, number, number][]) {
    const r = mesh(rockGeometry(s, seed, hi ? 4 : 3, 0.6), stone, x, heightAt(x, z) + s * 0.12, z);
    r.rotation.y = seed;
    scene.add(r);
  }

  /* --------------------------------- árvore --------------------------------- */
  await step(0.42, 'Fazendo crescer a árvore antiga');
  const tree = new THREE.Group();
  const trunkPts = [new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0.1, 2, 0.05), new THREE.Vector3(-0.15, 4.5, 0.1), new THREE.Vector3(0.05, 7, -0.1), new THREE.Vector3(0.2, 9.5, 0)];
  tree.add(mesh(taperedTube(trunkPts, (t) => 1.25 * (1 - t * 0.55) + Math.max(0, 0.25 - t) * 1.6, { radial: 28, segments: 48, noise: 0.35, uvScale: 0.6, seed: 2 }), bark));
  const rr = rng(8);
  const roots = 8;
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * Math.PI * 2 + rr() * 0.4;
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const len = 2.2 + rr() * 1.6;
    const pts = [
      d.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 1.4, 0)),
      d.clone().multiplyScalar(1.2).add(new THREE.Vector3(0, 0.55, 0)),
      d.clone().multiplyScalar(1.2 + len * 0.6).add(new THREE.Vector3(0, 0.12, 0)),
      d.clone().multiplyScalar(1.2 + len).add(new THREE.Vector3(0, -0.15, 0)),
    ];
    tree.add(mesh(taperedTube(pts, (t) => 0.55 * (1 - t) + 0.05, { radial: 12, segments: 22, noise: 0.25, uvScale: 0.6, seed: 10 + i }), bark));
  }
  // galhos principais e secundários
  const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
  const canopy: { c: THREE.Vector3; r: number }[] = [];
  const limbs = 9;
  for (let i = 0; i < limbs; i++) {
    const t = 0.55 + (i / limbs) * 0.42;
    const s = trunkCurve.getPoint(t);
    const a = i * 2.39 + rr() * 0.5;
    const out = new THREE.Vector3(Math.cos(a), 0.55 + rr() * 0.5, Math.sin(a)).normalize();
    const len = 3.6 + rr() * 2.4 - (t - 0.55) * 3;
    const mid = s.clone().addScaledVector(out, len * 0.5).add(new THREE.Vector3(0, len * 0.08, 0));
    const end = s.clone().addScaledVector(out, len).add(new THREE.Vector3(0, len * 0.18, 0));
    tree.add(mesh(taperedTube([s, mid, end], (u) => 0.42 * (1 - u * 0.8), { radial: 12, segments: 18, noise: 0.2, uvScale: 0.6, seed: 30 + i }), bark));
    canopy.push({ c: end.clone(), r: 2.1 + rr() * 0.8 });
    for (let k = 0; k < 2; k++) {
      const st = mid.clone().lerp(end, 0.2 + k * 0.4);
      const o2 = out.clone().add(new THREE.Vector3((rr() - 0.5) * 1.4, 0.5, (rr() - 0.5) * 1.4)).normalize();
      const e2 = st.clone().addScaledVector(o2, 1.6 + rr());
      tree.add(mesh(taperedTube([st, st.clone().lerp(e2, 0.5).add(new THREE.Vector3(0, 0.15, 0)), e2], (u) => 0.13 * (1 - u * 0.75), { radial: 8, segments: 10, seed: 50 + i * 3 + k }), bark));
      canopy.push({ c: e2.clone(), r: 1.5 + rr() * 0.6 });
    }
  }
  canopy.push({ c: new THREE.Vector3(0, 10.4, 0), r: 2.8 });
  canopy.push({ c: new THREE.Vector3(1.5, 9.4, 1.4), r: 2.3 });
  canopy.push({ c: new THREE.Vector3(-1.6, 9.2, -1.3), r: 2.3 });
  scene.add(mergeStatic(tree));

  // folhagem: cartões de folhas instanciados, animados pelo vento (inclusive na sombra)
  const leafTex = leafTexture({ palette: ['#4f7a2e', '#5f8c36', '#3e6526', '#6f9a3e', '#7aa645'], leaves: 34, size: hi ? 512 : 256, seed: 12 });
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  addWind(leafMat, { strength: windStrength, time: windTime, mode: 'leaves' });
  const leafCount = lo ? 1300 : hi ? 5200 : 2800;
  const leafGeo = new THREE.PlaneGeometry(1.25, 1.25);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const lr = rng(77);
  const lc = new THREE.Color();
  const pos = new THREE.Vector3();
  for (let i = 0; i < leafCount; i++) {
    const cl = canopy[Math.floor(lr() * canopy.length)];
    const u = lr() * Math.PI * 2;
    const v = Math.acos(2 * lr() - 1);
    const rad = cl.r * Math.cbrt(0.35 + lr() * 0.65);
    pos.set(Math.sin(v) * Math.cos(u) * rad, Math.cos(v) * rad * 0.62, Math.sin(v) * Math.sin(u) * rad).add(cl.c);
    tq.setFromEuler(new THREE.Euler(lr() * 6.28, lr() * 6.28, lr() * 6.28));
    leaves.setMatrixAt(i, m4.compose(pos, tq, new THREE.Vector3().setScalar(0.7 + lr() * 0.6)));
    const shade = 0.75 + (pos.y - 6) * 0.05 + lr() * 0.15;
    leaves.setColorAt(i, lc.setRGB(shade * 0.95, shade, shade * 0.9));
  }
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  leaves.customDepthMaterial = addWind(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.5 }), {
    strength: windStrength,
    time: windTime,
    mode: 'leaves',
  });
  scene.add(leaves);

  /* ---------------------------------- grama --------------------------------- */
  await step(0.52, 'Plantando a grama e as flores');
  const bladeGeo = (() => {
    const g = new THREE.PlaneGeometry(0.06, 1, 1, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.5;
      p.setXYZ(i, p.getX(i) * (1 - y * 0.92), y, Math.pow(y, 2) * 0.12);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.97, 0.24);
    return g;
  })();
  const grassMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide });
  addWind(grassMat, { strength: windStrength, time: windTime, mode: 'grass' });
  const prevCompile = grassMat.onBeforeCompile;
  grassMat.onBeforeCompile = (sh, r) => {
    prevCompile.call(grassMat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBladeH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBladeH = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBladeH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.35, 1.08, smoothstep(0.0, 0.9, vBladeH));');
  };
  const grassCount = lo ? 6000 : hi ? 46000 : 20000;
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const gr = rng(3);
  const gc = new THREE.Color();
  for (let i = 0; i < grassCount; i++) {
    const a = gr() * Math.PI * 2;
    const rad = 1.6 + Math.pow(gr(), 0.7) * 22;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    const h = (0.28 + gr() * 0.38) * (rad < 3 ? 0.6 : 1);
    grass.setMatrixAt(i, m4.compose(new THREE.Vector3(x, heightAt(x, z) - 0.02, z), tq.setFromEuler(new THREE.Euler((gr() - 0.5) * 0.3, gr() * 6.28, (gr() - 0.5) * 0.3)), new THREE.Vector3(1, h, 1)));
    const t = gr();
    grass.setColorAt(i, gc.setRGB(0.32 + t * 0.2, 0.5 + t * 0.18, 0.18 + t * 0.06));
  }
  grass.receiveShadow = true;
  grass.userData.noAO = true;
  scene.add(grass);
  const flowerCount = lo ? 200 : 700;
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowerCount);
  const fcols = ['#f4d35e', '#ffffff', '#c39ae6', '#f28aa6', '#ffb35c'];
  for (let i = 0; i < flowerCount; i++) {
    const a = gr() * Math.PI * 2;
    const rad = 2.5 + gr() * 16;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    flowers.setMatrixAt(i, m4.compose(new THREE.Vector3(x, heightAt(x, z) + 0.25 + gr() * 0.15, z), tq.identity(), new THREE.Vector3(1, 0.5, 1)));
    flowers.setColorAt(i, gc.set(fcols[i % fcols.length]));
  }
  scene.add(flowers);

  /* ------------------------------- casa no alto ------------------------------ */
  await step(0.62, 'Montando a casa no alto da árvore');
  const house = new THREE.Group();
  // deque com abertura para o tronco
  const deckParts: [number, number, number, number][] = [
    [-3.6, -2.6, 7.2, 1.5],
    [-3.6, 1.15, 7.2, 4.25],
    [-3.6, -1.1, 2.5, 2.25],
    [1.1, -1.1, 2.5, 2.25],
  ];
  for (const [x0, z0, w, d] of deckParts) {
    const geo = boxUV(w, 0.16, d, 1.8);
    house.add(mesh(geo, deck, x0 + w / 2, DECK_Y, z0 + d / 2));
  }
  // vigas de apoio (mãos-francesas) do tronco até o deque
  for (const [x, z] of [[-3.3, -2.3], [3.3, -2.3], [-3.3, 5.1], [3.3, 5.1], [0, 5.1], [0, -2.3]]) {
    const top = new THREE.Vector3(x, DECK_Y - 0.1, z);
    const base = new THREE.Vector3(x * 0.15, DECK_Y - 2.1, z * 0.12);
    house.add(cylinderBetween(base, top, 0.09, beams, 8));
  }
  for (const x of [-3.5, 3.5]) house.add(mesh(boxUV(0.18, 0.22, 8.2, 0.6), beams, x, DECK_Y - 0.19, 1.5));
  house.add(mesh(boxUV(7.2, 0.22, 0.18, 0.6), beams, 0, DECK_Y - 0.19, -2.5));
  house.add(mesh(boxUV(7.2, 0.22, 0.18, 0.6), beams, 0, DECK_Y - 0.19, 5.5));
  // guarda-corpo
  const railY = DECK_Y + 0.08;
  const rail = (a: THREE.Vector3, b: THREE.Vector3, posts: number) => {
    for (let i = 0; i <= posts; i++) {
      const p = a.clone().lerp(b, i / posts);
      house.add(mesh(boxUV(0.09, 0.95, 0.09, 0.6), beams, p.x, railY + 0.47, p.z));
    }
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const ang = Math.atan2(b.x - a.x, b.z - a.z);
    for (const h of [0.5, 0.92]) {
      const r = mesh(boxUV(0.06, 0.07, len, 0.6), beams, mid.x, railY + h, mid.z);
      r.rotation.y = ang;
      house.add(r);
    }
  };
  rail(new THREE.Vector3(-3.55, 0, -2.55), new THREE.Vector3(3.55, 0, -2.55), 6);
  rail(new THREE.Vector3(-3.55, 0, -2.55), new THREE.Vector3(-3.55, 0, 5.4), 7);
  rail(new THREE.Vector3(3.55, 0, -2.55), new THREE.Vector3(3.55, 0, 5.4), 7);
  rail(new THREE.Vector3(-3.55, 0, 5.4), new THREE.Vector3(-0.8, 0, 5.4), 3);
  rail(new THREE.Vector3(0.8, 0, 5.4), new THREE.Vector3(3.55, 0, 5.4), 3);

  // cabana: paredes de tábuas verticais, janelas iluminadas, porta e telhado de telhas de madeira
  const cab = { x0: -1.9, x1: 1.9, z0: 1.5, z1: 4.3, h: 2.3 };
  const cw = cab.x1 - cab.x0;
  const cd = cab.z1 - cab.z0;
  const cy = DECK_Y + 0.08;
  const wallT = 0.12;
  house.add(mesh(boxUV(cw, cab.h, wallT, 1.6), boards, 0, cy + cab.h / 2, cab.z0 + wallT / 2));
  house.add(mesh(boxUV(wallT, cab.h, cd, 1.6), boards, cab.x0 + wallT / 2, cy + cab.h / 2, (cab.z0 + cab.z1) / 2));
  house.add(mesh(boxUV(wallT, cab.h, cd, 1.6), boards, cab.x1 - wallT / 2, cy + cab.h / 2, (cab.z0 + cab.z1) / 2));
  // fachada com porta (três partes) e frontão
  const doorW = 0.9;
  const doorH = 1.85;
  const fz = cab.z1 - wallT / 2;
  house.add(mesh(boxUV((cw - doorW) / 2, cab.h, wallT, 1.6), boards, cab.x0 + (cw - doorW) / 4, cy + cab.h / 2, fz));
  house.add(mesh(boxUV((cw - doorW) / 2, cab.h, wallT, 1.6), boards, cab.x1 - (cw - doorW) / 4, cy + cab.h / 2, fz));
  house.add(mesh(boxUV(doorW, cab.h - doorH, wallT, 1.6), boards, 0, cy + doorH + (cab.h - doorH) / 2, fz));
  const door = mesh(boxUV(doorW - 0.06, doorH - 0.04, 0.06, 1), beams, 0.15, cy + doorH / 2, fz + 0.12);
  door.rotation.y = -0.6;
  door.position.x = -doorW / 2 + 0.03 + Math.cos(0.6) * (doorW / 2);
  door.position.z = fz + Math.sin(0.6) * (doorW / 2);
  door.userData.keep = true;
  house.add(door);
  const gable = (z: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(-cw / 2 - 0.05, 0);
    sh.lineTo(cw / 2 + 0.05, 0);
    sh.lineTo(0, 1.25);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: wallT, bevelEnabled: false });
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
    house.add(mesh(g, boards, 0, cy + cab.h, z - wallT / 2));
  };
  gable(cab.z0 + wallT / 2);
  gable(cab.z1 - wallT / 2);
  // telhado
  const roofLen = cd + 0.9;
  const slope = Math.hypot(cw / 2 + 0.45, 1.25);
  const ang = Math.atan2(1.25, cw / 2 + 0.05);
  for (const s of [-1, 1]) {
    const r = mesh(boxUV(slope + 0.1, 0.1, roofLen, 1.4), shingles, s * (cw / 4 + 0.15), cy + cab.h + 0.62, (cab.z0 + cab.z1) / 2);
    r.rotation.z = -s * ang;
    house.add(r);
  }
  house.add(mesh(boxUV(0.16, 0.16, roofLen + 0.05, 0.6), beams, 0, cy + cab.h + 1.27, (cab.z0 + cab.z1) / 2));
  house.add(cylinderBetween(new THREE.Vector3(1.1, cy + cab.h + 0.4, 2.2), new THREE.Vector3(1.1, cy + cab.h + 1.6, 2.2), 0.09, iron, 12));
  // janelas luminosas com moldura
  const windowAt = (x: number, y: number, z: number, w: number, h: number, rotY: number) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.PlaneGeometry(w, h), windowGlow, 0, 0, 0.0));
    for (const [ox, oy, sw, shh] of [[0, h / 2, w + 0.12, 0.08], [0, -h / 2, w + 0.16, 0.1], [-w / 2, 0, 0.08, h], [w / 2, 0, 0.08, h], [0, 0, 0.04, h], [0, 0, w, 0.04]] as [number, number, number, number][]) {
      g.add(mesh(boxUV(sw, shh, 0.1, 0.4), beams, ox, oy, 0.03));
    }
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    house.add(g);
  };
  windowAt(-1.15, cy + 1.35, cab.z1 + 0.005, 0.7, 0.8, 0);
  windowAt(1.15, cy + 1.35, cab.z1 + 0.005, 0.7, 0.8, 0);
  windowAt(cab.x1 + 0.005, cy + 1.35, 2.9, 0.9, 0.8, Math.PI / 2);
  windowAt(cab.x0 - 0.005, cy + 1.35, 2.9, 0.9, 0.8, -Math.PI / 2);
  const interior = new THREE.PointLight('#ffb064', 3, 9, 2);
  interior.position.set(0, cy + 1.4, 2.9);
  scene.add(interior);

  // escada de corda
  const ladder = new THREE.Group();
  const lx = 0;
  const lz = 5.5;
  const groundY = heightAt(lx, lz + 0.9);
  for (const sx of [-0.28, 0.28]) {
    ladder.add(mesh(taperedTube([new THREE.Vector3(lx + sx, DECK_Y, lz), new THREE.Vector3(lx + sx * 1.05, (DECK_Y + groundY) / 2, lz + 0.5), new THREE.Vector3(lx + sx, groundY + 0.05, lz + 0.95)], () => 0.025, { radial: 6, segments: 20 }), rope));
  }
  const ladderCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(lx, DECK_Y, lz), new THREE.Vector3(lx, (DECK_Y + groundY) / 2, lz + 0.5), new THREE.Vector3(lx, groundY + 0.05, lz + 0.95)]);
  for (let i = 1; i < 12; i++) {
    const p = ladderCurve.getPoint(i / 12);
    ladder.add(cylinderBetween(p.clone().add(new THREE.Vector3(-0.3, 0, 0)), p.clone().add(new THREE.Vector3(0.3, 0, 0)), 0.03, beams, 8));
  }
  house.add(ladder);
  scene.add(mergeStatic(house));

  // balanço pendurado num galho
  const swing = new THREE.Group();
  const swingTop = new THREE.Vector3(4.6, 7.1, -2.4);
  swing.position.copy(swingTop);
  for (const sx of [-0.35, 0.35]) swing.add(cylinderBetween(new THREE.Vector3(sx, 0, 0), new THREE.Vector3(sx, -5.9, 0), 0.018, rope, 6));
  swing.add(mesh(boxUV(0.9, 0.06, 0.32, 0.5), beams, 0, -5.95, 0));
  scene.add(cylinderBetween(new THREE.Vector3(0.8, 6.6, -0.6), new THREE.Vector3(5.8, 7.3, -2.8), 0.16, bark, 10));
  swing.userData.pick = 'balanco';
  scene.add(swing);

  // lanternas penduradas e varal de luzes
  const lanterns: THREE.PointLight[] = [];
  const lanternGroup = new THREE.Group();
  [[-3.55, 5.4], [3.55, 5.4], [3.55, -2.55], [-3.55, -2.55]].forEach(([x, z], i) => {
    const l = new THREE.Group();
    l.add(cylinderBetween(new THREE.Vector3(0, 1.45, 0), new THREE.Vector3(0, 1.15, 0), 0.008, iron, 4));
    l.add(mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 6), iron, 0, 1.13, 0));
    l.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 6), lampGlass, 0, 0.98, 0));
    l.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.04, 6), iron, 0, 0.84, 0));
    if (i < (lo ? 1 : 2)) {
      const pl = new THREE.PointLight('#ffb45c', 1, 8, 2);
      pl.position.y = 0.98;
      l.add(pl);
      lanterns.push(pl);
    }
    l.position.set(x, DECK_Y + 0.08, z);
    l.userData.pick = 'lanternas';
    lanternGroup.add(l);
  });
  scene.add(lanternGroup);
  const bulbCount = 36;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), bulbMat, bulbCount);
  const stringA = new THREE.Vector3(-3.55, DECK_Y + 1.12, 5.4);
  const stringB = new THREE.Vector3(3.55, DECK_Y + 1.12, 5.4);
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const p = stringA.clone().lerp(stringB, t);
    p.y -= Math.sin(t * Math.PI * 3) ** 2 * 0.25;
    bulbs.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
  }
  bulbs.userData.noAO = true;
  scene.add(bulbs);

  // corujinha sentinela num galho
  const owl = buildOwl();
  owl.position.set(-2.6, 7.35, 1.9);
  owl.rotation.y = 0.6;
  owl.userData.pick = 'coruja';
  const owlHead = owl.getObjectByName('head')!;
  scene.add(owl);
  scene.add(cylinderBetween(new THREE.Vector3(-0.6, 6.9, 0.4), new THREE.Vector3(-3.6, 7.3, 2.6), 0.12, bark, 10));

  /* --------------------------------- efeitos --------------------------------- */
  await step(0.74, 'Soltando vaga-lumes, chuva e folhas ao vento');
  const rain = createRain({ count: lo ? 2500 : hi ? 9000 : 5000, center: new THREE.Vector3(0, 0, 3), radius: 18, top: 16, bottom: -0.5 });
  scene.add(rain.object);
  const fireflies = createFireflies({ count: lo ? 60 : 140, center: new THREE.Vector3(0, 0, 2), radius: 12, height: [0.4, 6], size: 46 });
  scene.add(fireflies.object);
  const petalTex = leafTexture({ palette: ['#c96a2b'], single: true, size: 128, aspect: 0.5 });
  const falling = createFallingLeaves({ count: lo ? 60 : 160, center: new THREE.Vector3(0, 0, 1), radius: 9, top: 11, texture: petalTex, colors: ['#d98b3a', '#c45a2a', '#e0b04a', '#9a6a2a', '#7aa645'] });
  scene.add(falling.object);
  const pollen = createDust({ count: lo ? 300 : 900, min: new THREE.Vector3(-12, 0.3, -10), max: new THREE.Vector3(12, 9, 14), size: 26, color: '#fff2c8', base: 0.5 });
  scene.add(pollen.object);

  /* ---------------------------------- luzes ---------------------------------- */
  const hemi = new THREE.HemisphereLight('#cfe2ff', '#5d6b3a', 0.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d4', 4);
  engine.configureShadow(sun, 4096, 2.5);
  const sc = sun.shadow.camera;
  sc.left = -13;
  sc.right = 13;
  sc.top = 13;
  sc.bottom = -13;
  sc.near = 5;
  sc.far = 90;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.target.position.set(0, 3, 1);
  scene.add(sun, sun.target);

  // ambiente de reflexos a partir do próprio céu
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(sky.object.geometry, sky.material);
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(300, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3d4a2a' }));
  envGround.position.y = -1;
  envScene.add(envSky, envGround);
  const rebuildEnv = () => {
    const old = scene.environment;
    scene.environment = engine.envFrom(envScene, 0.05);
    old?.dispose();
  };

  /* ----------------------------- estado e animação ---------------------------- */
  const flags = host.getState().flags;
  let current = ORDER[Math.round(flags.clima ?? 0)] ?? 'Alegria';
  let lampsOn = (flags.lanternas ?? 1) > 0.5;
  let from = CLIMATES[current];
  let to = from;
  let blend = 1;
  const skyNow = cloneSky(from.sky);
  let windNow = to.wind;
  let rainNow = to.rain;
  let leavesNow = to.leaves;
  let fliesNow = to.fireflies;
  let pollenNow = to.pollen;
  let lampNow = lampsOn ? to.lamps : 0;
  let wetNow = to.wet;
  let swingT = -100;
  const baseGroundColor = groundMat.color.clone();

  const apply = (k: number) => {
    const L = (a: number, b: number) => a + (b - a) * k;
    lerpSky(from.sky, to.sky, k, skyNow);
    sky.set(skyNow);
    sun.position.copy(from.sunPos).lerp(to.sunPos, k);
    sun.color.copy(from.sunColor).lerp(to.sunColor, k);
    sun.intensity = L(from.sunI, to.sunI);
    hemi.color.copy(from.hemiSky).lerp(to.hemiSky, k);
    hemi.groundColor.copy(from.hemiGround).lerp(to.hemiGround, k);
    hemi.intensity = L(from.hemiI, to.hemiI);
    scene.environmentIntensity = L(from.env, to.env);
    const fog = scene.fog as THREE.FogExp2;
    fog.color.copy(from.fog).lerp(to.fog, k);
    fog.density = L(from.fogDensity, to.fogDensity);
    engine.renderer.toneMappingExposure = L(from.exposure, to.exposure);
    engine.grade.uniforms.uLift.value.copy(from.lift).lerp(to.lift, k);
    engine.grade.uniforms.uGain.value.copy(from.gain).lerp(to.gain, k);
  };
  apply(1);
  rebuildEnv();

  const applyAudio = () => {
    const a = CLIMATES[current].audio;
    audio.layer('birds', a.birds);
    audio.layer('wind', a.wind);
    audio.layer('rain', a.rain);
    audio.layer('crickets', a.crickets);
  };
  applyAudio();

  const persist = () =>
    host.setState((s) => ({ ...s, flags: { ...s.flags, clima: ORDER.indexOf(current), lanternas: lampsOn ? 1 : 0 } }));

  engine.onUpdate((dt, t) => {
    if (blend < 1) {
      blend = Math.min(1, blend + dt / 3.5);
      apply(blend * blend * (3 - 2 * blend));
      engine.refreshShadows();
      if (blend >= 1) rebuildEnv();
    }
    const ease = Math.min(1, dt * 0.8);
    windNow += (to.wind - windNow) * ease;
    rainNow += (to.rain - rainNow) * ease;
    leavesNow += (to.leaves - leavesNow) * ease;
    fliesNow += (to.fireflies - fliesNow) * ease;
    pollenNow += (to.pollen - pollenNow) * ease;
    wetNow += (to.wet - wetNow) * ease;
    lampNow += ((lampsOn ? to.lamps : 0) - lampNow) * Math.min(1, dt * 2);
    windStrength.value = windNow * (0.85 + Math.sin(t * 0.7) * 0.15 + (windNow > 1.5 ? Math.sin(t * 2.3) * 0.25 : 0));
    windTime.value = t;
    rain.material.uniforms.uAmount.value = rainNow;
    rain.material.uniforms.uWind.value = 0.1 + windNow * 0.12;
    rain.object.visible = rainNow > 0.01;
    rain.update(t);
    fireflies.material.uniforms.uOn.value = fliesNow;
    fireflies.material.uniforms.uColor.value.set(to.petals ? '#ff9ad8' : '#d8ff6a');
    fireflies.object.visible = fliesNow > 0.01;
    fireflies.update(t);
    falling.setAmount(leavesNow);
    falling.setWind(0.2 + windNow * 1.4);
    falling.update(t, dt);
    pollen.material.uniforms.uOpacity.value = pollenNow * 0.6;
    pollen.object.visible = pollenNow > 0.01;
    pollen.update(t);
    sky.update(t);
    // solo molhado: mais escuro e brilhante
    groundMat.color.copy(baseGroundColor).multiplyScalar(1 - wetNow * 0.35);
    groundMat.roughness = 1 - wetNow * 0.45;
    shingles.roughness = 1 - wetNow * 0.5;
    deck.roughness = 1 - wetNow * 0.4;
    // luzes acolhedoras
    windowGlow.emissiveIntensity = 0.6 + lampNow * 1.6;
    lampGlass.emissiveIntensity = 0.3 + lampNow * 3.2;
    interior.intensity = 1 + lampNow * 3;
    lanterns.forEach((l, i) => (l.intensity = lampNow * (1.3 + Math.sin(t * 7 + i) * 0.06)));
    bulbMat.color.set('#ffcf8a').multiplyScalar(0.4 + lampNow * 3);
    bulbs.visible = lampNow > 0.05;
    // balanço e coruja
    const st = t - swingT;
    swing.rotation.x = st < 12 ? Math.sin(st * 1.3) * 0.35 * Math.exp(-st * 0.25) : Math.sin(t * 0.6) * 0.02 * windNow;
    owlHead.rotation.y = Math.sin(t * 0.4) * 0.5 + (Math.sin(t * 0.13) > 0.92 ? 0.9 : 0);
    // a câmera não atravessa o chão
    const cp = engine.camera.position;
    cp.y = Math.max(cp.y, heightAt(cp.x, cp.z) + 0.4);
  });

  engine.controls.minDistance = 2;
  engine.controls.maxDistance = 38;
  engine.controls.maxPolarAngle = Math.PI * 0.49;
  const views: View[] = [
    { label: 'Clareira', position: [11.5, 5.2, 15.5], target: [0, 4.6, 0.8] },
    { label: 'Casa na árvore', position: [3.2, 6.6, 10.2], target: [0, 5.9, 2.8] },
    { label: 'Raízes', position: [4.2, 0.9, 5.4], target: [0, 1.2, 0] },
    { label: 'Balanço', position: [9.8, 2.2, -5.2], target: [4.6, 1.6, -2.4] },
    { label: 'Olhar a copa', position: [1.5, 6.1, 4.6], target: [-0.6, 9.4, 0.4] },
  ];
  engine.setView(views[0], false);

  const pickables = [swing, owl, lanternGroup];
  const pickName = (e: PointerEvent): string | null => {
    const hit = engine.pick(e.clientX, e.clientY, pickables)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.pick) o = o.parent;
    return o?.userData.pick ?? null;
  };

  const setClimate = (name: string) => {
    if (!CLIMATES[name]) return;
    from = CLIMATES[current];
    current = name;
    to = CLIMATES[name];
    blend = 0;
    applyAudio();
    persist();
  };

  const doAction = (name: string): string | void => {
    if (CLIMATES[name]) {
      setClimate(name);
      return CLIMATES[name].message;
    }
    if (name === 'Lanternas' || name === 'lanternas') {
      lampsOn = !lampsOn;
      persist();
      return lampsOn ? 'As lanternas e as luzes do varal se acendem.' : 'As lanternas se apagam devagar.';
    }
    if (name === 'balanco') {
      swingT = windTime.value;
      return 'O balanço vai e volta. Como está o seu ritmo agora?';
    }
    if (name === 'coruja') return 'A corujinha observa a clareira com calma. O que ela veria de lá de cima?';
  };

  host.setLoading(1, 'Pronto');
  return {
    views,
    action: doAction,
    click(e) {
      const n = pickName(e);
      if (n) host.message(doAction(n) || '');
    },
    hover(e) {
      return !!pickName(e);
    },
  };
};

function rotateSet(set: TexSet) {
  for (const t of [set.map, set.normalMap, set.roughnessMap]) {
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
  }
}

function buildOwl() {
  const g = new THREE.Group();
  const feather = new THREE.MeshStandardMaterial({ color: '#7a5a3e', roughness: 0.95 });
  const belly = new THREE.MeshStandardMaterial({ color: '#c9ad86', roughness: 0.95 });
  const eye = new THREE.MeshStandardMaterial({ color: '#f2b632', emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.6, roughness: 0.2 });
  const pupil = new THREE.MeshStandardMaterial({ color: '#0d0b08', roughness: 0.1 });
  const head = new THREE.Group();
  const body = ellipsoid(0.2, 0.27, 0.18, feather);
  body.position.y = 0.27;
  g.add(body);
  const b = ellipsoid(0.13, 0.19, 0.06, belly);
  b.position.set(0, 0.24, 0.13);
  g.add(b);
  head.add(ellipsoid(0.17, 0.15, 0.15, feather));
  for (const s of [-1, 1]) {
    const disc = ellipsoid(0.07, 0.07, 0.03, belly);
    disc.position.set(s * 0.065, 0.0, 0.12);
    head.add(disc);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.033, 16, 12), eye);
    e.position.set(s * 0.065, 0.005, 0.145);
    head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), pupil);
    p.position.set(s * 0.065, 0.005, 0.172);
    head.add(p);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 6), feather);
    tuft.position.set(s * 0.1, 0.13, 0.0);
    tuft.rotation.z = -s * 0.4;
    head.add(tuft);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), new THREE.MeshStandardMaterial({ color: '#4a3a2a' }));
  beak.position.set(0, -0.04, 0.16);
  beak.rotation.x = Math.PI;
  head.add(beak);
  head.position.y = 0.6;
  head.name = 'head';
  g.add(head);
  for (const s of [-1, 1]) {
    const wing = ellipsoid(0.06, 0.2, 0.14, feather);
    wing.position.set(s * 0.17, 0.27, -0.02);
    wing.rotation.z = s * 0.15;
    g.add(wing);
  }
  g.traverse((o) => {
    o.castShadow = true;
  });
  return g;
}
