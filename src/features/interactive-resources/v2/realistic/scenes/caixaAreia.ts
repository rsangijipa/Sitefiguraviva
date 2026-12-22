import * as THREE from 'three';
import { nextFrame, type View } from '../core/engine';
import { fabricSampler, makeTexSet, pbrMaterial, physicalMaterial, plasterSampler, sandSampler, woodSampler } from '../core/pbr';
import { createDust, createSky, leafTexture, skyParams } from '../core/effects';
import { boxUV, canvasTexture, cylinderBetween, lathe, mergeStatic, mesh, planeUV, rbox, taperedTube } from '../core/model';
import { hash, rng } from '../core/noise';
import type { RealisticState, SceneBuilder, ScenePiece } from '../types';
import { CATALOG, KINDS, labelOf, makeBuilders, renderThumbnails, seedOf, type CatalogItem, type Paint } from './areiaMiniaturas';
import { contactShadow } from './santuarioDecor';

/**
 * SALA DA CAIXA DE AREIA — caixa de areia terapêutica com miniaturas.
 * A areia é um campo de alturas moldável: moldar, cavar (a areia retirada se acumula em volta),
 * traçar sulcos com o dedo, molhar e alisar. Cavando fundo aparece o azul da caixa.
 * Experimentos fenomenológicos (Gestalt): ver a cena do lugar de uma figura e dar voz a ela.
 * O app só registra o que é observável; o significado pertence a quem cria.
 */

const TABLE_Y = 0.76;
const TRAY_W = 0.72;
const TRAY_D = 0.5;
const BOTTOM_Y = TABLE_Y + 0.016;
const SAND_BASE = 0.045;
const SAND_MAX = 0.078;
const SAND_TOOLS = ['Moldar areia', 'Cavar', 'Traçar', 'Molhar', 'Alisar'];
const ROOM = { w: 5, d: 4.4, h: 2.8 };
const FACES_X = ['Animal', 'Cavalo', 'Leão', 'Dragão', 'Carro', 'Barco'];

export const buildCaixaAreia: SceneBuilder = async (host) => {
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
  await step(0.06, 'Peneirando a areia fina');
  const sandSet = makeTexSet({ size: engine.texSize, aniso, normalStrength: 3.4, sample: sandSampler('#dcc497', 5) });
  await step(0.18, 'Envernizando a madeira da caixa e da mesa');
  const trayWoodSet = makeTexSet({ size: S, aniso, normalStrength: 1.2, sample: woodSampler({ light: '#c99a64', dark: '#8a5a32', gloss: 0.7, seed: 51 }) });
  const tableSet = makeTexSet({ size: S, aniso, normalStrength: 1.4, sample: woodSampler({ light: '#8a5a36', dark: '#4a2c18', gloss: 0.6, seed: 53 }) });
  const floorSet = makeTexSet({ size: S, aniso, normalStrength: 2, sample: woodSampler({ light: '#b08560', dark: '#6a4630', planks: 8, gloss: 0.45, seed: 57 }) });
  floorSet.map.repeat.set(1 / 2.4, 1 / 1.2);
  floorSet.normalMap.repeat.copy(floorSet.map.repeat);
  floorSet.roughnessMap.repeat.copy(floorSet.map.repeat);
  await step(0.3, 'Pintando as paredes e tecendo o tapete');
  const plasterSet = makeTexSet({ size: S, aniso, normalStrength: 1.2, sample: plasterSampler('#e7dccb', 61, 0.8) });
  const rugSet = makeTexSet({ size: Math.min(256, S), aniso, normalStrength: 2, sample: fabricSampler('#8e6b52', 7, 80) });
  const blueSet = makeTexSet({ size: Math.min(256, S), aniso, normalStrength: 0.6, sample: woodSampler({ light: '#3f7fb8', dark: '#2a5d92', gloss: 0.4, seed: 59 }) });

  /* ------------------------------- materiais ------------------------------- */
  const trayWood = physicalMaterial(trayWoodSet, { clearcoat: 0.7, clearcoatRoughness: 0.12 }, 0.6);
  const tableWood = physicalMaterial(tableSet, { clearcoat: 0.4, clearcoatRoughness: 0.2 }, 0.8);
  const floorMat = hi ? physicalMaterial(floorSet, { clearcoat: 0.25, clearcoatRoughness: 0.3 }, 1) : pbrMaterial(floorSet, {}, 1);
  const plaster = pbrMaterial(plasterSet, {}, 1);
  const rug = pbrMaterial(rugSet, {}, 1.2);
  const blue = pbrMaterial(blueSet, {}, 0.5);
  const sandMat = pbrMaterial(sandSet, {}, 1.25);
  // areia: umidade por vértice (escurece e dá brilho) + grãos de quartzo que cintilam com o olhar
  sandMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aWet;\nvarying float vWet;\nvarying vec3 vSandW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSandW = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWet = aWet;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWet;\nvarying vec3 vSandW;\nfloat sparkHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.46, vWet);\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.95, 1.02), vWet);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.26, vWet * 0.85);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), vWet * 0.7));')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         {
           vec2 cell = floor(vSandW.xz * 1400.0);
           float h = sparkHash(cell);
           vec3 V = normalize(cameraPosition - vSandW);
           float tw = fract(h * 91.7 + dot(V, vec3(23.1, 17.7, 29.3)));
           float spark = step(0.9955, h) * pow(tw, 14.0) * (1.0 - vWet);
           totalEmissiveRadiance += vec3(1.0, 0.94, 0.82) * spark * 2.2;
         }`,
      );
  };

  /* ------------------------------------ sala ------------------------------------ */
  await step(0.4, 'Arrumando a sala de atendimento');
  const room = new THREE.Group();
  const floor = new THREE.Mesh(planeUV(ROOM.w, ROOM.d, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);
  const ceiling = new THREE.Mesh(planeUV(ROOM.w, ROOM.d, 1), new THREE.MeshStandardMaterial({ color: '#efe7da', roughness: 0.95 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM.h;
  room.add(ceiling);
  const wT = 0.14;
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => room.add(mesh(boxUV(w, h, d, 1.2), plaster, x, y, z));
  wall(ROOM.w + wT * 2, ROOM.h, wT, 0, ROOM.h / 2, -ROOM.d / 2 - wT / 2);
  wall(ROOM.w + wT * 2, ROOM.h, wT, 0, ROOM.h / 2, ROOM.d / 2 + wT / 2);
  wall(wT, ROOM.h, ROOM.d, ROOM.w / 2 + wT / 2, ROOM.h / 2, 0);
  const win = { z0: -0.65, z1: 1.05, y0: 0.85, y1: 2.3 };
  const lx = -ROOM.w / 2 - wT / 2;
  wall(wT, win.y0, ROOM.d, lx, win.y0 / 2, 0);
  wall(wT, ROOM.h - win.y1, ROOM.d, lx, (ROOM.h + win.y1) / 2, 0);
  wall(wT, win.y1 - win.y0, win.z0 + ROOM.d / 2, lx, (win.y0 + win.y1) / 2, (-ROOM.d / 2 + win.z0) / 2);
  wall(wT, win.y1 - win.y0, ROOM.d / 2 - win.z1, lx, (win.y0 + win.y1) / 2, (win.z1 + ROOM.d / 2) / 2);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.5 });
  const fx = -ROOM.w / 2 + 0.01;
  room.add(mesh(boxUV(0.2, 0.04, win.z1 - win.z0 + 0.12, 0.5), frameMat, fx + 0.03, win.y0 - 0.02, (win.z0 + win.z1) / 2));
  room.add(mesh(boxUV(0.06, 0.05, win.z1 - win.z0, 0.5), frameMat, fx, win.y1 - 0.025, (win.z0 + win.z1) / 2));
  room.add(mesh(boxUV(0.06, win.y1 - win.y0, 0.05, 0.5), frameMat, fx, (win.y0 + win.y1) / 2, win.z0 + 0.025));
  room.add(mesh(boxUV(0.06, win.y1 - win.y0, 0.05, 0.5), frameMat, fx, (win.y0 + win.y1) / 2, win.z1 - 0.025));
  room.add(mesh(boxUV(0.05, win.y1 - win.y0, 0.04, 0.5), frameMat, fx, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2));
  room.add(mesh(boxUV(0.05, 0.04, win.z1 - win.z0, 0.5), frameMat, fx, (win.y0 + win.y1) / 2 + 0.1, (win.z0 + win.z1) / 2));
  for (const [w, d, x, z] of [[ROOM.w, 0.02, 0, -ROOM.d / 2 + 0.01], [ROOM.w, 0.02, 0, ROOM.d / 2 - 0.01], [0.02, ROOM.d, ROOM.w / 2 - 0.01, 0]] as [number, number, number, number][]) {
    room.add(mesh(boxUV(w, 0.09, d, 0.5), frameMat, x, 0.045, z));
  }
  room.add(mesh(rbox(2.2, 0.012, 1.6, 0.006, 2), rug, 0, 0.006, 0.05));
  scene.add(mergeStatic(room));

  // vista da janela: céu, gramado e arbustos
  const sky = createSky(200);
  sky.set(skyParams({ top: '#5f97d8', horizon: '#e8eef2', bottom: '#7f8f66', sun: '#fff4dc', sunDir: [-6, 4.6, 1.4], sunSize: 0.03, clouds: 0.4, cloudColor: '#ffffff' }));
  scene.add(sky.object);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#6d8a45', roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(-42, -0.05, 0);
  scene.add(lawn);
  const bush = new THREE.MeshStandardMaterial({ color: '#4d6e34', roughness: 1 });
  const br = rng(4);
  const outside = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const x = -6 - br() * 12;
    const z = -6 + br() * 13;
    const s = 0.8 + br() * 1.6;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), bush);
    b.position.set(x, s * 0.9 + (x < -12 ? 1.2 : 0), z);
    b.scale.y = 1.2;
    outside.add(b);
    if (x < -10) outside.add(cylinderBetween(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, s, z), 0.12, new THREE.MeshStandardMaterial({ color: '#5a4636' }), 6));
  }
  scene.add(mergeStatic(outside, false, false));

  /* ------------------------------ mesa e caixa -------------------------------- */
  await step(0.5, 'Montando a mesa e a caixa de areia');
  const table = new THREE.Group();
  table.add(mesh(rbox(1.34, 0.04, 0.88, 0.012, 3), tableWood, 0, TABLE_Y - 0.02, 0));
  table.add(mesh(boxUV(1.2, 0.08, 0.03, 0.6), tableWood, 0, TABLE_Y - 0.08, 0.38));
  table.add(mesh(boxUV(1.2, 0.08, 0.03, 0.6), tableWood, 0, TABLE_Y - 0.08, -0.38));
  for (const sx of [-0.6, 0.6]) for (const sz of [-0.37, 0.37]) table.add(mesh(boxUV(0.05, TABLE_Y - 0.04, 0.05, 0.6), tableWood, sx, (TABLE_Y - 0.04) / 2, sz));
  scene.add(mergeStatic(table));

  const tray = new THREE.Group();
  const OW = TRAY_W + 0.06;
  const OD = TRAY_D + 0.06;
  const wallH = 0.09;
  tray.add(mesh(rbox(OW, 0.016, OD, 0.004), trayWood, 0, TABLE_Y + 0.008, 0));
  tray.add(mesh(rbox(OW, wallH, 0.03, 0.006), trayWood, 0, TABLE_Y + wallH / 2, -OD / 2 + 0.015));
  tray.add(mesh(rbox(OW, wallH, 0.03, 0.006), trayWood, 0, TABLE_Y + wallH / 2, OD / 2 - 0.015));
  tray.add(mesh(rbox(0.03, wallH, OD - 0.06, 0.006), trayWood, -OW / 2 + 0.015, TABLE_Y + wallH / 2, 0));
  tray.add(mesh(rbox(0.03, wallH, OD - 0.06, 0.006), trayWood, OW / 2 - 0.015, TABLE_Y + wallH / 2, 0));
  const bottom = new THREE.Mesh(planeUV(TRAY_W, TRAY_D, 0.3), blue);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = BOTTOM_Y + 0.0015;
  bottom.receiveShadow = true;
  tray.add(bottom);
  const innerH = wallH - 0.016;
  for (const [w, x, z, ry] of [[TRAY_W, 0, -TRAY_D / 2 + 0.0005, 0], [TRAY_W, 0, TRAY_D / 2 - 0.0005, Math.PI], [TRAY_D, -TRAY_W / 2 + 0.0005, 0, Math.PI / 2], [TRAY_D, TRAY_W / 2 - 0.0005, 0, -Math.PI / 2]] as [number, number, number, number][]) {
    const p = new THREE.Mesh(planeUV(w, innerH, 0.3), blue);
    p.position.set(x, BOTTOM_Y + innerH / 2, z);
    p.rotation.y = ry;
    p.receiveShadow = true;
    tray.add(p);
  }
  scene.add(mergeStatic(tray));

  /* ------------------------------ areia moldável ------------------------------ */
  const NX = lo ? 109 : hi ? 181 : 145;
  const NZ = Math.round((NX - 1) * (TRAY_D / TRAY_W)) + 1;
  const dx = TRAY_W / (NX - 1);
  const dz = TRAY_D / (NZ - 1);
  const H = new Float32Array(NX * NZ);
  const WET = new Float32Array(NX * NZ);
  const initialSand = () => {
    for (let iz = 0; iz < NZ; iz++)
      for (let ix = 0; ix < NX; ix++) {
        const x = ix / (NX - 1);
        const z = iz / (NZ - 1);
        const edge = Math.min(x, 1 - x, z, 1 - z);
        H[iz * NX + ix] = SAND_BASE + (hash(ix >> 3, iz >> 3, 3) - 0.5) * 0.0015 + Math.sin(x * 7 + z * 3) * 0.0012 + Math.sin(x * 37 + z * 11) * 0.0003 + Math.max(0, 0.05 - edge) * 0.04;
      }
    WET.fill(0);
  };
  const sandGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(NX * NZ * 3);
  const suv = new Float32Array(NX * NZ * 2);
  for (let iz = 0; iz < NZ; iz++)
    for (let ix = 0; ix < NX; ix++) {
      const i = iz * NX + ix;
      sp[i * 3] = -TRAY_W / 2 + ix * dx;
      sp[i * 3 + 2] = -TRAY_D / 2 + iz * dz;
      suv[i * 2] = (ix * dx) / 0.12;
      suv[i * 2 + 1] = (iz * dz) / 0.12;
    }
  const sidx: number[] = [];
  for (let iz = 0; iz < NZ - 1; iz++)
    for (let ix = 0; ix < NX - 1; ix++) {
      const a = iz * NX + ix;
      sidx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1);
    }
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sandGeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2));
  sandGeo.setAttribute('aWet', new THREE.BufferAttribute(WET, 1));
  const NRM = new Float32Array(NX * NZ * 3);
  sandGeo.setAttribute('normal', new THREE.BufferAttribute(NRM, 3));
  sandGeo.setIndex(sidx);
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.receiveShadow = true;
  sand.castShadow = true;
  scene.add(sand);
  // região alterada pelos pincéis: só ela é recalculada (posição e normal), mantendo o arraste fluido
  const dirty = { x0: 0, x1: NX - 1, z0: 0, z1: NZ - 1, any: true };
  const markDirty = (x0: number, x1: number, z0: number, z1: number) => {
    if (!dirty.any) {
      Object.assign(dirty, { x0, x1, z0, z1, any: true });
      return;
    }
    dirty.x0 = Math.min(dirty.x0, x0);
    dirty.x1 = Math.max(dirty.x1, x1);
    dirty.z0 = Math.min(dirty.z0, z0);
    dirty.z1 = Math.max(dirty.z1, z1);
  };
  const writeSand = (full = false) => {
    if (full) markDirty(0, NX - 1, 0, NZ - 1);
    if (!dirty.any) return;
    const x0 = Math.max(0, dirty.x0 - 1);
    const x1 = Math.min(NX - 1, dirty.x1 + 1);
    const z0 = Math.max(0, dirty.z0 - 1);
    const z1 = Math.min(NZ - 1, dirty.z1 + 1);
    for (let iz = z0; iz <= z1; iz++)
      for (let ix = x0; ix <= x1; ix++) {
        const i = iz * NX + ix;
        sp[i * 3 + 1] = BOTTOM_Y + H[i];
        const hl = H[iz * NX + Math.max(0, ix - 1)];
        const hr = H[iz * NX + Math.min(NX - 1, ix + 1)];
        const hd = H[Math.max(0, iz - 1) * NX + ix];
        const hu = H[Math.min(NZ - 1, iz + 1) * NX + ix];
        const nx = (hl - hr) / (2 * dx);
        const nz = (hd - hu) / (2 * dz);
        const inv = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
        NRM[i * 3] = nx * inv;
        NRM[i * 3 + 1] = inv;
        NRM[i * 3 + 2] = nz * inv;
      }
    sandGeo.attributes.position.needsUpdate = true;
    sandGeo.attributes.normal.needsUpdate = true;
    sandGeo.attributes.aWet.needsUpdate = true;
    dirty.any = false;
    if (full) sandGeo.computeBoundingSphere();
  };
  const sandHeight = (x: number, z: number) => {
    const fxg = THREE.MathUtils.clamp((x + TRAY_W / 2) / dx, 0, NX - 1.001);
    const fzg = THREE.MathUtils.clamp((z + TRAY_D / 2) / dz, 0, NZ - 1.001);
    const ix = Math.floor(fxg);
    const iz = Math.floor(fzg);
    const tx = fxg - ix;
    const tz = fzg - iz;
    const a = H[iz * NX + ix];
    const b = H[iz * NX + ix + 1];
    const c = H[(iz + 1) * NX + ix];
    const d = H[(iz + 1) * NX + ix + 1];
    return BOTTOM_Y + (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  };
  const toB64 = (bytes: Uint8Array) => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  };
  const fromB64 = (str: string) => {
    const bin = atob(str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };
  const encodeSand = () => {
    const u = new Uint16Array(H.length);
    for (let i = 0; i < H.length; i++) u[i] = Math.round(H[i] * 1e5);
    const w = new Uint8Array(WET.length);
    for (let i = 0; i < WET.length; i++) w[i] = Math.round(WET[i] * 255);
    return `${NX}x${NZ}:${toB64(new Uint8Array(u.buffer))}:${toB64(w)}`;
  };
  const decodeSand = (str: string) => {
    const [dims, hData, wData] = str.split(':');
    if (dims !== `${NX}x${NZ}` || !hData) return false;
    try {
      const u = new Uint16Array(fromB64(hData).buffer);
      if (u.length !== H.length) return false;
      for (let i = 0; i < H.length; i++) H[i] = u[i] / 1e5;
      WET.fill(0);
      if (wData) {
        const w = fromB64(wData);
        if (w.length === WET.length) for (let i = 0; i < WET.length; i++) WET[i] = w[i] / 255;
      }
      return true;
    } catch {
      return false;
    }
  };
  let lastSand = host.getState().sand;
  if (!lastSand || !decodeSand(lastSand)) initialSand();
  writeSand(true);

  /** Pincéis de areia — cada gesto imita o comportamento físico da areia real. */
  const forCells = (x: number, z: number, R: number, fn: (i: number, d2: number, ix: number, iz: number) => void) => {
    const x0 = Math.max(0, Math.floor((x - R + TRAY_W / 2) / dx));
    const x1 = Math.min(NX - 1, Math.ceil((x + R + TRAY_W / 2) / dx));
    const z0 = Math.max(0, Math.floor((z - R + TRAY_D / 2) / dz));
    const z1 = Math.min(NZ - 1, Math.ceil((z + R + TRAY_D / 2) / dz));
    markDirty(x0, x1, z0, z1);
    for (let iz = z0; iz <= z1; iz++)
      for (let ix = x0; ix <= x1; ix++) {
        const px = -TRAY_W / 2 + ix * dx;
        const pz = -TRAY_D / 2 + iz * dz;
        const d2 = ((px - x) ** 2 + (pz - z) ** 2) / (R * R);
        if (d2 <= 1) fn(iz * NX + ix, d2, ix, iz);
      }
  };
  const brush = (x: number, z: number, tool: string, dt: number) => {
    const rate = Math.min(Math.max(dt, 1 / 120), 0.05) * 60;
    const grain = () => (Math.random() - 0.5) * 0.00025;
    if (tool === 'Moldar areia') {
      forCells(x, z, 0.034, (i, d2) => {
        H[i] = Math.min(SAND_MAX, H[i] + (0.0011 * Math.exp(-d2 * 3) + grain() * (1 - d2)) * rate);
      });
    } else if (tool === 'Cavar') {
      // a areia retirada do centro se acumula num anel ao redor (conservação aproximada)
      let removed = 0;
      forCells(x, z, 0.026, (i, d2) => {
        const take = Math.min(H[i], 0.0016 * Math.exp(-d2 * 3) * rate);
        H[i] -= take;
        removed += take;
      });
      let ringW = 0;
      forCells(x, z, 0.05, (_i, d2) => {
        if (d2 > 0.3) ringW += Math.exp(-((Math.sqrt(d2) - 0.75) ** 2) * 18);
      });
      if (ringW > 0)
        forCells(x, z, 0.05, (i, d2) => {
          if (d2 > 0.3) H[i] = Math.min(SAND_MAX, H[i] + (removed * 0.85 * Math.exp(-((Math.sqrt(d2) - 0.75) ** 2) * 18)) / ringW + grain());
        });
    } else if (tool === 'Traçar') {
      // sulco estreito feito com o dedo, com bordas levemente elevadas
      forCells(x, z, 0.014, (i, d2) => {
        const r = Math.sqrt(d2);
        if (r < 0.55) H[i] = Math.max(0, H[i] - 0.0022 * (1 - r / 0.55) * rate);
        else H[i] = Math.min(SAND_MAX, H[i] + 0.0007 * Math.sin(((r - 0.55) / 0.45) * Math.PI) * rate);
      });
    } else if (tool === 'Molhar') {
      forCells(x, z, 0.04, (i, d2) => {
        WET[i] = Math.min(1, WET[i] + 0.08 * Math.exp(-d2 * 2.5) * rate);
        H[i] = Math.max(0, H[i] - 0.00006 * Math.exp(-d2 * 2) * rate);
      });
    } else {
      forCells(x, z, 0.034, (i, d2, ix, iz) => {
        let sum = 0;
        let n = 0;
        for (let oz = -2; oz <= 2; oz++)
          for (let ox = -2; ox <= 2; ox++) {
            const jx = ix + ox;
            const jz = iz + oz;
            if (jx < 0 || jz < 0 || jx >= NX || jz >= NZ) continue;
            sum += H[jz * NX + jx];
            n++;
          }
        H[i] += (sum / n - H[i]) * Math.min(1, 0.35 * Math.exp(-d2 * 3) * rate);
      });
    }
  };
  /** Pequena marca na areia onde uma miniatura é pousada. */
  const imprint = (x: number, z: number) => {
    forCells(x, z, 0.014, (i, d2) => {
      H[i] = Math.max(0, H[i] - 0.0012 * (1 - d2));
    });
    writeSand();
  };

  /* ------------------------------- miniaturas -------------------------------- */
  await step(0.6, 'Organizando a coleção de miniaturas');
  const mats = new Map<string, THREE.Material>();
  const paint: Paint = (color: string, rough = 0.42) => {
    const k = `${color}-${rough}`;
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.45, clearcoatRoughness: 0.35 });
      mats.set(k, m);
    }
    return m;
  };
  const builders = makeBuilders(paint);
  const heightOf = (kind: string) => CATALOG.find((c) => c.kind === kind)?.h ?? 0.04;

  // estante da coleção ao fundo
  const shelf = new THREE.Group();
  const shelfW = 2.4;
  const shelfX = 0.3;
  const shelfZ = -ROOM.d / 2 + 0.2;
  const levels = [0.35, 0.72, 1.09, 1.46, 1.83];
  shelf.add(mesh(boxUV(0.035, 2.05, 0.34, 0.6), tableWood, shelfX - shelfW / 2, 1.02, shelfZ));
  shelf.add(mesh(boxUV(0.035, 2.05, 0.34, 0.6), tableWood, shelfX + shelfW / 2, 1.02, shelfZ));
  shelf.add(mesh(boxUV(0.035, 2.05, 0.34, 0.6), tableWood, shelfX, 1.02, shelfZ));
  shelf.add(mesh(boxUV(shelfW, 2.05, 0.012, 0.6), tableWood, shelfX, 1.02, shelfZ - 0.165));
  for (const y of [0.05, ...levels, 2.04]) shelf.add(mesh(boxUV(shelfW + 0.035, 0.025, 0.34, 0.6), tableWood, shelfX, y, shelfZ));
  scene.add(mergeStatic(shelf));
  const coll = new THREE.Group();
  const cr = rng(31);
  for (const y of [0.05, ...levels]) {
    let x = shelfX - shelfW / 2 + 0.07;
    while (x < shelfX + shelfW / 2 - 0.07) {
      if (Math.abs(x - shelfX) < 0.05) {
        x += 0.07;
        continue;
      }
      const kind = KINDS[Math.floor(cr() * KINDS.length)];
      const g = builders[kind](Math.floor(cr() * 1e6));
      const sc = 1.15 + cr() * 0.3;
      g.scale.setScalar(sc);
      g.position.set(x, y + 0.0125, shelfZ + (cr() - 0.5) * 0.12);
      g.rotation.y = (cr() - 0.5) * 1.2;
      coll.add(g);
      x += 0.07 + cr() * 0.045;
    }
  }
  scene.add(mergeStatic(coll));

  // planta no canto e banqueta
  const plant = new THREE.Group();
  plant.add(mesh(lathe([[0, 0], [0.16, 0], [0.2, 0.36], [0.21, 0.38], [0.19, 0.38], [0, 0.34]], 32), paint('#d8d2c8', 0.6)));
  const plantLeaf = new THREE.MeshStandardMaterial({ map: leafTexture({ palette: ['#3f6b2e', '#4f7f36', '#5e9040'], single: true, size: 256, aspect: 0.55 }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 });
  const pr = rng(9);
  for (let i = 0; i < 14; i++) {
    const a = pr() * Math.PI * 2;
    const h = 0.8 + pr() * 0.6;
    const tip = new THREE.Vector3(Math.cos(a) * 0.35, h, Math.sin(a) * 0.35);
    plant.add(mesh(taperedTube([new THREE.Vector3(0, 0.36, 0), new THREE.Vector3(Math.cos(a) * 0.08, h * 0.6, Math.sin(a) * 0.08), tip], () => 0.008, { radial: 5, segments: 8 }), paint('#4f6b2e', 0.7)));
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.5), plantLeaf);
    leaf.position.copy(tip);
    leaf.lookAt(tip.clone().multiplyScalar(2).setY(h + 0.3));
    leaf.castShadow = true;
    plant.add(leaf);
  }
  plant.position.set(2.0, 0, -1.75);
  scene.add(plant);
  const stool = new THREE.Group();
  stool.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 32), tableWood, 0, 0.46, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    stool.add(cylinderBetween(new THREE.Vector3(Math.cos(a) * 0.1, 0.45, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17), 0.016, tableWood, 8));
  }
  stool.position.set(0.15, 0, 0.95);
  scene.add(mergeStatic(stool));
  // sombras de contato (ancoram mesa, estante, planta e banqueta no chão)
  for (const [x, z, w, d, o] of [
    [0, 0, 1.55, 1.1, 0.4],
    [shelfX, shelfZ, 2.6, 0.5, 0.45],
    [2.0, -1.75, 0.6, 0.6, 0.5],
    [0.15, 0.95, 0.5, 0.5, 0.35],
  ] as [number, number, number, number, number][]) {
    const c = contactShadow(w, d, o * (hi ? 0.6 : 1));
    c.position.set(x, 0.013, z);
    scene.add(c);
  }
  const trayShadow = contactShadow(0.95, 0.72, 0.5);
  trayShadow.position.set(0, TABLE_Y + 0.0012, 0);
  scene.add(trayShadow);

  /* ---------------------------------- luzes ---------------------------------- */
  await step(0.72, 'Deixando entrar a luz da janela');
  const hemi = new THREE.HemisphereLight('#eef3fa', '#a08870', 0.85);
  scene.add(hemi);
  const sun = new THREE.SpotLight('#fff1da', 3.6, 0, 0.36, 0.6, 0);
  sun.position.set(-6.2, 4.4, 1.5);
  sun.target.position.set(0, TABLE_Y, 0.05);
  engine.configureShadow(sun, 2048, 1.6);
  sun.shadow.camera.near = 3;
  sun.shadow.camera.far = 12;
  sun.shadow.bias = -0.00008;
  sun.shadow.normalBias = 0.002;
  sun.shadow.focus = 0.9;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#dce8f6', 0.9);
  fill.position.set(-4, 2.5, 0.4);
  scene.add(fill);
  const lamp = new THREE.PointLight('#ffcf9a', 0.35, 4, 2);
  lamp.position.set(1.6, 2.2, 1.2);
  scene.add(lamp);
  const dust = createDust({
    count: lo ? 300 : 1100,
    min: new THREE.Vector3(-2.4, 0.4, -2),
    max: new THREE.Vector3(1.2, 2.5, 2),
    size: 5,
    color: '#fff3dc',
    beams: [{ origin: new THREE.Vector3(-2.5, 1.6, 0.2), dir: new THREE.Vector3(6.2, -3.6, -1.45).normalize(), length: 4, radius: 0.75 }],
  });
  scene.add(dust.object);
  const envScene = new THREE.Scene();
  const envRoom = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, ROOM.h, ROOM.d), new THREE.MeshBasicMaterial({ color: '#7a7068', side: THREE.BackSide }));
  envRoom.position.y = ROOM.h / 2;
  const envWin = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.45), new THREE.MeshBasicMaterial({ color: new THREE.Color('#e8f0ff').multiplyScalar(5) }));
  envWin.position.set(-ROOM.w / 2 + 0.05, 1.55, 0.2);
  envWin.rotation.y = Math.PI / 2;
  envScene.add(envRoom, envWin);
  scene.environment = engine.envFrom(envScene, 0.04);
  scene.environmentIntensity = 0.85;
  scene.fog = new THREE.FogExp2('#dfe8ef', 0.012);
  engine.renderer.toneMappingExposure = 1.0;
  engine.grade.uniforms.uLift.value.set(0.004, 0.004, 0.008);
  engine.grade.uniforms.uGain.value.set(1.02, 1.0, 0.98);
  audio.layer('room', 0.5);
  audio.layer('birds', 0.25);

  // imagens da coleção (renderizadas a partir dos próprios modelos 3D)
  await step(0.86, 'Fotografando as miniaturas da coleção');
  const thumbs = renderThumbnails(engine.renderer, builders, scene.environment);
  const catalog: CatalogItem[] = CATALOG.map((c) => ({ ...c, thumb: thumbs[c.kind] }));

  /* --------------------------- peças na caixa (estado) ------------------------- */
  const piecesGroup = new THREE.Group();
  scene.add(piecesGroup);
  const objs = new Map<string, THREE.Group>();
  const voiceSprites = new Map<string, THREE.Sprite>();
  const voiceSprite = (text: string) => {
    const tex = canvasTexture(512, 160, (ctx) => {
      ctx.clearRect(0, 0, 512, 160);
      ctx.fillStyle = 'rgba(255,250,240,0.94)';
      ctx.strokeStyle = 'rgba(120,90,60,0.5)';
      ctx.lineWidth = 3;
      const r = 26;
      ctx.beginPath();
      ctx.moveTo(r + 4, 4);
      ctx.arcTo(508, 4, 508, 124, r);
      ctx.arcTo(508, 124, 4, 124, r);
      ctx.lineTo(280, 124);
      ctx.lineTo(256, 154);
      ctx.lineTo(232, 124);
      ctx.arcTo(4, 124, 4, 4, r);
      ctx.arcTo(4, 4, 508, 4, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3a2c22';
      ctx.font = 'italic 40px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const t = text.length > 34 ? text.slice(0, 33) + '…' : text;
      ctx.fillText(`“${t}”`, 256, 66);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, fog: false }));
    s.scale.set(0.16, 0.05, 1);
    s.userData.noAO = true;
    return s;
  };
  const placeObj = (p: ScenePiece) => {
    let g = objs.get(p.id);
    if (!g || g.userData.kind !== p.kind) {
      if (g) piecesGroup.remove(g);
      g = builders[p.kind]?.(seedOf(p.id)) ?? builders.Pedra(1);
      g.userData.kind = p.kind;
      g.userData.pieceId = p.id;
      objs.set(p.id, g);
      piecesGroup.add(g);
    }
    const surface = sandHeight(p.x, p.z) - 0.002;
    g.position.set(p.x, p.y !== undefined ? Math.min(p.y, surface) : surface, p.z);
    g.rotation.y = p.rot ?? 0;
    // fala da figura (experimento "dar voz")
    const old = voiceSprites.get(p.id);
    if (old && old.userData.text !== p.voice) {
      old.removeFromParent();
      (old.material as THREE.SpriteMaterial).map?.dispose();
      voiceSprites.delete(p.id);
    }
    if (p.voice && !voiceSprites.get(p.id)) {
      const s = voiceSprite(p.voice);
      s.userData.text = p.voice;
      voiceSprites.set(p.id, s);
      scene.add(s);
    }
    const vs = voiceSprites.get(p.id);
    if (vs) vs.position.set(p.x, g.position.y + heightOf(p.kind) + 0.04, p.z);
  };
  const syncPieces = (list: ScenePiece[]) => {
    const ids = new Set(list.map((p) => p.id));
    objs.forEach((g, id) => {
      if (!ids.has(id)) {
        piecesGroup.remove(g);
        objs.delete(id);
        const vs = voiceSprites.get(id);
        if (vs) {
          vs.removeFromParent();
          voiceSprites.delete(id);
        }
        if (selected === id) select(null);
      }
    });
    list.forEach(placeObj);
    engine.refreshShadows();
  };

  /* ----------------------------- seleção e medidas ----------------------------- */
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.026, 0.031, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(2), transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.userData.noAO = true;
  scene.add(ring);
  let selected: string | null = null;
  const pieceInfo = (id: string) => host.getState().pieces.find((p) => p.id === id);
  const select = (id: string | null) => {
    selected = id;
    ring.visible = !!id;
    const p = id ? pieceInfo(id) : null;
    host.select?.(p ? { id: p.id, kind: p.kind, label: labelOf(p.kind), voice: p.voice } : null);
  };

  /** Medidas observáveis (nível A): áreas moldadas/molhadas e quanto cada peça está sob a areia. */
  const measure = (pieces: ScenePiece[]) => {
    let moved = 0;
    let wet = 0;
    let blueCells = 0;
    for (let iz = 0; iz < NZ; iz++)
      for (let ix = 0; ix < NX; ix++) {
        const i = iz * NX + ix;
        const x = ix / (NX - 1);
        const z = iz / (NZ - 1);
        const edge = Math.min(x, 1 - x, z, 1 - z);
        const base = SAND_BASE + Math.max(0, 0.05 - edge) * 0.04;
        if (Math.abs(H[i] - base) > 0.004) moved++;
        if (WET[i] > 0.25) wet++;
        if (H[i] < 0.002) blueCells++;
      }
    const n = NX * NZ;
    const buried = pieces.map((p) => {
      const g = objs.get(p.id);
      if (!g) return p;
      const cover = sandHeight(p.x, p.z) - (g.position.y + 0.002);
      const frac = THREE.MathUtils.clamp(cover / heightOf(p.kind), 0, 1);
      return { ...p, y: g.position.y, buried: Math.round(frac * 100) / 100 };
    });
    return { moved: moved / n, wet: wet / n, blue: blueCells / n, pieces: buried };
  };
  const persistSand = () => {
    lastSand = encodeSand();
    const value = lastSand;
    host.setState((s) => {
      const m = measure(s.pieces);
      return {
        ...s,
        sand: value,
        pieces: m.pieces,
        flags: { ...s.flags, moldado: Math.round(m.moved * 100) / 100, molhado: Math.round(m.wet * 100) / 100, azul: Math.round(m.blue * 100) / 100 },
      };
    });
  };
  syncPieces(host.getState().pieces);

  /* --------------------------------- interação --------------------------------- */
  const sandHit = (e: PointerEvent) => {
    const h = engine.pick(e.clientX, e.clientY, [sand], false)[0];
    if (!h) return null;
    return {
      x: THREE.MathUtils.clamp(h.point.x, -TRAY_W / 2 + 0.02, TRAY_W / 2 - 0.02),
      z: THREE.MathUtils.clamp(h.point.z, -TRAY_D / 2 + 0.02, TRAY_D / 2 - 0.02),
    };
  };
  const pieceHit = (e: PointerEvent): THREE.Group | null => {
    const h = engine.pick(e.clientX, e.clientY, [piecesGroup], true)[0];
    let o: THREE.Object3D | null = h?.object ?? null;
    while (o && !o.userData.pieceId) o = o.parent;
    return (o as THREE.Group) ?? null;
  };
  const updatePiece = (id: string, patch: Partial<ScenePiece>) =>
    host.setState((s) => ({ ...s, pieces: s.pieces.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  let drag: { mode: 'move'; id: string; group: THREE.Group; moved: boolean } | { mode: 'sculpt'; last: number; lx: number; lz: number } | null = null;
  let sculpted = false;

  const views: View[] = [
    { label: 'Mesa', position: [0.62, 1.3, 0.98], target: [0, 0.8, 0] },
    { label: 'De cima', position: [0.001, 1.78, 0.03], target: [0, 0.79, 0] },
    { label: 'Rente à areia', position: [0.46, 0.9, 0.4], target: [-0.06, 0.83, -0.06] },
    { label: 'Estante de miniaturas', position: [0.55, 1.3, 0.1], target: [0.3, 1.1, -2.0] },
    { label: 'Sala', position: [1.95, 1.72, 1.95], target: [-0.25, 0.92, -0.5] },
  ];
  const limits = () => {
    engine.controls.minDistance = 0.22;
    engine.controls.maxDistance = 3.6;
    engine.controls.maxPolarAngle = Math.PI * 0.5;
    engine.controls.enableZoom = true;
    engine.camera.near = 0.01;
    engine.camera.updateProjectionMatrix();
  };
  limits();
  engine.setView(views[0], false);

  // "ver do lugar da figura": câmera na altura dos olhos da miniatura, olhando para onde ela olha
  let figureView: { id: string; prev: View } | null = null;
  const enterFigureView = (id: string) => {
    const g = objs.get(id);
    const p = pieceInfo(id);
    if (!g || !p) return;
    const rot = g.rotation.y;
    const dir = FACES_X.includes(p.kind) ? new THREE.Vector3(Math.cos(rot), 0, -Math.sin(rot)) : new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
    const eye = new THREE.Vector3(p.x, g.position.y + heightOf(p.kind) * 0.86 + 0.004, p.z).addScaledVector(dir, 0.006);
    const prev: View = {
      label: 'anterior',
      position: engine.camera.position.toArray() as [number, number, number],
      target: engine.controls.target.toArray() as [number, number, number],
    };
    figureView = { id, prev };
    g.visible = false;
    voiceSprites.get(id)?.removeFromParent();
    engine.controls.minDistance = 0.0005;
    engine.controls.maxDistance = 0.002;
    engine.controls.enableZoom = false;
    engine.controls.maxPolarAngle = Math.PI * 0.62;
    engine.camera.near = 0.002;
    engine.camera.updateProjectionMatrix();
    const target = eye.clone().addScaledVector(dir, 0.0015).add(new THREE.Vector3(0, -0.0002, 0));
    engine.setView({ label: 'figura', position: eye.toArray() as [number, number, number], target: target.toArray() as [number, number, number] });
  };
  const exitFigureView = () => {
    if (!figureView) return;
    const g = objs.get(figureView.id);
    if (g) g.visible = true;
    const vs = voiceSprites.get(figureView.id);
    if (vs) scene.add(vs);
    limits();
    engine.setView(figureView.prev);
    figureView = null;
  };

  let pulse = 0;
  engine.onUpdate((dt, t) => {
    dust.update(t);
    sky.update(t);
    if (selected && !figureView) {
      const g = objs.get(selected);
      if (g) {
        ring.position.set(g.position.x, Math.max(g.position.y, sandHeight(g.position.x, g.position.z)) + 0.0015, g.position.z);
        pulse += dt;
        const s = 1 + Math.sin(pulse * 3) * 0.06;
        ring.scale.setScalar(s * Math.max(1, heightOf(g.userData.kind) * 14));
      }
    }
    ring.visible = !!selected && !figureView;
    if (!figureView) {
      const cp = engine.camera.position;
      cp.x = THREE.MathUtils.clamp(cp.x, -ROOM.w / 2 + 0.15, ROOM.w / 2 - 0.15);
      cp.y = THREE.MathUtils.clamp(cp.y, 0.2, ROOM.h - 0.12);
      cp.z = THREE.MathUtils.clamp(cp.z, -ROOM.d / 2 + 0.15, ROOM.d / 2 - 0.15);
    }
  });

  /** Toque simples: seleciona a peça tocada ou pousa a miniatura escolhida na areia. */
  const handleClick = (e: PointerEvent) => {
    if (figureView) return;
    const tool = host.getTool();
    const g = pieceHit(e);
    if (g) {
      select(g.userData.pieceId);
      audio.tap(1.4);
      return;
    }
    if (!KINDS.includes(tool)) {
      if (selected) select(null);
      return;
    }
    const hit = sandHit(e);
    if (!hit) {
      if (selected) select(null);
      return;
    }
    imprint(hit.x, hit.z);
    const piece: ScenePiece = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind: tool, x: hit.x, z: hit.z, rot: Math.random() * Math.PI * 2 };
    lastSand = encodeSand();
    const sandValue = lastSand;
    host.setState((s: RealisticState) => ({ ...s, sand: sandValue, pieces: [...s.pieces, piece] }));
    audio.tap(1);
    host.message(`Miniatura colocada: ${labelOf(tool).toLowerCase()}.`);
  };

  host.setLoading(1, 'Pronto');
  return {
    views,
    catalog: () => catalog,
    action(name) {
      if (KINDS.includes(name)) return `Toque na areia para colocar: ${labelOf(name).toLowerCase()}. Toque numa miniatura para selecioná-la.`;
      if (name === 'Moldar areia') return 'Arraste sobre a areia para elevá-la em montes e relevos. Passar sobre uma miniatura a cobre de areia.';
      if (name === 'Cavar') return 'Arraste para cavar: a areia retirada se acumula em volta. Mais fundo, aparece o azul da caixa.';
      if (name === 'Traçar') return 'Arraste para desenhar sulcos na areia com a ponta do dedo.';
      if (name === 'Molhar') return 'Arraste para molhar a areia: ela escurece e fica mais firme.';
      if (name === 'Alisar') return 'Arraste para alisar a areia devagar.';
    },
    pieceAction(id, act, value) {
      const p = pieceInfo(id);
      const g = objs.get(id);
      if (!p || !g) return;
      if (act === 'girar') {
        const rot = ((p.rot ?? 0) + Math.PI / 4) % (Math.PI * 2);
        g.rotation.y = rot;
        updatePiece(id, { rot });
        audio.tap(1.3);
        engine.refreshShadows();
        return 'Miniatura girada.';
      }
      if (act === 'retirar') {
        if (figureView?.id === id) exitFigureView();
        host.setState((s) => ({ ...s, pieces: s.pieces.filter((x) => x.id !== id) }));
        select(null);
        audio.tap(0.7);
        return `${labelOf(p.kind)} voltou para a estante.`;
      }
      if (act === 'voz') {
        const text = (value ?? '').trim();
        updatePiece(id, { voice: text || undefined });
        return text ? 'A fala ficou registrada acima da figura.' : 'A fala foi retirada.';
      }
      if (act === 'olhar') {
        enterFigureView(id);
        return 'Você está no lugar desta figura. O que ela vê daqui? Arraste para olhar em volta.';
      }
      if (act === 'sair') {
        exitFigureView();
        return 'De volta à vista da mesa.';
      }
    },
    click: handleClick,
    hover(e) {
      if (figureView) return false;
      if (pieceHit(e)) return true;
      const tool = host.getTool();
      return (KINDS.includes(tool) || SAND_TOOLS.includes(tool)) && !!sandHit(e);
    },
    dragStart(e) {
      if (figureView) return false;
      // com uma ferramenta de areia, arrastar sempre molda (inclusive por cima das peças, cobrindo-as)
      const hit = SAND_TOOLS.includes(host.getTool()) ? sandHit(e) : null;
      if (hit) {
        drag = { mode: 'sculpt', last: performance.now(), lx: hit.x, lz: hit.z };
        sculpted = false;
        return true;
      }
      const g = pieceHit(e);
      if (g) {
        drag = { mode: 'move', id: g.userData.pieceId, group: g, moved: false };
        select(g.userData.pieceId);
        return true;
      }
      return false;
    },
    dragMove(e) {
      if (!drag) return;
      const hit = sandHit(e);
      if (!hit) return;
      if (drag.mode === 'move') {
        drag.moved = true;
        drag.group.position.set(hit.x, sandHeight(hit.x, hit.z) - 0.002, hit.z);
        const vs = voiceSprites.get(drag.id);
        if (vs) vs.position.set(hit.x, drag.group.position.y + heightOf(drag.group.userData.kind) + 0.04, hit.z);
      } else {
        const now = performance.now();
        const tool = host.getTool();
        const dt = (now - drag.last) / 1000;
        // traçados contínuos: interpola entre o último ponto e o atual
        const dist = Math.hypot(hit.x - drag.lx, hit.z - drag.lz);
        const steps = tool === 'Traçar' ? Math.max(1, Math.ceil(dist / 0.003)) : 1;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          brush(drag.lx + (hit.x - drag.lx) * t, drag.lz + (hit.z - drag.lz) * t, tool, tool === 'Traçar' ? 0.016 : dt);
        }
        writeSand();
        drag.last = now;
        drag.lx = hit.x;
        drag.lz = hit.z;
        sculpted = true;
      }
    },
    dragEnd(e) {
      if (!drag) return;
      // toque sem arrastar com uma ferramenta de areia vale como clique (seleciona a peça tocada)
      if (drag.mode === 'sculpt' && !sculpted) {
        drag = null;
        handleClick(e);
        return;
      }
      if (drag.mode === 'move') {
        if (drag.moved) {
          const p = drag.group.position;
          updatePiece(drag.id, { x: p.x, z: p.z, y: p.y, buried: 0 });
          audio.tap(0.8);
        }
      } else if (sculpted) {
        // a areia cobre as peças (enterrar) ou cede sob elas (as peças descem)
        objs.forEach((g) => g.position.setY(Math.min(g.position.y, sandHeight(g.position.x, g.position.z) - 0.002)));
        voiceSprites.forEach((s, id) => {
          const g = objs.get(id);
          if (g) s.position.setY(g.position.y + heightOf(g.userData.kind) + 0.04);
        });
        sandGeo.computeBoundingSphere();
        persistSand();
      }
      engine.refreshShadows();
      drag = null;
    },
    sync(s) {
      if (s.sand !== lastSand) {
        lastSand = s.sand;
        if (!s.sand || !decodeSand(s.sand)) initialSand();
        writeSand(true);
      }
      syncPieces(s.pieces);
      if (selected) {
        const p = s.pieces.find((x) => x.id === selected);
        if (p) host.select?.({ id: p.id, kind: p.kind, label: labelOf(p.kind), voice: p.voice });
      }
    },
  };
};

