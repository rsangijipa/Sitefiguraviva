import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { nextFrame, shadows, type View } from '../core/engine';
import {
  bronzeSampler,
  fabricSampler,
  hammeredSampler,
  makeTexSet,
  paperSampler,
  pbrMaterial,
  physicalMaterial,
  plasterSampler,
  stoneSampler,
  tatamiSampler,
  woodSampler,
  type TexSample,
} from '../core/pbr';
import {
  addWind,
  cloneSky,
  createDust,
  createFlame,
  createLightShaft,
  createSky,
  createSmoke,
  leafTexture,
  lerpSky,
  skyParams,
  type Beam,
  type SkyParams,
} from '../core/effects';
import {
  boxUV,
  canvasTexture,
  capsuleBetween,
  cylinderBetween,
  displaceRadial,
  ellipsoid,
  featherTexture,
  fibonacciSphere,
  lathe,
  mergeStatic,
  mesh,
  planeUV,
  rbox,
  rockGeometry,
  taperedTube,
  verticalGradient,
} from '../core/model';
import { fbmT, rng, valueT } from '../core/noise';
import type { SceneBuilder } from '../types';
import { buildHangingPlant, buildMaple, buildSaltLamp, buildTapestry, buildToro, contactShadow } from './santuarioDecor';

/**
 * SANTUÁRIO ZEN — sala de meditação em madeira, tatame e papel de arroz.
 * Luz rasante entra pelas janelas shoji e desenha a treliça no chão; poeira dança nos fachos;
 * velas, incenso e uma tigela tibetana com água que vibra quando tocada.
 */

const W = 8;
const D = 7;
const H = 3.2;
const OPENINGS = [-2.0, 0, 2.0];
const OPEN_W = 1.4;
const OPEN_Y0 = 0.45;
const OPEN_Y1 = 2.45;

interface LightPreset {
  name: string;
  sunPos: THREE.Vector3;
  sunColor: THREE.Color;
  sunI: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
  env: number;
  rectColor: THREE.Color;
  rectI: number;
  exposure: number;
  shaft: THREE.Color;
  shaftI: number;
  sky: SkyParams;
  mountain: [THREE.Color, THREE.Color];
  fog: THREE.Color;
  lift: THREE.Vector3;
  gain: THREE.Vector3;
  lampBoost: number;
}

const preset = (p: {
  name: string;
  sunPos: [number, number, number];
  sunColor: string;
  sunI: number;
  hemi: [string, string, number];
  env: number;
  rect: [string, number];
  exposure: number;
  shaft: [string, number];
  sky: SkyParams;
  mountain: [string, string];
  fog: string;
  lift: [number, number, number];
  gain: [number, number, number];
  lampBoost: number;
}): LightPreset => ({
  name: p.name,
  sunPos: new THREE.Vector3(...p.sunPos),
  sunColor: new THREE.Color(p.sunColor),
  sunI: p.sunI,
  hemiSky: new THREE.Color(p.hemi[0]),
  hemiGround: new THREE.Color(p.hemi[1]),
  hemiI: p.hemi[2],
  env: p.env,
  rectColor: new THREE.Color(p.rect[0]),
  rectI: p.rect[1],
  exposure: p.exposure,
  shaft: new THREE.Color(p.shaft[0]),
  shaftI: p.shaft[1],
  sky: p.sky,
  mountain: [new THREE.Color(p.mountain[0]), new THREE.Color(p.mountain[1])],
  fog: new THREE.Color(p.fog),
  lift: new THREE.Vector3(...p.lift),
  gain: new THREE.Vector3(...p.gain),
  lampBoost: p.lampBoost,
});

const PRESETS: LightPreset[] = [
  preset({
    name: 'pôr do sol',
    sunPos: [-12, 4.3, 2.2],
    sunColor: '#ffad66',
    sunI: 15,
    hemi: ['#ffd2a6', '#4a3020', 0.16],
    env: 0.32,
    rect: ['#ffb57a', 3.2],
    exposure: 1.02,
    shaft: ['#ffc58a', 0.55],
    sky: skyParams({ top: '#36548a', horizon: '#ffb068', bottom: '#3b2a22', sun: '#ffb26a', sunDir: [-12, 4.3, 2.2], sunSize: 0.035, clouds: 0.42, cloudColor: '#ffb48c' }),
    mountain: ['#5e5470', '#9a7f86'],
    fog: '#c98a62',
    lift: [0.025, 0.012, 0.0],
    gain: [1.04, 1.0, 0.94],
    lampBoost: 1,
  }),
  preset({
    name: 'noite',
    sunPos: [-10, 8, 3.5],
    sunColor: '#8fa8ff',
    sunI: 1.6,
    hemi: ['#3b4a70', '#120e0c', 0.05],
    env: 0.1,
    rect: ['#6d84c7', 0.55],
    exposure: 1.45,
    shaft: ['#9fb4ff', 0.14],
    sky: skyParams({ top: '#03060f', horizon: '#18223d', bottom: '#07080c', sun: '#b9c8ff', sunDir: [-10, 8, 3.5], sunSize: 0.022, clouds: 0.22, cloudColor: '#26304a', stars: 1 }),
    mountain: ['#0b0f1c', '#151d33'],
    fog: '#121a2c',
    lift: [0.0, 0.006, 0.022],
    gain: [0.98, 0.98, 1.04],
    lampBoost: 2.2,
  }),
  preset({
    name: 'manhã',
    sunPos: [-10, 6.2, -4.5],
    sunColor: '#fff0d6',
    sunI: 6.2,
    hemi: ['#d7e6ff', '#6b5440', 0.3],
    env: 0.45,
    rect: ['#e9f0ff', 2.6],
    exposure: 0.98,
    shaft: ['#fff6e4', 0.18],
    sky: skyParams({ top: '#4f86d1', horizon: '#f1e2cc', bottom: '#5b5044', sun: '#fff1d8', sunDir: [-10, 6.2, -4.5], sunSize: 0.03, clouds: 0.36, cloudColor: '#fff8ef' }),
    mountain: ['#6f86a3', '#a9b9cc'],
    fog: '#c9d3df',
    lift: [0.0, 0.005, 0.012],
    gain: [1.0, 1.0, 1.0],
    lampBoost: 0.4,
  }),
];

export const buildSantuario: SceneBuilder = async (host) => {
  const { engine, audio } = host;
  const { scene } = engine;
  const q = engine.quality;
  const hi = q === 'alta';
  const lo = q === 'baixa';
  const S = engine.texSize;
  const s2 = Math.min(512, S);
  const aniso = engine.aniso;
  RectAreaLightUniformsLib.init();

  const step = async (p: number, label: string) => {
    host.setLoading(p, label);
    await nextFrame();
  };

  /* -------------------------------- texturas -------------------------------- */
  await step(0.04, 'Aplainando o assoalho de madeira');
  const floorSet = makeTexSet({ size: S, aniso, normalStrength: 2.4, sample: woodSampler({ light: '#a97f5c', dark: '#563826', planks: 8, gloss: 0.55, seed: 4 }) });
  floorSet.map.repeat.set(1 / 2.6, 1 / 1.3);
  floorSet.normalMap.repeat.copy(floorSet.map.repeat);
  floorSet.roughnessMap.repeat.copy(floorSet.map.repeat);
  await step(0.12, 'Entalhando vigas e pilares');
  const darkWoodSet = makeTexSet({ size: s2, aniso, normalStrength: 1.6, sample: woodSampler({ light: '#6e4a2c', dark: '#2a1a0f', gloss: 0.4, seed: 8 }) });
  const lacquerSet = makeTexSet({ size: s2, aniso, normalStrength: 1.0, sample: woodSampler({ light: '#4a2c1a', dark: '#1c0f08', gloss: 0.9, seed: 12 }) });
  await step(0.2, 'Rebocando as paredes de argila');
  const plasterSet = makeTexSet({ size: s2, aniso, normalStrength: 1.4, sample: plasterSampler('#d8c3a2', 11, 1) });
  await step(0.28, 'Tecendo o tatame e os tecidos');
  const tatamiSet = makeTexSet({ size: s2, aniso, normalStrength: 2.2, sample: tatamiSampler(4) });
  const indigoSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 1.5, sample: fabricSampler('#2c3550', 3, 96) });
  const burgundySet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 1.5, sample: fabricSampler('#5d1f22', 5, 96) });
  const brocadeSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 1.2, sample: fabricSampler('#8a2a1e', 6, 64) });
  await step(0.36, 'Fundindo o bronze e a tigela tibetana');
  const bronzeSet = makeTexSet({ size: s2, aniso, normalStrength: 0.8, sample: bronzeSampler(21) });
  const hammerSet = makeTexSet({ size: s2, aniso, normalStrength: 2.5, sample: hammeredSampler('#b58a4a', 14) });
  const ironSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 3, sample: hammeredSampler('#2a2522', 19) });
  await step(0.44, 'Preparando papel de arroz e jardim de pedras');
  const paperSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 0.8, sample: paperSampler('#f1e6d2', 33) });
  const gravelSet = makeTexSet({
    size: s2,
    aniso,
    normalStrength: 3,
    sample: (u: number, v: number, s: TexSample) => {
      const ripple = Math.sin(v * Math.PI * 2 * 14 + fbmT(u * 2, v * 2, 2, 3, 7) * 2.2) * 0.5 + 0.5;
      const grain = valueT(u * 260, v * 260, 260, 3);
      const t = 0.82 + grain * 0.2 - (1 - ripple) * 0.12;
      s.r = 0.6 * t;
      s.g = 0.59 * t;
      s.b = 0.56 * t;
      s.h = ripple * 0.7 + grain * 0.3;
      s.rough = 0.95;
    },
  });
  const stoneSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 2, sample: stoneSampler('#8b877d', '#4a4740', 12, 0.8) });
  const waterNormal = makeTexSet({
    size: 256,
    aniso,
    normalStrength: 1.2,
    sample: (u: number, v: number, s: TexSample) => {
      s.h = fbmT(u * 4, v * 4, 4, 4, 2);
      s.r = s.g = s.b = 0.5;
      s.rough = 0.05;
    },
  });

  /* ------------------------------- materiais -------------------------------- */
  const floorMat = hi
    ? physicalMaterial(floorSet, { clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 1 }, 0.9)
    : pbrMaterial(floorSet, { envMapIntensity: 1.1 }, 0.9);
  const darkWood = pbrMaterial(darkWoodSet, {}, 1);
  const lacquer = physicalMaterial(lacquerSet, { clearcoat: 1, clearcoatRoughness: 0.08 }, 0.4);
  const plaster = pbrMaterial(plasterSet, {}, 1);
  plasterSet.map.repeat.set(0.7, 0.7);
  plasterSet.normalMap.repeat.set(0.7, 0.7);
  plasterSet.roughnessMap.repeat.set(0.7, 0.7);
  const tatamiMat = pbrMaterial(tatamiSet, {}, 0.8);
  const indigo = physicalMaterial(indigoSet, { sheen: 1, sheenColor: new THREE.Color('#4a5a88'), sheenRoughness: 0.6 }, 1);
  const burgundy = physicalMaterial(burgundySet, { sheen: 1, sheenColor: new THREE.Color('#a0453c'), sheenRoughness: 0.5 }, 1);
  const brocade = physicalMaterial(brocadeSet, { sheen: 1, sheenColor: new THREE.Color('#e0a060'), sheenRoughness: 0.35 }, 1);
  const bronze = physicalMaterial(bronzeSet, { metalness: 1, clearcoat: 0.2, clearcoatRoughness: 0.35 }, 0.6);
  const brass = physicalMaterial(hammerSet, { metalness: 1, envMapIntensity: 1.2 }, 0.8);
  const iron = pbrMaterial(ironSet, { metalness: 0.65 }, 1.2);
  ironSet.roughnessMap.dispose();
  iron.roughnessMap = null;
  iron.roughness = 0.55;
  const paper = (glow: number) =>
    new THREE.MeshStandardMaterial({
      map: paperSet.map,
      normalMap: paperSet.normalMap,
      roughness: 0.95,
      emissive: new THREE.Color('#ffb46a'),
      emissiveMap: paperSet.map,
      emissiveIntensity: glow,
      side: THREE.DoubleSide,
    });
  const shojiPaper = new THREE.MeshStandardMaterial({
    map: paperSet.map,
    normalMap: paperSet.normalMap,
    roughness: 0.95,
    emissive: new THREE.Color('#ffd1a0'),
    emissiveMap: paperSet.map,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const gravel = pbrMaterial(gravelSet, {}, 1);
  gravelSet.map.repeat.set(0.4, 0.4);
  gravelSet.normalMap.repeat.set(0.4, 0.4);
  gravelSet.roughnessMap.repeat.set(0.4, 0.4);
  const stone = pbrMaterial(stoneSet, {}, 1.2);
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#3f5a5c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  const celadon = new THREE.MeshPhysicalMaterial({ color: '#8fa89a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cream = new THREE.MeshPhysicalMaterial({ color: '#e7dcc6', roughness: 0.3, clearcoat: 0.8 });
  const ash = new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 1 });
  const wax = new THREE.MeshPhysicalMaterial({
    color: '#f1e6d0',
    roughness: 0.42,
    sheen: 0.4,
    sheenColor: new THREE.Color('#fff2d8'),
    emissive: new THREE.Color('#ff9a4a'),
    emissiveMap: verticalGradient([
      [0, '#000000'],
      [0.6, '#120600'],
      [0.85, '#7a3810'],
      [1, '#ffb070'],
    ]),
    emissiveIntensity: 1,
  });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.6 });
  const amethyst = new THREE.MeshPhysicalMaterial({
    color: '#8a4fc4',
    roughness: 0.06,
    metalness: 0,
    thickness: 0.04,
    ior: 1.54,
    attenuationColor: new THREE.Color('#5a1c8f'),
    attenuationDistance: 0.06,
    clearcoat: 1,
    specularIntensity: 1,
    iridescence: 0.25,
    emissive: new THREE.Color('#2b0a45'),
    emissiveIntensity: 0.4,
    flatShading: true,
  });
  const leafGreen = (palette: string[], aspect: number, seed: number) =>
    new THREE.MeshStandardMaterial({
      map: leafTexture({ palette, aspect, seed, size: hi ? 512 : 256, leaves: 22 }),
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.65,
    });

  /* --------------------------------- sala ----------------------------------- */
  await step(0.52, 'Erguendo a sala de meditação');
  const room = new THREE.Group();
  const floor = new THREE.Mesh(planeUV(W, D, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const wallT = 0.16;
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => room.add(mesh(boxUV(w, h, d, 1), plaster, x, y, z));
  wall(W + wallT * 2, H, wallT, 0, H / 2, -D / 2 - wallT / 2);
  wall(W + wallT * 2, H, wallT, 0, H / 2, D / 2 + wallT / 2);
  wall(wallT, H, D, W / 2 + wallT / 2, H / 2, 0);
  // parede das janelas (com aberturas)
  const lx = -W / 2 - wallT / 2;
  wall(wallT, OPEN_Y0, D, lx, OPEN_Y0 / 2, 0);
  wall(wallT, H - OPEN_Y1, D, lx, (H + OPEN_Y1) / 2, 0);
  const piers: [number, number][] = [];
  let zCursor = -D / 2;
  for (const c of OPENINGS) {
    piers.push([zCursor, c - OPEN_W / 2]);
    zCursor = c + OPEN_W / 2;
  }
  piers.push([zCursor, D / 2]);
  for (const [z0, z1] of piers) wall(wallT, OPEN_Y1 - OPEN_Y0, z1 - z0, lx, (OPEN_Y0 + OPEN_Y1) / 2, (z0 + z1) / 2);

  // teto de ripas
  const ceilSet = makeTexSet({ size: s2, aniso, normalStrength: 2.2, sample: woodSampler({ light: '#7a5434', dark: '#3a2414', planks: 12, gloss: 0.2, seed: 15 }) });
  ceilSet.map.repeat.set(0.5, 0.8);
  ceilSet.normalMap.repeat.copy(ceilSet.map.repeat);
  ceilSet.roughnessMap.repeat.copy(ceilSet.map.repeat);
  const ceiling = new THREE.Mesh(planeUV(W, D, 1), pbrMaterial(ceilSet, {}, 1));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  ceiling.receiveShadow = true;
  room.add(ceiling);

  // estrutura de madeira: pilares, vigas, rodapés e nageshi
  const post = (x: number, z: number) => room.add(mesh(boxUV(0.15, H, 0.15, 0.6), darkWood, x, H / 2, z));
  for (const x of [-W / 2 + 0.07, W / 2 - 0.07]) for (const z of [-D / 2 + 0.07, D / 2 - 0.07]) post(x, z);
  for (const [z0, z1] of piers.slice(1, -1)) post(-W / 2 + 0.07, (z0 + z1) / 2);
  post(-1.5, -D / 2 + 0.07);
  post(1.5, -D / 2 + 0.07);
  post(W / 2 - 0.07, 0);
  for (const z of [-2.2, 0, 2.2]) room.add(mesh(boxUV(W, 0.2, 0.16, 0.6), darkWood, 0, H - 0.1, z));
  const beamY = 2.15;
  room.add(mesh(boxUV(W, 0.1, 0.06, 0.6), darkWood, 0, beamY, -D / 2 + 0.03));
  room.add(mesh(boxUV(W, 0.1, 0.06, 0.6), darkWood, 0, beamY, D / 2 - 0.03));
  room.add(mesh(boxUV(0.06, 0.1, D, 0.6), darkWood, W / 2 - 0.03, beamY, 0));
  room.add(mesh(boxUV(W, 0.08, 0.025, 0.6), darkWood, 0, 0.04, -D / 2 + 0.012));
  room.add(mesh(boxUV(W, 0.08, 0.025, 0.6), darkWood, 0, 0.04, D / 2 - 0.012));
  room.add(mesh(boxUV(0.025, 0.08, D, 0.6), darkWood, W / 2 - 0.012, 0.04, 0));

  // janelas shoji: moldura, treliça e papel (metade aberta para o jardim)
  const shoji = new THREE.Group();
  for (const c of OPENINGS) {
    const fx = -W / 2 + 0.02;
    const frame = (w: number, h: number, d: number, x: number, y: number, z: number) => shoji.add(mesh(boxUV(w, h, d, 0.5), darkWood, x, y, z));
    frame(0.14, 0.06, OPEN_W + 0.06, fx, OPEN_Y0 + 0.03, c);
    frame(0.14, 0.07, OPEN_W + 0.06, fx, OPEN_Y1 - 0.035, c);
    frame(0.14, OPEN_Y1 - OPEN_Y0, 0.05, fx, (OPEN_Y0 + OPEN_Y1) / 2, c - OPEN_W / 2);
    frame(0.14, OPEN_Y1 - OPEN_Y0, 0.05, fx, (OPEN_Y0 + OPEN_Y1) / 2, c + OPEN_W / 2);
    // painel deslizante (metade da abertura)
    const pz0 = c;
    const pz1 = c + OPEN_W / 2 - 0.02;
    const px = fx + 0.03;
    const ph = OPEN_Y1 - OPEN_Y0 - 0.12;
    const py = (OPEN_Y0 + OPEN_Y1) / 2;
    const bar = 0.022;
    frame(0.04, ph, 0.04, px, py, pz0);
    frame(0.04, ph, 0.04, px, py, pz1);
    for (let i = 1; i < 4; i++) frame(0.025, ph, bar, px, py, pz0 + ((pz1 - pz0) * i) / 4);
    for (let j = 0; j <= 6; j++) frame(0.025, bar, pz1 - pz0, px, OPEN_Y0 + 0.06 + (ph * j) / 6, (pz0 + pz1) / 2);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(pz1 - pz0, ph), shojiPaper);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(px - 0.012, py, (pz0 + pz1) / 2);
    pane.userData.keep = true;
    shoji.add(pane);
  }
  room.add(mergeStatic(shoji));
  scene.add(mergeStatic(room));
  scene.traverse((o) => {
    if ((o as THREE.Mesh).material === shojiPaper) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });

  /* ------------------------------- exterior --------------------------------- */
  await step(0.58, 'Rastelando o jardim de pedras');
  const outside = new THREE.Group();
  const deckSet = makeTexSet({ size: s2, aniso, normalStrength: 2.5, sample: woodSampler({ light: '#8a6a4c', dark: '#3e2c1e', planks: 6, gloss: 0.1, weathered: 0.7, seed: 21 }) });
  deckSet.map.repeat.set(0.5, 1.2);
  deckSet.normalMap.repeat.copy(deckSet.map.repeat);
  deckSet.roughnessMap.repeat.copy(deckSet.map.repeat);
  const deck = new THREE.Mesh(boxUV(1.9, 0.12, 10, 1), pbrMaterial(deckSet, {}, 1));
  deck.position.set(-W / 2 - 1.1, -0.07, 0);
  deck.receiveShadow = deck.castShadow = true;
  outside.add(deck);
  const garden = new THREE.Mesh(planeUV(120, 120, 1), gravel);
  garden.rotation.x = -Math.PI / 2;
  garden.position.set(-62, -0.16, 0);
  garden.receiveShadow = true;
  outside.add(garden);
  const rockSpots: [number, number, number, number][] = [
    [-8.5, -2.2, 0.9, 3],
    [-9.4, -1.5, 0.45, 5],
    [-11.5, 2.4, 1.2, 9],
    [-7.6, 3.1, 0.5, 13],
  ];
  for (const [x, z, s, seed] of rockSpots) {
    const r = mesh(rockGeometry(s, seed, hi ? 5 : 3, 0.62), stone, x, -0.16 + s * 0.15, z);
    r.rotation.y = seed;
    outside.add(r);
  }
  // bambuzal emoldurando a vista
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#7f8f3e', roughness: 0.45 });
  const bambooNode = new THREE.MeshStandardMaterial({ color: '#5e6a2b', roughness: 0.5 });
  const bambooLeaf = leafGreen(['#5f7d2c', '#6f8f35', '#4e6a24', '#88a447'], 0.16, 31);
  const windStrength = { value: 0.6 };
  const windTime = { value: 0 };
  addWind(bambooLeaf, { strength: windStrength, time: windTime, mode: 'leaves' });
  const bambooGroup = new THREE.Group();
  const leafCards: THREE.Matrix4[] = [];
  const br = rng(41);
  const stalk = (x: number, z: number, h: number, r: number, into: THREE.Group, leaves: number) => {
    const lean = new THREE.Vector3((br() - 0.5) * 0.25, 1, (br() - 0.5) * 0.25).normalize();
    const top = new THREE.Vector3(x, 0, z).addScaledVector(lean, h);
    into.add(cylinderBetween(new THREE.Vector3(x, -0.16, z), top, r, bambooMat, 10));
    const nodes = Math.floor(h / 0.38);
    for (let i = 1; i < nodes; i++) {
      const p = new THREE.Vector3(x, 0, z).addScaledVector(lean, (h * i) / nodes);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.18, 6, 12), bambooNode);
      ring.position.copy(p);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), lean);
      into.add(ring);
    }
    for (let i = 0; i < leaves; i++) {
      const t = 0.45 + br() * 0.55;
      const p = new THREE.Vector3(x, 0, z).addScaledVector(lean, h * t);
      p.x += (br() - 0.5) * 0.7;
      p.z += (br() - 0.5) * 0.7;
      p.y += (br() - 0.5) * 0.3;
      const m = new THREE.Matrix4().compose(
        p,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(br() * 6, br() * 6, br() * 6)),
        new THREE.Vector3().setScalar(0.55 + br() * 0.5),
      );
      leafCards.push(m);
    }
  };
  for (let i = 0; i < (lo ? 18 : 40); i++) {
    const side = i % 2 ? 1 : -1;
    const z = side * (4.6 + br() * 5);
    const x = -6.8 - br() * 5;
    stalk(x, z, 5 + br() * 2.5, 0.03 + br() * 0.02, bambooGroup, lo ? 6 : 12);
  }
  for (let i = 0; i < 4; i++) stalk(-10.5 - br() * 1.5, -0.6 + br() * 2.2, 6.5 + br() * 1.5, 0.035, bambooGroup, lo ? 6 : 14);
  outside.add(mergeStatic(bambooGroup));
  const leafGeo = new THREE.PlaneGeometry(0.7, 0.7);
  const leaves = new THREE.InstancedMesh(leafGeo, bambooLeaf, leafCards.length);
  leafCards.forEach((m, i) => leaves.setMatrixAt(i, m));
  leaves.castShadow = true;
  leaves.customDepthMaterial = addWind(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bambooLeaf.map, alphaTest: 0.45 }),
    { strength: windStrength, time: windTime, mode: 'leaves' },
  );
  outside.add(leaves);
  scene.add(outside);
  // bordos japoneses avermelhados e lanterna de pedra no jardim
  const mapleBark = new THREE.MeshStandardMaterial({ color: '#4a3528', roughness: 0.9 });
  const maple = buildMaple(5, mapleBark, { strength: windStrength, time: windTime }, lo ? 400 : 900);
  maple.position.set(-6.7, -0.16, -4.4);
  scene.add(maple);
  const maple2 = buildMaple(11, mapleBark, { strength: windStrength, time: windTime }, lo ? 300 : 700);
  maple2.position.set(-10.5, -0.16, 5.2);
  maple2.scale.setScalar(1.25);
  scene.add(maple2);
  const toro = buildToro(stone);
  toro.group.position.set(-6.4, -0.16, 2.3);
  scene.add(toro.group);

  // montanhas distantes (perspectiva atmosférica em duas camadas)
  const mountainMats: THREE.MeshBasicMaterial[] = [];
  const ridge = (radius: number, height: number, seed: number) => {
    const g = new THREE.CylinderGeometry(radius, radius, 1, 256, 1, true);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2) + 0.5;
      if (p.getY(i) > 0) p.setY(i, height * (0.25 + fbmT(a * 12, seed, 12, 5, seed) * 1.1));
      else p.setY(i, -10);
    }
    const m = new THREE.MeshBasicMaterial({ color: '#555', fog: false, side: THREE.BackSide });
    mountainMats.push(m);
    const ms = new THREE.Mesh(g, m);
    ms.userData.noAO = true;
    return ms;
  };
  scene.add(ridge(140, 26, 3), ridge(230, 48, 9));
  const sky = createSky(320);
  scene.add(sky.object);

  /* ------------------------------ tokonoma / altar --------------------------- */
  await step(0.64, 'Esculpindo o Buda em bronze');
  const altarZ = -D / 2 + 0.43;
  const platform = mesh(rbox(2.8, 0.18, 0.86, 0.015), lacquer, 0, 0.09, altarZ);
  scene.add(platform);
  const pY = 0.18;
  const buddha = buildBuddha(bronze, hi);
  buddha.position.set(0, pY, altarZ - 0.06);
  scene.add(buddha);

  // ametista
  const geode = buildAmethyst(amethyst, stone, lo ? 14 : 26);
  geode.position.set(0.78, pY, altarZ - 0.05);
  scene.add(geode);

  // velas
  const flames: ReturnType<typeof createFlame>[] = [];
  const candleCluster = (x: number, z: number, specs: [number, number, number, number][], lightI: number) => {
    const g = new THREE.Group();
    specs.forEach(([dx, dz, h, r], i) => {
      const prof: [number, number][] = [
        [0, 0],
        [r, 0],
        [r, h - 0.008],
        [r * 0.97, h],
        [r * 0.82, h - 0.006],
        [0.003, h - 0.009],
      ];
      const c = mesh(lathe(prof, 32), wax, dx, 0, dz);
      g.add(c);
      g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.014, 6), blackMat, dx, h - 0.002, dz));
      const f = createFlame({ size: 0.0085, light: i === 0, lightIntensity: lightI, seed: x * 10 + i, distance: 4 });
      f.object.position.set(dx, h + 0.006, dz);
      g.add(f.object);
      flames.push(f);
    });
    g.position.set(x, pY, z);
    g.userData.pick = 'velas';
    scene.add(g);
    return g;
  };
  const candlesA = candleCluster(0.42, altarZ + 0.22, [[0, 0, 0.16, 0.034], [0.07, 0.04, 0.11, 0.03], [-0.05, 0.06, 0.075, 0.028]], 0.55);
  const candlesB = candleCluster(-1.0, altarZ + 0.1, [[0, 0, 0.13, 0.032], [0.065, 0.05, 0.085, 0.028]], 0.45);

  // incensário + fumaça
  const censer = new THREE.Group();
  censer.add(mesh(lathe([[0, 0], [0.05, 0], [0.055, 0.006], [0.085, 0.035], [0.095, 0.065], [0.09, 0.068], [0.082, 0.04], [0, 0.04]], 40), celadon));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    censer.add(mesh(new THREE.SphereGeometry(0.014, 12, 8), celadon, Math.cos(a) * 0.05, 0.002, Math.sin(a) * 0.05));
  }
  const ashDisc = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.004, 32), ash, 0, 0.058, 0);
  censer.add(ashDisc);
  const stickTip = new THREE.Vector3();
  const stickMat = new THREE.MeshStandardMaterial({ color: '#6a3d24', roughness: 0.8 });
  [[0.0, 0.0, 0.08], [0.02, -0.015, -0.12], [-0.02, 0.012, 0.22]].forEach(([x, z, tilt], i) => {
    const a = new THREE.Vector3(x, 0.058, z);
    const b = a.clone().add(new THREE.Vector3(Math.sin(tilt) * 0.26, Math.cos(tilt) * 0.26, 0.02 * i));
    censer.add(cylinderBetween(a, b, 0.0016, stickMat, 6));
    if (i === 0) stickTip.copy(b);
  });
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.003, 8, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5a1a').multiplyScalar(6) }),
  );
  ember.position.copy(stickTip);
  ember.userData.noAO = true;
  censer.add(ember);
  censer.position.set(-0.56, pY, altarZ + 0.2);
  censer.userData.pick = 'incenso';
  scene.add(censer);
  const smoke = createSmoke({ origin: stickTip.clone().add(censer.position), height: 1.25, count: lo ? 160 : 360 });
  scene.add(smoke.object);

  // tigela de lótus com água
  const lotusBowl = new THREE.Group();
  lotusBowl.add(mesh(lathe([[0, 0], [0.12, 0], [0.16, 0.02], [0.18, 0.06], [0.172, 0.062], [0.15, 0.03], [0, 0.03]], 48), ceramic));
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#0d1b1e', roughness: 0.04, metalness: 0.0, normalMap: waterNormal.normalMap, normalScale: new THREE.Vector2(0.15, 0.15), clearcoat: 1 });
  const water = mesh(new THREE.CircleGeometry(0.168, 48), waterMat, 0, 0.052, 0);
  water.rotation.x = -Math.PI / 2;
  lotusBowl.add(water);
  lotusBowl.add(buildLotus());
  lotusBowl.position.set(0.02, pY, altarZ + 0.3);
  scene.add(lotusBowl);

  /* ------------------------------ centro da sala ----------------------------- */
  await step(0.72, 'Arrumando o tatame e a almofada');
  const center = new THREE.Group();
  for (const x of [-0.45, 0.45]) {
    center.add(mesh(boxUV(0.9, 0.045, 1.8, 0.9), tatamiMat, x, 0.0225, -0.75));
    center.add(mesh(boxUV(0.035, 0.047, 1.8, 0.3), indigo, x - 0.43, 0.0235, -0.75));
    center.add(mesh(boxUV(0.035, 0.047, 1.8, 0.3), indigo, x + 0.43, 0.0235, -0.75));
  }
  scene.add(mergeStatic(center));
  const zabuton = mesh(rbox(0.82, 0.075, 0.82, 0.035, 4), indigo, 0, 0.045 + 0.037, -0.5);
  scene.add(zabuton);
  const zafuGeo = displaceRadial(
    lathe([[0, 0], [0.16, 0.003], [0.185, 0.03], [0.19, 0.075], [0.18, 0.12], [0.14, 0.145], [0.07, 0.155], [0, 0.157]], 96),
    (a, y) => (y > 0.02 && y < 0.14 ? Math.pow(Math.max(0, Math.sin(a * 18)), 2) * 0.008 * Math.sin(((y - 0.02) / 0.12) * Math.PI) : 0),
  );
  const zafu = mesh(zafuGeo, burgundy, 0, 0.12, -0.56);
  zafu.userData.pick = 'almofada';
  scene.add(zafu);

  // tigela tibetana com água que vibra
  const bowlGroup = new THREE.Group();
  bowlGroup.add(mesh(new THREE.TorusGeometry(0.1, 0.034, 16, 40).rotateX(Math.PI / 2), brocade, 0, 0.03, 0));
  const bowlProfile: [number, number][] = [
    [0, 0],
    [0.055, 0],
    [0.095, 0.018],
    [0.122, 0.05],
    [0.128, 0.078],
    [0.126, 0.083],
    [0.12, 0.083],
    [0.118, 0.076],
    [0.113, 0.05],
    [0.088, 0.024],
    [0.05, 0.009],
    [0, 0.008],
  ];
  const bowl = mesh(lathe(bowlProfile, 72), brass, 0, 0.042, 0);
  bowlGroup.add(bowl);
  const rippleU = { uTime: { value: 0 }, uStrike: { value: -100 } };
  const rippleMat = new THREE.MeshPhysicalMaterial({ color: '#16241f', roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.82 });
  rippleMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = rippleU.uTime;
    sh.uniforms.uStrike = rippleU.uStrike;
    const fn = `
      uniform float uTime; uniform float uStrike;
      float rip(vec2 p){
        float dt = uTime - uStrike;
        if (dt < 0.0 || dt > 14.0) return 0.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float env = exp(-dt * 0.35) * smoothstep(0.0, 0.05, dt);
        float standing = sin(a * 4.0) * sin(dt * 46.0) * pow(r / 0.1, 2.0) * 0.0009;
        float travel = sin(r * 220.0 - dt * 30.0) * exp(-r * 18.0) * 0.0005;
        return (standing + travel) * env;
      }`;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + fn)
      .replace(
        '#include <beginnormal_vertex>',
        `vec2 pp = position.xy; float e = 0.0015;
         float hx = (rip(pp + vec2(e,0.0)) - rip(pp - vec2(e,0.0))) / (2.0*e);
         float hy = (rip(pp + vec2(0.0,e)) - rip(pp - vec2(0.0,e))) / (2.0*e);
         vec3 objectNormal = normalize(vec3(-hx, -hy, 1.0));
         #ifdef USE_TANGENT
           vec3 objectTangent = vec3(tangent.xyz);
         #endif`,
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += rip(position.xy);');
  };
  const bowlWater = mesh(new THREE.RingGeometry(0.0005, 0.108, 64, 18), rippleMat, 0, 0.042 + 0.06, 0);
  bowlWater.rotation.x = -Math.PI / 2;
  bowlWater.castShadow = false;
  bowlGroup.add(bowlWater);
  const mallet = new THREE.Group();
  mallet.add(cylinderBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2, 0, 0), 0.011, darkWood, 12));
  mallet.add(capsuleBetween(new THREE.Vector3(0.16, 0, 0), new THREE.Vector3(0.21, 0, 0), 0.016, new THREE.MeshStandardMaterial({ color: '#6b4a34', roughness: 1 })));
  mallet.position.set(0.05, 0.058, 0.17);
  mallet.rotation.y = 0.4;
  bowlGroup.add(mallet);
  bowlGroup.position.set(0.62, 0.045, -0.98);
  bowlGroup.userData.pick = 'tigela';
  scene.add(bowlGroup);

  // velas de chá em copos de vidro (lindas à noite)
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.06,
    transparent: true,
    opacity: 0.28,
    thickness: 0.006,
    ior: 1.5,
  });
  const tea = new THREE.Group();
  [[-0.38, 0.12], [0.0, 0.22], [0.36, 0.14]].forEach(([x, z], i) => {
    const g = new THREE.Group();
    g.add(mesh(lathe([[0, 0], [0.04, 0], [0.042, 0.07], [0.038, 0.07], [0.036, 0.004], [0, 0.004]], 32), glass));
    g.add(mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.016, 24), new THREE.MeshStandardMaterial({ color: '#c8c8c8', metalness: 1, roughness: 0.35 }), 0, 0.012, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.012, 24), wax, 0, 0.016, 0));
    const f = createFlame({ size: 0.006, light: i === 1, lightIntensity: 0.25, seed: 40 + i, distance: 2.5 });
    f.object.position.set(0, 0.025, 0);
    g.add(f.object);
    flames.push(f);
    g.position.set(x, 0.045, z - 0.2);
    tea.add(g);
  });
  tea.userData.pick = 'velas';
  scene.add(tea);

  /* --------------------------------- detalhes -------------------------------- */
  await step(0.8, 'Acendendo a lanterna andon e pendurando o pergaminho');
  // andon (lanterna de chão)
  const andon = new THREE.Group();
  const andonPaper = paper(1.6);
  const aw = 0.34;
  const ah = 0.62;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) andon.add(mesh(boxUV(0.026, 0.86, 0.026, 0.4), darkWood, (sx * aw) / 2, 0.43, (sz * aw) / 2));
  for (const y of [0.18, 0.84]) {
    andon.add(mesh(boxUV(aw, 0.022, 0.022, 0.4), darkWood, 0, y, aw / 2));
    andon.add(mesh(boxUV(aw, 0.022, 0.022, 0.4), darkWood, 0, y, -aw / 2));
    andon.add(mesh(boxUV(0.022, 0.022, aw, 0.4), darkWood, aw / 2, y, 0));
    andon.add(mesh(boxUV(0.022, 0.022, aw, 0.4), darkWood, -aw / 2, y, 0));
  }
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(aw - 0.02, ah), andonPaper);
    const a = (i * Math.PI) / 2;
    p.position.set(Math.sin(a) * (aw / 2 - 0.006), 0.18 + ah / 2 + 0.02, Math.cos(a) * (aw / 2 - 0.006));
    p.rotation.y = a;
    p.userData.noAO = true;
    andon.add(p);
  }
  const andonLight = new THREE.PointLight('#ffb064', 1.2, 7, 2);
  andonLight.position.set(0, 0.5, 0);
  andon.add(andonLight);
  andon.position.set(3.25, 0, -2.85);
  andon.userData.pick = 'lanterna';
  scene.add(andon);

  // lanterna pendente (chōchin)
  const chochinGeo = displaceRadial(
    lathe(Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return [Math.sin(t * Math.PI) * 0.17 + 0.05, t * 0.42] as [number, number];
    }), 40),
    (_a, y) => -Math.abs(Math.sin((y / 0.42) * Math.PI * 12)) * 0.006,
  );
  const chochinPaper = paper(1.8);
  chochinPaper.color.set('#f3e1c2');
  const chochin = new THREE.Group();
  const shell = new THREE.Mesh(chochinGeo, chochinPaper);
  shell.userData.noAO = true;
  chochin.add(shell);
  chochin.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), lacquer, 0, 0.0, 0), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), lacquer, 0, 0.42, 0));
  chochin.add(cylinderBetween(new THREE.Vector3(0, 0.43, 0), new THREE.Vector3(0, H - 2.15, 0), 0.004, blackMat, 6));
  const chochinLight = new THREE.PointLight('#ffb36b', 0.9, 6, 2);
  chochinLight.position.y = 0.2;
  chochin.add(chochinLight);
  chochin.position.set(1.7, 2.15, -1.7);
  chochin.userData.pick = 'lanterna';
  scene.add(chochin);

  // mesa baixa com chaleira de ferro e xícaras
  const table = new THREE.Group();
  const tableWoodSet = makeTexSet({ size: s2, aniso, normalStrength: 1.2, sample: woodSampler({ light: '#9a6a40', dark: '#4a2c16', gloss: 0.75, seed: 27 }) });
  const tableWood = physicalMaterial(tableWoodSet, { clearcoat: 0.6, clearcoatRoughness: 0.15 }, 0.6);
  table.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.035, 64), tableWood, 0, 0.31, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    table.add(mesh(boxUV(0.05, 0.3, 0.05, 0.4), tableWood, Math.cos(a) * 0.3, 0.15, Math.sin(a) * 0.3));
  }
  const pot = new THREE.Group();
  pot.add(mesh(lathe([[0, 0], [0.065, 0], [0.09, 0.025], [0.098, 0.055], [0.09, 0.085], [0.06, 0.1], [0.04, 0.104], [0, 0.104]], 48), iron));
  pot.add(mesh(lathe([[0, 0], [0.042, 0], [0.04, 0.012], [0.02, 0.02], [0, 0.021]], 32), iron, 0, 0.102, 0));
  pot.add(mesh(new THREE.SphereGeometry(0.009, 12, 8), iron, 0, 0.126, 0));
  pot.add(mesh(taperedTube([new THREE.Vector3(0.08, 0.04, 0), new THREE.Vector3(0.12, 0.06, 0), new THREE.Vector3(0.15, 0.1, 0)], (t) => 0.018 - t * 0.01, { radial: 10, segments: 12 }), iron));
  const handle = mesh(new THREE.TorusGeometry(0.085, 0.005, 8, 40, Math.PI), iron, 0, 0.1, 0);
  pot.add(handle);
  pot.position.set(-0.08, 0.3275, 0.04);
  table.add(pot);
  for (const [x, z] of [[0.18, -0.08], [0.12, 0.18]]) {
    table.add(mesh(lathe([[0, 0], [0.022, 0], [0.034, 0.012], [0.038, 0.05], [0.035, 0.05], [0.031, 0.014], [0, 0.008]], 32), cream, x, 0.3275, z));
  }
  table.position.set(2.45, 0, 1.25);
  scene.add(table);

  // bonsai sobre suporte
  scene.add(buildBonsai(darkWood, ceramic, leafGreen(['#3f5e22', '#4c6e2a', '#35501c', '#5a7d30'], 0.42, 9), lo, 3.3, 0.35));

  // bambu em vaso no canto
  const potPlant = new THREE.Group();
  potPlant.add(mesh(lathe([[0, 0], [0.16, 0], [0.2, 0.05], [0.22, 0.38], [0.2, 0.4], [0.19, 0.38], [0, 0.36]], 40), ceramic));
  const indoorBamboo = new THREE.Group();
  const indoorCards: THREE.Matrix4[] = [];
  const ir = rng(5);
  for (let i = 0; i < 5; i++) {
    const x = (ir() - 0.5) * 0.18;
    const z = (ir() - 0.5) * 0.18;
    const h = 1.6 + ir() * 0.7;
    const lean = new THREE.Vector3(x * 0.6, 1, z * 0.6).normalize();
    const top = new THREE.Vector3(x, 0.36, z).addScaledVector(lean, h);
    indoorBamboo.add(cylinderBetween(new THREE.Vector3(x, 0.36, z), top, 0.012, bambooMat, 8));
    for (let k = 0; k < 9; k++) {
      const p = new THREE.Vector3(x, 0.36, z).addScaledVector(lean, h * (0.45 + ir() * 0.55));
      p.x += (ir() - 0.5) * 0.35;
      p.z += (ir() - 0.5) * 0.35;
      indoorCards.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(ir() * 6, ir() * 6, ir() * 6)), new THREE.Vector3().setScalar(0.45)));
    }
  }
  potPlant.add(mergeStatic(indoorBamboo));
  const indoorLeaves = new THREE.InstancedMesh(leafGeo, bambooLeaf, indoorCards.length);
  indoorCards.forEach((m, i) => indoorLeaves.setMatrixAt(i, m));
  indoorLeaves.castShadow = true;
  indoorLeaves.customDepthMaterial = leaves.customDepthMaterial;
  potPlant.add(indoorLeaves);
  potPlant.position.set(-3.35, 0, 3.0);
  scene.add(potPlant);

  // pergaminho com ensō + ikebana
  const scrollTex = canvasTexture(256, 640, (ctx) => {
    ctx.fillStyle = '#2f4a48';
    ctx.fillRect(0, 0, 256, 640);
    ctx.fillStyle = '#c9a463';
    ctx.fillRect(10, 0, 4, 640);
    ctx.fillRect(242, 0, 4, 640);
    ctx.fillStyle = '#eee3cc';
    ctx.fillRect(26, 110, 204, 420);
    const r = rng(8);
    ctx.strokeStyle = '#141210';
    ctx.lineCap = 'round';
    for (let k = 0; k < 140; k++) {
      const t = k / 140;
      const a0 = -Math.PI * 0.62 + t * Math.PI * 1.85;
      const a1 = a0 + 0.06;
      ctx.lineWidth = 15 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * (1 - t * 0.55) + 1.5;
      ctx.globalAlpha = 0.78 + r() * 0.2 - (t > 0.85 ? (t - 0.85) * 3 : 0);
      ctx.beginPath();
      ctx.arc(128 + (r() - 0.5) * 1.5, 300, 70 + (r() - 0.5) * 2, a0, a1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#a32a22';
    ctx.fillRect(176, 458, 18, 18);
  });
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.25), new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.85, normalMap: paperSet.normalMap, normalScale: new THREE.Vector2(0.3, 0.3) }));
  scroll.position.set(2.3, 1.45, -D / 2 + 0.012);
  scroll.receiveShadow = true;
  scene.add(scroll);
  for (const y of [1.45 + 0.63, 1.45 - 0.63]) {
    scene.add(cylinderBetween(new THREE.Vector3(2.02, y, -D / 2 + 0.02), new THREE.Vector3(2.58, y, -D / 2 + 0.02), 0.011, lacquer, 12));
  }
  const ikebana = new THREE.Group();
  ikebana.add(mesh(rbox(0.6, 0.06, 0.32, 0.01), lacquer, 0, 0.03, 0));
  ikebana.add(mesh(lathe([[0, 0], [0.06, 0], [0.085, 0.06], [0.06, 0.16], [0.035, 0.22], [0.04, 0.24], [0.034, 0.24], [0, 0.2]], 40), cream, 0, 0.06, 0));
  const branchPts = [new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.05, 0.45, 0.02), new THREE.Vector3(0.2, 0.62, 0.05), new THREE.Vector3(0.32, 0.66, 0.06)];
  ikebana.add(mesh(taperedTube(branchPts, (t) => 0.008 * (1 - t * 0.7), { radial: 8 }), darkWood));
  const blossom = new THREE.MeshStandardMaterial({ color: '#f2b8c6', roughness: 0.6, emissive: '#3a1018', emissiveIntensity: 0.2 });
  const bcurve = new THREE.CatmullRomCurve3(branchPts);
  for (let i = 0; i < 14; i++) {
    const p = bcurve.getPoint(0.3 + (i / 14) * 0.7);
    ikebana.add(mesh(new THREE.IcosahedronGeometry(0.014, 1), blossom, p.x + (Math.random() - 0.5) * 0.03, p.y + (Math.random() - 0.5) * 0.03, p.z + (Math.random() - 0.5) * 0.03));
  }
  ikebana.position.set(2.3, 0, -D / 2 + 0.3);
  scene.add(ikebana);

  // apanhador de sonhos na janela central
  const dream = buildDreamcatcher(brocade);
  dream.position.set(-W / 2 + 0.25, OPEN_Y1 - 0.1, 0.38);
  scene.add(dream);

  // tapeçaria de mandala atrás do Buda (como no conceito original)
  const tapestry = buildTapestry(1.3, 1.7, !lo);
  tapestry.position.set(0, 1.42, -D / 2 + 0.075);
  scene.add(tapestry);

  // luminária de sal, almofadas de linho e plantas pendentes junto à janela
  const salt = buildSaltLamp();
  salt.group.position.set(1.32, 0, -1.3);
  scene.add(salt.group);
  const linenSet = makeTexSet({ size: Math.min(256, s2), aniso, normalStrength: 1.6, sample: fabricSampler('#d8ccb6', 9, 110) });
  const linen = physicalMaterial(linenSet, { sheen: 0.6, sheenColor: new THREE.Color('#fff4e0'), sheenRoughness: 0.6 }, 1);
  for (const [x, z, ry] of [[-1.35, -0.62, 0.3], [1.38, 0.18, -0.45]] as [number, number, number][]) {
    const c = mesh(rbox(0.58, 0.1, 0.58, 0.045, 4), linen, x, 0.05, z);
    c.rotation.y = ry;
    scene.add(c);
  }
  for (const [z, seed] of [[-1.0, 3], [1.05, 8]] as [number, number][]) {
    const plant = buildHangingPlant(seed, { strength: windStrength, time: windTime });
    plant.position.set(-W / 2 + 0.42, H - 0.04, z);
    scene.add(plant);
  }

  // sombras de contato: ancoram os objetos no chão mesmo sem oclusão de ambiente
  const cs = hi ? 0.5 : 1;
  const contacts: [number, number, number, number, number, number][] = [
    [0, 0.0462, -0.5, 1.05, 1.05, 0.45],
    [0.62, 0.0462, -0.98, 0.42, 0.42, 0.5],
    [0, pY + 0.001, altarZ - 0.06, 0.95, 0.75, 0.5],
    [0.78, pY + 0.001, altarZ - 0.05, 0.4, 0.34, 0.45],
    [0.42, pY + 0.001, altarZ + 0.24, 0.32, 0.3, 0.4],
    [-1.0, pY + 0.001, altarZ + 0.12, 0.28, 0.26, 0.4],
    [-0.56, pY + 0.001, altarZ + 0.2, 0.32, 0.32, 0.45],
    [0.02, pY + 0.001, altarZ + 0.3, 0.5, 0.5, 0.4],
    [0, 0.002, altarZ, 3.1, 1.15, 0.35],
    [3.25, 0.002, -2.85, 0.62, 0.62, 0.5],
    [2.45, 0.002, 1.25, 1.25, 1.25, 0.45],
    [3.3, 0.002, 0.35, 0.72, 0.58, 0.45],
    [-3.35, 0.002, 3.0, 0.62, 0.62, 0.5],
    [2.3, 0.002, -D / 2 + 0.3, 0.8, 0.5, 0.4],
    [-1.35, 0.002, -0.62, 0.8, 0.8, 0.4],
    [1.38, 0.002, 0.18, 0.8, 0.8, 0.4],
    [1.32, 0.002, -1.3, 0.38, 0.38, 0.45],
    [0, 0.002, -0.75, 2.05, 2.0, 0.28],
  ];
  for (const [x, y, z, w, d, o] of contacts) {
    const c = contactShadow(w, d, o * cs);
    c.position.set(x, y, z);
    scene.add(c);
  }

  /* --------------------------------- luzes ---------------------------------- */
  await step(0.88, 'Afinando a luz do entardecer');
  const hemi = new THREE.HemisphereLight('#ffd2a6', '#4a3020', 0.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffad66', 5);
  engine.configureShadow(sun, 4096, 2.2);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.025;
  sun.target.position.set(0, 1, 0);
  scene.add(sun, sun.target);
  // luz de preenchimento das janelas: luzes de área (Cinema) ou uma luz direcional suave (demais)
  const rects: (THREE.RectAreaLight | THREE.DirectionalLight)[] = [];
  if (hi) {
    // uma única luz de área cobrindo as três janelas (mesmo efeito, 1/3 do custo)
    const rl = new THREE.RectAreaLight('#ffb57a', 3, OPENINGS[2] - OPENINGS[0] + OPEN_W, OPEN_Y1 - OPEN_Y0);
    rl.position.set(-W / 2 + 0.05, (OPEN_Y0 + OPEN_Y1) / 2, 0);
    rl.lookAt(0, (OPEN_Y0 + OPEN_Y1) / 2, 0);
    scene.add(rl);
    rects.push(rl);
  } else {
    const fill = new THREE.DirectionalLight('#ffb57a', 1);
    fill.position.set(-6, 2.2, 0.3);
    fill.target.position.set(2, 0.6, -0.4);
    scene.add(fill, fill.target);
    rects.push(fill);
  }
  const rectScale = hi ? 1 : 0.32;

  // fachos volumétricos + poeira
  const shafts = OPENINGS.map((c) => {
    const z0 = c - OPEN_W / 2 + 0.03;
    const z1 = c + OPEN_W / 2 - 0.03;
    const x = -W / 2 + 0.02;
    return createLightShaft({
      corners: [new THREE.Vector3(x, OPEN_Y1 - 0.05, z0), new THREE.Vector3(x, OPEN_Y1 - 0.05, z1), new THREE.Vector3(x, OPEN_Y0 + 0.05, z1), new THREE.Vector3(x, OPEN_Y0 + 0.05, z0)],
      dir: new THREE.Vector3(1, -0.25, 0).normalize(),
      length: 8,
      intensity: 0.25,
    });
  });
  shafts.forEach((s) => scene.add(s.object));
  const dust = createDust({
    count: lo ? 500 : hi ? 2600 : 1400,
    min: new THREE.Vector3(-W / 2, 0.05, -D / 2),
    max: new THREE.Vector3(W / 2, H - 0.1, D / 2),
    size: 7,
    beams: OPENINGS.map((c) => ({ origin: new THREE.Vector3(-W / 2, 1.45, c), dir: new THREE.Vector3(1, -0.25, 0).normalize(), length: 8, radius: 0.85 })),
  });
  scene.add(dust.object);

  // ambiente de reflexos (sala com janelas luminosas)
  const envScene = new THREE.Scene();
  const envRoom = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: '#3a281c', side: THREE.BackSide }));
  envRoom.position.y = H / 2;
  const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: '#2a170c' }));
  envFloor.rotation.x = -Math.PI / 2;
  envFloor.position.y = 0.01;
  const envWindows = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  envScene.add(envRoom, envFloor);
  for (const c of OPENINGS) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(OPEN_W, OPEN_Y1 - OPEN_Y0), envWindows);
    w.position.set(-W / 2 + 0.05, (OPEN_Y0 + OPEN_Y1) / 2, c);
    w.rotation.y = Math.PI / 2;
    envScene.add(w);
  }
  const envLamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  envLamp.position.set(3.2, 0.5, -2.8);
  envScene.add(envLamp);
  const rebuildEnv = (p: LightPreset, lamps: number) => {
    envWindows.color.copy(p.sky.horizon).multiplyScalar(p.sunI * 0.35 + 0.4);
    (envRoom.material as THREE.MeshBasicMaterial).color.copy(p.hemiSky).multiplyScalar(0.12 + p.hemiI * 0.25);
    envLamp.material.color.set('#ffb064').multiplyScalar(lamps * 6);
    const old = scene.environment;
    scene.environment = engine.envFrom(envScene, 0.035);
    old?.dispose();
  };

  /* ----------------------------- estado e animação ---------------------------- */
  const flags = { ...host.getState().flags };
  let presetIndex = Math.round(flags.luz ?? 0) % PRESETS.length;
  let candlesOn = (flags.velas ?? 1) > 0.5;
  let incenseOn = (flags.incenso ?? 1) > 0.5;
  let lampsOn = (flags.lanterna ?? 1) > 0.5;
  let from = PRESETS[presetIndex];
  let to = PRESETS[presetIndex];
  let blend = 1;
  const skyNow = cloneSky(from.sky);
  const sunPos = new THREE.Vector3();
  const sunDir = new THREE.Vector3();
  const tmpC = new THREE.Color();
  let lampLevel = lampsOn ? 1 : 0;
  let envDirty = true;

  const applyPreset = (k: number) => {
    const L = (a: number, b: number) => a + (b - a) * k;
    sunPos.copy(from.sunPos).lerp(to.sunPos, k);
    sun.position.copy(sunPos);
    sun.color.copy(from.sunColor).lerp(to.sunColor, k);
    sun.intensity = L(from.sunI, to.sunI);
    hemi.color.copy(from.hemiSky).lerp(to.hemiSky, k);
    hemi.groundColor.copy(from.hemiGround).lerp(to.hemiGround, k);
    hemi.intensity = L(from.hemiI, to.hemiI);
    scene.environmentIntensity = L(from.env, to.env);
    rects.forEach((r) => {
      r.color.copy(from.rectColor).lerp(to.rectColor, k);
      r.intensity = L(from.rectI, to.rectI) * rectScale;
    });
    engine.renderer.toneMappingExposure = L(from.exposure, to.exposure);
    sunDir.copy(sun.target.position).sub(sunPos).normalize();
    const shaftColor = tmpC.copy(from.shaft).lerp(to.shaft, k);
    shafts.forEach((s) => {
      s.setDir(sunDir, 8);
      s.material.uniforms.uColor.value.copy(shaftColor);
      s.material.uniforms.uIntensity.value = L(from.shaftI, to.shaftI);
    });
    const beams: Beam[] = OPENINGS.map((c) => ({ origin: new THREE.Vector3(-W / 2, 1.45, c), dir: sunDir.clone(), length: 8, radius: 0.85 }));
    dust.setBeams(beams);
    dust.material.uniforms.uColor.value.copy(shaftColor);
    lerpSky(from.sky, to.sky, k, skyNow);
    sky.set(skyNow);
    mountainMats[0].color.copy(from.mountain[0]).lerp(to.mountain[0], k);
    mountainMats[1].color.copy(from.mountain[1]).lerp(to.mountain[1], k);
    (scene.fog as THREE.FogExp2).color.copy(from.fog).lerp(to.fog, k);
    shojiPaper.emissiveIntensity = L(from.sunI, to.sunI) * 0.07 + 0.05;
    engine.grade.uniforms.uLift.value.copy(from.lift).lerp(to.lift, k);
    engine.grade.uniforms.uGain.value.copy(from.gain).lerp(to.gain, k);
  };
  scene.fog = new THREE.FogExp2('#c98a62', 0.0045);

  const applyAudio = () => {
    const p = PRESETS[presetIndex];
    audio.layer('room', 0.6);
    audio.layer('birds', p.name === 'manhã' ? 0.5 : p.name === 'pôr do sol' ? 0.18 : 0);
    audio.layer('crickets', p.name === 'noite' ? 0.6 : 0);
    audio.layer('wind', 0.15);
  };
  applyAudio();
  flames.forEach((f) => f.setLit(candlesOn));
  smoke.setOn(incenseOn);
  applyPreset(1);

  const persist = () =>
    host.setState((s) => ({
      ...s,
      flags: { ...s.flags, luz: presetIndex, velas: candlesOn ? 1 : 0, incenso: incenseOn ? 1 : 0, lanterna: lampsOn ? 1 : 0 },
    }));

  const strike = () => {
    rippleU.uStrike.value = rippleU.uTime.value;
    audio.bowl(1, 196);
    return audio.enabled ? 'A tigela soa… acompanhe o som até ele desaparecer.' : 'A água da tigela vibra. Ative o som para ouvir a tigela.';
  };

  engine.onUpdate((dt, t) => {
    windTime.value = t;
    rippleU.uTime.value = t;
    if (blend < 1) {
      blend = Math.min(1, blend + dt / 3.5);
      const k = blend * blend * (3 - 2 * blend);
      applyPreset(k);
      engine.refreshShadows();
      if (blend >= 1) envDirty = true;
    }
    const lampTarget = lampsOn ? to.lampBoost : 0;
    lampLevel += (lampTarget - lampLevel) * Math.min(1, dt * 2.5);
    andonLight.intensity = 1.25 * lampLevel;
    chochinLight.intensity = 0.9 * lampLevel;
    andonPaper.emissiveIntensity = 1.4 * lampLevel;
    salt.material.emissiveIntensity = 0.35 + 1.1 * lampLevel;
    toro.glow.emissiveIntensity = Math.max(0, lampLevel - 0.5) * 2.4;
    chochinPaper.emissiveIntensity = 1.6 * lampLevel;
    wax.emissiveIntensity = flames[0].lit ? 1 : Math.max(0, wax.emissiveIntensity - dt);
    ember.visible = smoke.on;
    (ember.material as THREE.MeshBasicMaterial).color.setRGB(6 + Math.sin(t * 5) * 1.5, 1.4, 0.2);
    flames.forEach((f) => f.update(t, dt));
    smoke.update(t, dt);
    dust.update(t);
    shafts.forEach((s) => s.update(t));
    sky.update(t);
    waterNormal.normalMap.offset.set(t * 0.004, t * 0.003);
    dream.rotation.y = Math.sin(t * 0.4) * 0.12;
    dream.children.forEach((c, i) => {
      if (c.userData.sway) c.rotation.z = Math.sin(t * 1.3 + i) * 0.06;
    });
    // mantém a câmera dentro da sala
    const cp = engine.camera.position;
    cp.x = THREE.MathUtils.clamp(cp.x, -W / 2 + 0.2, W / 2 - 0.2);
    cp.y = THREE.MathUtils.clamp(cp.y, 0.15, H - 0.12);
    cp.z = THREE.MathUtils.clamp(cp.z, -D / 2 + 0.15, D / 2 - 0.15);
    if (envDirty) {
      envDirty = false;
      rebuildEnv(to, lampsOn ? to.lampBoost : 0);
    }
  });

  shadows(buddha);
  scene.traverse((o) => {
    if (o.userData.noAO) {
      o.castShadow = false;
    }
  });

  engine.controls.minDistance = 0.25;
  engine.controls.maxDistance = 6.5;
  engine.controls.maxPolarAngle = Math.PI * 0.53;
  const views: View[] = [
    { label: 'Visão geral', position: [3.15, 1.55, 3.05], target: [-0.45, 0.72, -1.55] },
    { label: 'Altar do Buda', position: [0.2, 0.92, -1.45], target: [0, 0.62, -3.05] },
    { label: 'Incenso e velas', position: [-0.12, 0.55, -2.05], target: [-0.55, 0.42, -2.95] },
    { label: 'Janela e jardim', position: [1.4, 1.35, 0.6], target: [-4.6, 1.15, 0.0] },
    { label: 'Almofada e tigela', position: [1.25, 0.75, 0.45], target: [0.3, 0.12, -0.75] },
  ];
  engine.setView(views[0], false);

  const pickables = [bowlGroup, candlesA, candlesB, tea, censer, andon, chochin, buddha, geode, zafu];
  buddha.userData.pick = 'buda';
  geode.userData.pick = 'ametista';
  const pickName = (e: PointerEvent): string | null => {
    const hit = engine.pick(e.clientX, e.clientY, pickables)[0];
    if (!hit) return null;
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.pick) o = o.parent;
    return o?.userData.pick ?? null;
  };

  const doAction = (name: string): string | void => {
    switch (name) {
      case 'Acender velas':
      case 'velas':
        candlesOn = !candlesOn;
        flames.forEach((f) => f.setLit(candlesOn));
        persist();
        return candlesOn ? 'As velas foram acesas.' : 'As velas foram apagadas. Observe a mudança da luz.';
      case 'Incenso':
      case 'incenso':
        incenseOn = !incenseOn;
        smoke.setOn(incenseOn);
        persist();
        return incenseOn ? 'O incenso foi aceso. Acompanhe o caminho da fumaça.' : 'O incenso se apaga devagar.';
      case 'Tocar tigela':
      case 'tigela':
        return strike();
      case 'Mudar a luz': {
        from = PRESETS[presetIndex];
        presetIndex = (presetIndex + 1) % PRESETS.length;
        to = PRESETS[presetIndex];
        blend = 0;
        applyAudio();
        persist();
        return `A luz muda para: ${to.name}.`;
      }
      case 'lanterna':
        lampsOn = !lampsOn;
        envDirty = true;
        persist();
        return lampsOn ? 'As lanternas de papel se acendem.' : 'As lanternas se apagam.';
      case 'buda':
        return 'Repouse o olhar por alguns instantes. O que você nota no seu corpo agora?';
      case 'ametista':
        return 'A luz atravessa os cristais. Para onde seus olhos vão primeiro?';
      case 'almofada':
        engine.setView(views[4]);
        return 'Um lugar para sentar. Como está sua respiração neste momento?';
    }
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

/* =============================== peças modeladas =============================== */

function buildBuddha(bronze: THREE.Material, hi: boolean) {
  const g = new THREE.Group();
  const parts = new THREE.Group();
  const add = (m: THREE.Mesh) => parts.add(m);
  // pedestal e lótus
  add(mesh(lathe([[0, 0], [0.3, 0], [0.31, 0.02], [0.27, 0.035], [0.26, 0.06], [0.0, 0.06]], 64), bronze));
  // pétala de lótus: gota afunilada com ponta curvada para fora
  const petalGeo = new THREE.SphereGeometry(1, 20, 16);
  {
    const pp = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i);
      const k = y > 0 ? 1 - Math.pow(y, 1.4) * 0.88 : 1 - Math.pow(-y, 2) * 0.25;
      const yy = y > 0 ? y * 1.45 : y;
      pp.setXYZ(i, pp.getX(i) * k, yy, pp.getZ(i) * k + Math.max(0, yy) ** 2 * 0.28);
    }
    petalGeo.computeVertexNormals();
  }
  const up = new THREE.Vector3(0, 1, 0);
  const petals = (n: number, radius: number, y: number, size: [number, number, number], lean: number, offset: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + offset) / n) * Math.PI * 2;
      const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const yAxis = out.clone().multiplyScalar(lean).add(up).normalize();
      const zAxis = out.clone().sub(yAxis.clone().multiplyScalar(out.dot(yAxis))).normalize();
      const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
      const m = new THREE.Mesh(petalGeo, bronze);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
      m.scale.set(...size);
      m.position.copy(out.multiplyScalar(radius)).add(new THREE.Vector3(0, y, 0));
      add(m);
    }
  };
  petals(18, 0.27, 0.085, [0.05, 0.06, 0.02], 0.9, 0);
  petals(18, 0.24, 0.12, [0.045, 0.055, 0.018], 0.55, 0.5);
  add(mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.06, 64), bronze, 0, 0.13, 0));
  // pernas cruzadas e pés
  const legs = ellipsoid(0.3, 0.085, 0.2, bronze);
  legs.position.set(0, 0.21, 0.04);
  add(legs);
  for (const s of [-1, 1]) {
    const knee = ellipsoid(0.085, 0.07, 0.09, bronze);
    knee.position.set(s * 0.23, 0.2, 0.1);
    add(knee);
    const foot = ellipsoid(0.065, 0.025, 0.035, bronze);
    foot.position.set(s * 0.085, 0.27, 0.13);
    foot.rotation.y = s * 0.5;
    add(foot);
  }
  // manto sobre as pernas
  add(mesh(taperedTube([new THREE.Vector3(-0.28, 0.2, 0.15), new THREE.Vector3(0, 0.23, 0.24), new THREE.Vector3(0.28, 0.2, 0.15)], () => 0.012, { radial: 10 }), bronze));
  // tronco
  const torso = mesh(
    lathe([[0.0, 0.2], [0.15, 0.21], [0.16, 0.26], [0.168, 0.33], [0.16, 0.4], [0.165, 0.46], [0.175, 0.51], [0.13, 0.56], [0.06, 0.59], [0.0, 0.6]], 56),
    bronze,
  );
  torso.scale.z = 0.74;
  add(torso);
  // dobras do manto
  add(mesh(taperedTube([new THREE.Vector3(0.12, 0.25, 0.09), new THREE.Vector3(0.02, 0.38, 0.125), new THREE.Vector3(-0.1, 0.5, 0.09), new THREE.Vector3(-0.16, 0.54, 0.0)], () => 0.011, { radial: 8 }), bronze));
  add(mesh(taperedTube([new THREE.Vector3(0.15, 0.3, 0.06), new THREE.Vector3(0.06, 0.4, 0.115), new THREE.Vector3(-0.05, 0.5, 0.1)], () => 0.007, { radial: 8 }), bronze));
  // ombros, braços e mãos (mudra da meditação)
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Vector3(s * 0.165, 0.5, 0);
    const elbow = new THREE.Vector3(s * 0.215, 0.33, 0.04);
    const wrist = new THREE.Vector3(s * 0.07, 0.275, 0.13);
    add(ellipsoid(0.07, 0.065, 0.065, bronze));
    parts.children[parts.children.length - 1].position.copy(shoulder);
    // braço contínuo e afunilado (ombro → cotovelo → punho), sem emendas de cápsulas
    const upperMid = shoulder.clone().lerp(elbow, 0.5).add(new THREE.Vector3(s * 0.012, 0, -0.004));
    const foreMid = elbow.clone().lerp(wrist, 0.5).add(new THREE.Vector3(s * 0.01, -0.006, 0.006));
    add(mesh(taperedTube([shoulder.clone().add(new THREE.Vector3(0, 0.02, 0)), upperMid, elbow, foreMid, wrist], (u) => 0.05 - u * 0.02 + Math.sin(u * Math.PI) * 0.006, { radial: 22, segments: 36 }), bronze));
    const elbowCap = ellipsoid(0.043, 0.043, 0.043, bronze, 20);
    elbowCap.position.copy(elbow);
    add(elbowCap);
    // manga do manto caindo do antebraço
    add(mesh(taperedTube([elbow.clone().add(new THREE.Vector3(0, -0.01, -0.02)), elbow.clone().lerp(wrist, 0.5).add(new THREE.Vector3(s * 0.02, -0.04, -0.01)), wrist.clone().add(new THREE.Vector3(s * 0.03, -0.05, -0.02))], (u) => 0.03 * (1 - u * 0.6), { radial: 12, segments: 16 }), bronze));
  }
  const hands = ellipsoid(0.085, 0.025, 0.055, bronze);
  hands.position.set(0, 0.28, 0.14);
  add(hands);
  add(capsuleBetween(new THREE.Vector3(-0.02, 0.305, 0.15), new THREE.Vector3(0.02, 0.305, 0.15), 0.008, bronze));
  // pescoço com as três linhas
  add(mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 32), bronze, 0, 0.62, 0.0));
  for (const y of [0.6, 0.618]) add(mesh(new THREE.TorusGeometry(0.056, 0.0035, 6, 32).rotateX(Math.PI / 2), bronze, 0, y, 0));
  // cabeça
  const head = ellipsoid(0.094, 0.112, 0.1, bronze, 48);
  head.position.set(0, 0.73, 0.005);
  add(head);
  const face = (x: number, y: number, z: number, s: [number, number, number], rz = 0) => {
    const m = ellipsoid(s[0], s[1], s[2], bronze, 20);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    add(m);
  };
  face(0, 0.716, 0.1, [0.0085, 0.021, 0.011]);
  face(-0.033, 0.742, 0.088, [0.022, 0.007, 0.01], 0.12);
  face(0.033, 0.742, 0.088, [0.022, 0.007, 0.01], -0.12);
  face(0, 0.676, 0.092, [0.02, 0.0055, 0.01]);
  face(0, 0.765, 0.097, [0.005, 0.005, 0.004]);
  face(0, 0.664, 0.088, [0.022, 0.012, 0.012]);
  for (const s of [-1, 1]) {
    const ear = ellipsoid(0.014, 0.055, 0.024, bronze, 16);
    ear.position.set(s * 0.094, 0.71, 0.0);
    add(ear);
  }
  const ush = ellipsoid(0.052, 0.045, 0.052, bronze, 24);
  ush.position.set(0, 0.835, -0.005);
  add(ush);
  g.add(mergeStatic(parts));
  // cachos de cabelo instanciados
  const curls: THREE.Vector3[] = [];
  const c = new THREE.Vector3(0, 0.73, 0.005);
  for (const d of fibonacciSphere(hi ? 700 : 380)) {
    const front = d.z;
    if (d.y < 0.3 - Math.max(0, -front) * 0.75 || d.y < -0.25) continue;
    if (Math.abs(d.x) > 0.82 && d.y < 0.35) continue;
    curls.push(new THREE.Vector3(d.x * 0.096, d.y * 0.114, d.z * 0.102).add(c));
  }
  for (const d of fibonacciSphere(hi ? 160 : 90)) {
    if (d.y < -0.2) continue;
    curls.push(new THREE.Vector3(d.x * 0.053, d.y * 0.046, d.z * 0.053).add(new THREE.Vector3(0, 0.835, -0.005)));
  }
  const curlMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0105, 8, 6), bronze, curls.length);
  const m4 = new THREE.Matrix4();
  curls.forEach((p, i) => curlMesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
  curlMesh.castShadow = true;
  curlMesh.receiveShadow = true;
  g.add(curlMesh);
  return g;
}

function buildAmethyst(crystal: THREE.Material, rock: THREE.Material, count: number) {
  const g = new THREE.Group();
  const base = mesh(rockGeometry(0.13, 7, 3, 0.55), rock, 0, 0.03, 0);
  g.add(base);
  const r = rng(17);
  const prism = (len: number, rad: number) => {
    const body = new THREE.CylinderGeometry(rad, rad * 1.05, len, 6, 1);
    body.translate(0, len / 2, 0);
    const tip = new THREE.ConeGeometry(rad, rad * 1.7, 6, 1);
    tip.translate(0, len + rad * 0.85, 0);
    return [body, tip];
  };
  for (let i = 0; i < count; i++) {
    const len = 0.03 + r() * 0.09;
    const rad = 0.009 + r() * 0.014;
    const dir = new THREE.Vector3((r() - 0.5) * 1.4, 0.6 + r(), (r() - 0.5) * 1.2).normalize();
    for (const geo of prism(len, rad)) {
      const m = new THREE.Mesh(geo, crystal);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      m.rotateY(r() * 3);
      m.position.set((r() - 0.5) * 0.1, 0.05 + r() * 0.03, (r() - 0.5) * 0.08);
      m.castShadow = true;
      g.add(m);
    }
  }
  return g;
}

function buildLotus() {
  const g = new THREE.Group();
  const pad = new THREE.MeshStandardMaterial({ color: '#3f6a2e', roughness: 0.45 });
  const petal = new THREE.MeshPhysicalMaterial({ color: '#f4c6d2', roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ffe2ea'), emissive: '#40121c', emissiveIntensity: 0.25 });
  const padGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.003, 32, 1, false, 0.3, Math.PI * 2 - 0.3);
  g.add(mesh(padGeo, pad, -0.06, 0.055, 0.03));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.003, 32, 1, false, 0.2, Math.PI * 2 - 0.25), pad, 0.07, 0.055, -0.04));
  const flower = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 16, 12);
  for (let row = 0; row < 3; row++) {
    const n = 8 - row;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + row * 0.4;
      const m = new THREE.Mesh(geo, petal);
      m.scale.set(0.012, 0.032 - row * 0.005, 0.006);
      const tilt = 1.0 - row * 0.32;
      m.position.set(Math.cos(a) * (0.022 - row * 0.006), 0.018 + row * 0.004, Math.sin(a) * (0.022 - row * 0.006));
      m.rotation.set(0, -a + Math.PI / 2, 0);
      m.rotateX(-tilt);
      m.castShadow = true;
      flower.add(m);
    }
  }
  flower.add(mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.01, 16), new THREE.MeshStandardMaterial({ color: '#e6c84a', roughness: 0.6 }), 0, 0.024, 0));
  flower.position.set(0.0, 0.052, 0.0);
  g.add(flower);
  return g;
}

function buildBonsai(wood: THREE.Material, potMat: THREE.Material, leafMat: THREE.Material, lo: boolean, x: number, z: number) {
  const g = new THREE.Group();
  const stand = new THREE.Group();
  stand.add(mesh(rbox(0.5, 0.035, 0.36, 0.008), wood, 0, 0.42, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stand.add(mesh(boxUV(0.035, 0.42, 0.035, 0.4), wood, sx * 0.21, 0.21, sz * 0.14));
  g.add(mergeStatic(stand));
  g.add(mesh(rbox(0.38, 0.075, 0.26, 0.015), potMat, 0, 0.475, 0));
  g.add(mesh(rbox(0.35, 0.01, 0.23, 0.004), new THREE.MeshStandardMaterial({ color: '#3d4a24', roughness: 1 }), 0, 0.51, 0));
  const barkMat = new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 0.9 });
  const trunk = [new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0.04, 0.6, 0.01), new THREE.Vector3(-0.03, 0.7, -0.01), new THREE.Vector3(0.02, 0.8, 0.0), new THREE.Vector3(0.07, 0.86, 0.02)];
  g.add(mesh(taperedTube(trunk, (t) => 0.035 * (1 - t * 0.7), { radial: 12, noise: 0.25, seed: 4 }), barkMat));
  const pads: THREE.Vector3[] = [new THREE.Vector3(0.1, 0.88, 0.02), new THREE.Vector3(-0.12, 0.76, 0.03), new THREE.Vector3(0.16, 0.7, -0.02), new THREE.Vector3(-0.05, 0.92, -0.03), new THREE.Vector3(0.0, 0.8, 0.09)];
  const branchStart = new THREE.CatmullRomCurve3(trunk);
  pads.forEach((p, i) => {
    const s = branchStart.getPoint(0.45 + i * 0.1);
    g.add(mesh(taperedTube([s, s.clone().lerp(p, 0.5).add(new THREE.Vector3(0, 0.02, 0)), p], (t) => 0.012 * (1 - t * 0.6), { radial: 8 }), barkMat));
  });
  const cards: THREE.Matrix4[] = [];
  const r = rng(12);
  pads.forEach((p) => {
    for (let i = 0; i < (lo ? 10 : 22); i++) {
      const q = new THREE.Vector3((r() - 0.5) * 0.16, (r() - 0.3) * 0.05, (r() - 0.5) * 0.12).add(p);
      cards.push(new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9)), new THREE.Vector3().setScalar(0.1 + r() * 0.05)));
    }
  });
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat, cards.length);
  cards.forEach((m, i) => leaves.setMatrixAt(i, m));
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  g.add(leaves);
  g.position.set(x, 0, z);
  return g;
}

function buildDreamcatcher(leather: THREE.Material) {
  const g = new THREE.Group();
  const hoop = new THREE.Group();
  const R = 0.15;
  const cy = -0.32;
  hoop.add(mesh(new THREE.TorusGeometry(R, 0.007, 10, 64), leather, 0, cy, 0));
  const web = new THREE.MeshStandardMaterial({ color: '#e7dcc7', roughness: 0.8 });
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * R, cy + Math.sin(a) * R, 0);
  });
  const inner = pts.map((p) => p.clone().sub(new THREE.Vector3(0, cy, 0)).multiplyScalar(0.55).add(new THREE.Vector3(0, cy, 0)));
  const inner2 = inner.map((p) => p.clone().sub(new THREE.Vector3(0, cy, 0)).multiplyScalar(0.45).add(new THREE.Vector3(0, cy, 0)));
  for (let i = 0; i < 9; i++) {
    hoop.add(cylinderBetween(pts[i], inner[(i + 1) % 9], 0.0011, web, 4));
    hoop.add(cylinderBetween(inner[i], inner[(i + 1) % 9], 0.0011, web, 4));
    hoop.add(cylinderBetween(inner[i], inner2[(i + 1) % 9], 0.0011, web, 4));
  }
  hoop.add(mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#2fa3a0', roughness: 0.2, clearcoat: 1 }), 0, cy, 0.002));
  hoop.add(cylinderBetween(new THREE.Vector3(0, cy + R, 0), new THREE.Vector3(0, 0.0, 0), 0.0015, web, 4));
  g.add(mergeStatic(hoop));
  const featherMat = new THREE.MeshStandardMaterial({ map: featherTexture('#f2ece2', '#8b6a4a'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
  [-0.09, 0, 0.09].forEach((x, i) => {
    const strand = new THREE.Group();
    const len = 0.12 + i * 0.03 + (i === 1 ? 0.05 : 0);
    strand.add(cylinderBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -len, 0), 0.0012, web, 4));
    strand.add(mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshPhysicalMaterial({ color: i === 1 ? '#c2552e' : '#2fa3a0', roughness: 0.25, clearcoat: 1 }), 0, -len * 0.5, 0));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.2), featherMat);
    f.position.y = -len - 0.09;
    f.castShadow = true;
    strand.add(f);
    strand.position.set(x, cy - Math.sqrt(Math.max(0, R * R - x * x)), 0);
    strand.userData.sway = true;
    g.add(strand);
  });
  g.rotation.y = Math.PI / 2;
  return g;
}
