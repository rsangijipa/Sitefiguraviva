import * as THREE from 'three';
import { boxUV, capsuleBetween, cylinderBetween, ellipsoid, mesh, rbox, rockGeometry, taperedTube } from '../core/model';
import { rng } from '../core/noise';

/**
 * Coleção de miniaturas da caixa de areia. Vocabulário amplo e diverso (pessoas, animais,
 * natureza, construções, caminhos e fantasia), como recomendam os manuais de sandtray:
 * coleções restritas restringem as possibilidades expressivas. Nenhuma peça tem significado fixo.
 */

export interface CatalogItem {
  kind: string;
  label: string;
  cat: string;
  /** altura aproximada (m) — usada para descrever se a peça está enterrada */
  h: number;
  thumb?: string;
}

export const CATALOG: CatalogItem[] = [
  { kind: 'Pessoa', label: 'Pessoa', cat: 'Pessoas', h: 0.065 },
  { kind: 'Criança', label: 'Criança', cat: 'Pessoas', h: 0.043 },
  { kind: 'Bebê', label: 'Bebê', cat: 'Pessoas', h: 0.014 },
  { kind: 'Animal', label: 'Cão', cat: 'Animais', h: 0.04 },
  { kind: 'Cavalo', label: 'Cavalo', cat: 'Animais', h: 0.06 },
  { kind: 'Leão', label: 'Leão', cat: 'Animais', h: 0.05 },
  { kind: 'Árvore', label: 'Árvore', cat: 'Natureza', h: 0.08 },
  { kind: 'Flor', label: 'Flor', cat: 'Natureza', h: 0.04 },
  { kind: 'Pedra', label: 'Pedra', cat: 'Natureza', h: 0.012 },
  { kind: 'Concha', label: 'Concha', cat: 'Natureza', h: 0.012 },
  { kind: 'Casa', label: 'Casa', cat: 'Construções', h: 0.07 },
  { kind: 'Ponte', label: 'Ponte', cat: 'Construções', h: 0.04 },
  { kind: 'Cerca', label: 'Cerca', cat: 'Construções', h: 0.032 },
  { kind: 'Portão', label: 'Portão', cat: 'Construções', h: 0.045 },
  { kind: 'Barco', label: 'Barco', cat: 'Caminhos', h: 0.06 },
  { kind: 'Carro', label: 'Carro', cat: 'Caminhos', h: 0.022 },
  { kind: 'Dragão', label: 'Dragão', cat: 'Fantasia', h: 0.05 },
  { kind: 'Baú', label: 'Baú do tesouro', cat: 'Fantasia', h: 0.028 },
];
export const KINDS = CATALOG.map((c) => c.kind);
export const labelOf = (kind: string) => CATALOG.find((c) => c.kind === kind)?.label ?? kind;
/** Peças que funcionam como limites/barreiras (medida observável, não interpretação). */
export const BARRIERS = ['Cerca', 'Portão'];
export const PEOPLE = ['Pessoa', 'Criança', 'Bebê'];

export function seedOf(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

export type Paint = (color: string, rough?: number) => THREE.Material;
const SKIN = ['#f1c9a5', '#d9a47c', '#b07a52', '#7a4e32', '#5a3a26'];
const CLOTH = ['#3d6fb4', '#c44b3f', '#e0b23c', '#4c8a5a', '#7a5aa8', '#e7e2d8', '#2e3440', '#d97a4a'];
const HAIR = ['#2a1d14', '#5a3a22', '#c8a060', '#1a1a1a', '#8a8580'];

function shadowAll(g: THREE.Group) {
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return g;
}

function person(seed: number, s: number, paint: Paint) {
  const r = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const g = new THREE.Group();
  const skin = paint(pick(SKIN), 0.5);
  const shirt = paint(pick(CLOTH));
  const pants = paint(pick(CLOTH));
  const hair = paint(pick(HAIR), 0.6);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x * s, y * s, z * s);
  for (const sx of [-0.0045, 0.0045]) {
    g.add(capsuleBetween(V(sx, 0.004, 0), V(sx, 0.027, 0), 0.0042 * s, pants));
    const foot = ellipsoid(0.0035 * s, 0.0022 * s, 0.006 * s, paint('#2a2522', 0.5));
    foot.position.copy(V(sx, 0.002, 0.002));
    g.add(foot);
  }
  g.add(capsuleBetween(V(0, 0.03, 0), V(0, 0.044, 0), 0.0095 * s, shirt));
  for (const sx of [-1, 1]) {
    g.add(capsuleBetween(V(sx * 0.0115, 0.046, 0), V(sx * 0.014, 0.03, 0.002), 0.0032 * s, shirt));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.003 * s, 10, 8), skin);
    hand.position.copy(V(sx * 0.0142, 0.0275, 0.002));
    g.add(hand);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0082 * s, 20, 16), skin);
  head.position.copy(V(0, 0.0605, 0));
  g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0088 * s, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  cap.position.copy(V(0, 0.0615, -0.0006));
  cap.rotation.x = -0.25;
  g.add(cap);
  return shadowAll(g);
}

function house(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const wallC = ['#efe4cf', '#e9d2b4', '#d7e2e8', '#f2dfd8'][Math.floor(r() * 4)];
  const roofC = ['#a8533a', '#7a4a3a', '#4a5a6a'][Math.floor(r() * 3)];
  g.add(mesh(rbox(0.05, 0.04, 0.042, 0.0015), paint(wallC, 0.6), 0, 0.02, 0));
  const sh = new THREE.Shape();
  sh.moveTo(-0.031, 0);
  sh.lineTo(0.031, 0);
  sh.lineTo(0, 0.026);
  sh.closePath();
  const roof = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1 });
  g.add(mesh(roof, paint(roofC, 0.5), 0, 0.04, -0.025));
  g.add(mesh(boxUV(0.011, 0.02, 0.002, 1), paint('#5a3a22', 0.5), 0.008, 0.01, 0.0212));
  for (const x of [-0.014, 0.0145]) g.add(mesh(boxUV(0.009, 0.009, 0.002, 1), paint('#9fc4dc', 0.15), x, 0.026, 0.0212));
  g.add(mesh(boxUV(0.008, 0.016, 0.008, 1), paint('#8a5a42', 0.6), 0.013, 0.058, -0.008));
  return shadowAll(g);
}

function miniTree(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.0032, 0.0045, 0.045, 10), paint('#6a4a32', 0.8), 0, 0.0225, 0));
  if (r() < 0.4) {
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.022 - i * 0.005, 0.03, 10), paint('#2f5a34', 0.7), 0, 0.035 + i * 0.016, 0));
  } else {
    const green = paint(['#4a7a34', '#5f8c3a', '#3c6a2e'][Math.floor(r() * 3)], 0.75);
    for (let i = 0; i < 4; i++) {
      const b = mesh(rockGeometry(0.016 + r() * 0.006, seed + i, 2, 1), green, (r() - 0.5) * 0.02, 0.055 + r() * 0.018, (r() - 0.5) * 0.02);
      g.add(b);
    }
  }
  return shadowAll(g);
}

function bridge(paint: Paint) {
  const g = new THREE.Group();
  const wood = paint('#9a6a40', 0.65);
  const n = 11;
  const arc = (t: number) => new THREE.Vector3((t - 0.5) * 0.13, Math.sin(t * Math.PI) * 0.022 + 0.004, 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = arc(t);
    const plank = mesh(boxUV(0.0105, 0.003, 0.034, 1), wood, p.x, p.y, 0);
    plank.rotation.z = Math.cos(t * Math.PI) * 0.55;
    g.add(plank);
  }
  for (const z of [-0.016, 0.016]) {
    const pts = Array.from({ length: 7 }, (_, i) => arc(i / 6).add(new THREE.Vector3(0, 0.017, z)));
    g.add(mesh(taperedTube(pts, () => 0.0015, { radial: 6, segments: 24 }), wood));
    for (let i = 0; i <= 4; i++) {
      const p = arc(i / 4);
      g.add(cylinderBetween(new THREE.Vector3(p.x, p.y, z), new THREE.Vector3(p.x, p.y + 0.017, z), 0.0013, wood, 6));
    }
  }
  return shadowAll(g);
}

function fence(paint: Paint) {
  const g = new THREE.Group();
  const white = paint('#efe9dd', 0.55);
  for (let i = 0; i < 6; i++) {
    const x = -0.04 + i * 0.016;
    g.add(mesh(boxUV(0.006, 0.026, 0.0025, 1), white, x, 0.013, 0));
    const tip = mesh(new THREE.ConeGeometry(0.0042, 0.006, 4), white, x, 0.029, 0);
    tip.rotation.y = Math.PI / 4;
    g.add(tip);
  }
  for (const y of [0.008, 0.02]) g.add(mesh(boxUV(0.092, 0.003, 0.002, 1), white, 0, y, -0.002));
  return shadowAll(g);
}

function pebble(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const c = ['#8f8c86', '#d9d4ca', '#b8a59a', '#5f6468', '#c9b8a8'][Math.floor(r() * 5)];
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6 });
  void paint;
  const s = 0.01 + r() * 0.01;
  g.add(mesh(rockGeometry(s, seed, 3, 0.55), m, 0, s * 0.45, 0));
  return shadowAll(g);
}

function animal(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const fur = paint(['#8a5a32', '#2a2522', '#d9c8a8', '#b07a42'][Math.floor(r() * 4)], 0.7);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  g.add(capsuleBetween(V(-0.012, 0.022, 0), V(0.012, 0.023, 0), 0.0085, fur));
  for (const [x, z] of [[-0.012, -0.005], [-0.012, 0.005], [0.011, -0.005], [0.011, 0.005]]) {
    g.add(capsuleBetween(V(x, 0.003, z), V(x, 0.018, z), 0.0026, fur));
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 16, 12), fur);
  head.position.set(0.022, 0.032, 0);
  g.add(head);
  const snout = ellipsoid(0.0055, 0.0038, 0.004, fur, 12);
  snout.position.set(0.029, 0.03, 0);
  g.add(snout);
  g.add(mesh(new THREE.SphereGeometry(0.0016, 8, 6), paint('#111111', 0.2), 0.034, 0.031, 0));
  for (const z of [-0.004, 0.004]) {
    const ear = mesh(new THREE.ConeGeometry(0.0025, 0.007, 6), fur, 0.02, 0.0395, z);
    ear.rotation.z = -0.3;
    g.add(ear);
  }
  g.add(mesh(taperedTube([V(-0.019, 0.026, 0), V(-0.026, 0.033, 0), V(-0.03, 0.038, 0.002)], (t) => 0.0022 * (1 - t * 0.6), { radial: 6, segments: 8 }), fur));
  return shadowAll(g);
}

function boat(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const hullC = ['#c44b3f', '#3d6fb4', '#e7e2d8', '#e0b23c'][Math.floor(r() * 4)];
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint(hullC, 0.4));
  hull.scale.set(0.036, 0.013, 0.013);
  hull.position.y = 0.013;
  hull.material.side = THREE.DoubleSide;
  g.add(hull);
  g.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.055, 6), paint('#6a4a32', 0.6), 0, 0.04, 0));
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(0.026, 0);
  sh.lineTo(0, 0.045);
  sh.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.8, side: THREE.DoubleSide }));
  sail.position.set(0.002, 0.018, 0);
  g.add(sail);
  return shadowAll(g);
}

function baby(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const blanket = paint(['#f2d7e0', '#d6e6f2', '#f4ecd2', '#dcefd9'][Math.floor(r() * 4)], 0.7);
  const skin = paint(SKIN[Math.floor(r() * SKIN.length)], 0.5);
  const body = ellipsoid(0.011, 0.0065, 0.017, blanket, 18);
  body.position.set(0, 0.0065, 0.003);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 18, 14), skin);
  head.position.set(0, 0.0075, -0.0145);
  g.add(head);
  const fold = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 8, 20, Math.PI), blanket);
  fold.position.set(0, 0.0072, -0.0085);
  fold.rotation.set(Math.PI / 2, 0, 0);
  g.add(fold);
  return shadowAll(g);
}

function horse(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const coat = paint(['#6b4226', '#3a2a20', '#d8cbb5', '#8a6a4a'][Math.floor(r() * 4)], 0.55);
  const mane = paint('#1e1712', 0.7);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  g.add(capsuleBetween(V(-0.016, 0.034, 0), V(0.015, 0.035, 0), 0.0095, coat));
  for (const [x, z] of [[-0.015, -0.006], [-0.015, 0.006], [0.014, -0.006], [0.014, 0.006]]) {
    g.add(mesh(taperedTube([V(x, 0.03, z), V(x + 0.001, 0.016, z), V(x, 0.002, z)], (t) => 0.0034 - t * 0.0012, { radial: 8, segments: 8 }), coat));
    g.add(mesh(new THREE.CylinderGeometry(0.0026, 0.003, 0.003, 10), mane, x, 0.0015, z));
  }
  g.add(mesh(taperedTube([V(0.018, 0.038, 0), V(0.026, 0.05, 0), V(0.03, 0.058, 0)], (t) => 0.0055 - t * 0.0015, { radial: 10, segments: 10 }), coat));
  const head = ellipsoid(0.0105, 0.0055, 0.005, coat, 16);
  head.position.set(0.036, 0.056, 0);
  head.rotation.z = -0.5;
  g.add(head);
  for (const z of [-0.0025, 0.0025]) g.add(mesh(new THREE.ConeGeometry(0.0016, 0.005, 6), coat, 0.031, 0.064, z));
  g.add(mesh(taperedTube([V(0.017, 0.045, 0), V(0.024, 0.056, 0), V(0.03, 0.062, 0)], () => 0.0022, { radial: 6, segments: 8 }), mane));
  g.add(mesh(taperedTube([V(-0.024, 0.036, 0), V(-0.031, 0.028, 0), V(-0.032, 0.016, 0.002)], (t) => 0.0028 * (1 - t * 0.5), { radial: 6, segments: 8 }), mane));
  return shadowAll(g);
}

function lion(paint: Paint) {
  const g = new THREE.Group();
  const fur = paint('#c9933e', 0.65);
  const mane = paint('#7a4a1e', 0.85);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  g.add(capsuleBetween(V(-0.015, 0.024, 0), V(0.012, 0.025, 0), 0.0105, fur));
  for (const [x, z] of [[-0.014, -0.0065], [-0.014, 0.0065], [0.011, -0.0065], [0.011, 0.0065]]) {
    g.add(capsuleBetween(V(x, 0.003, z), V(x, 0.02, z), 0.0034, fur));
  }
  g.add(mesh(rockGeometry(0.0125, 4, 2, 1), mane, 0.021, 0.032, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0078, 16, 12), fur);
  head.position.set(0.027, 0.032, 0);
  g.add(head);
  const muzzle = ellipsoid(0.0045, 0.0035, 0.0045, paint('#e2b878', 0.6), 12);
  muzzle.position.set(0.033, 0.029, 0);
  g.add(muzzle);
  g.add(mesh(taperedTube([V(-0.024, 0.026, 0), V(-0.032, 0.024, 0.003), V(-0.036, 0.034, 0.004)], () => 0.0016, { radial: 6, segments: 10 }), fur));
  g.add(mesh(new THREE.SphereGeometry(0.0028, 8, 6), mane, -0.036, 0.035, 0.004));
  return shadowAll(g);
}

function flower(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const stem = paint('#4f7a32', 0.6);
  const petalC = paint(['#f2c14e', '#e8556d', '#f4f1ea', '#9b6ad8', '#f08a3c'][Math.floor(r() * 5)], 0.5);
  g.add(mesh(taperedTube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.002, 0.018, 0), new THREE.Vector3(0, 0.034, 0.001)], () => 0.0012, { radial: 6, segments: 8 }), stem));
  const leaf = ellipsoid(0.007, 0.0012, 0.0028, stem, 10);
  leaf.position.set(0.004, 0.012, 0);
  leaf.rotation.z = 0.5;
  g.add(leaf);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const p = ellipsoid(0.0058, 0.0013, 0.0028, petalC, 10);
    p.position.set(Math.cos(a) * 0.0055, 0.035, Math.sin(a) * 0.0055);
    p.rotation.y = -a;
    p.rotation.z = 0.25;
    g.add(p);
  }
  g.add(mesh(new THREE.SphereGeometry(0.003, 10, 8), paint('#6a4a20', 0.7), 0, 0.036, 0));
  return shadowAll(g);
}

function shell(seed: number) {
  const r = rng(seed);
  const g = new THREE.Group();
  const c = ['#f2e2d0', '#e9c8b8', '#f4ead8'][Math.floor(r() * 3)];
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.8, sheen: 0.5, sheenColor: new THREE.Color('#ffd8e0') });
  // concha em leque (vieira): meia esfera achatada com sulcos radiais
  const geo = new THREE.SphereGeometry(0.016, 40, 12, 0, Math.PI, 0, Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const rib = 1 + Math.sin(Math.atan2(z, x) * 22) * 0.04;
    p.setXYZ(i, x * rib, p.getY(i) * 0.35 * rib, z * rib);
  }
  geo.computeVertexNormals();
  const sh = new THREE.Mesh(geo, m);
  sh.position.y = 0.001;
  g.add(sh);
  g.add(mesh(new THREE.BoxGeometry(0.008, 0.002, 0.004), m, 0, 0.001, -0.001));
  return shadowAll(g);
}

function gate(paint: Paint) {
  const g = new THREE.Group();
  const wood = paint('#7a5232', 0.6);
  const iron = paint('#2b2b2b', 0.4);
  for (const x of [-0.03, 0.03]) {
    g.add(mesh(boxUV(0.008, 0.045, 0.008, 1), wood, x, 0.0225, 0));
    g.add(mesh(new THREE.SphereGeometry(0.0045, 10, 8), wood, x, 0.047, 0));
  }
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    for (let i = 0; i < 4; i++) leaf.add(mesh(boxUV(0.0022, 0.03, 0.0022, 1), iron, s * (0.004 + i * 0.0068), 0.019, 0));
    for (const y of [0.007, 0.031]) leaf.add(mesh(boxUV(0.026, 0.0024, 0.0024, 1), iron, s * 0.013, y, 0));
    leaf.position.x = s * -0.026;
    leaf.rotation.y = s * 0.35;
    g.add(leaf);
  }
  return shadowAll(g);
}

function car(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const body = paint(['#c44b3f', '#3d6fb4', '#e0b23c', '#e7e2d8', '#4c8a5a'][Math.floor(r() * 5)], 0.25);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#2a3a4a', roughness: 0.05, clearcoat: 1 });
  const tire = paint('#1a1a1a', 0.8);
  g.add(mesh(rbox(0.05, 0.012, 0.024, 0.004, 3), body, 0, 0.011, 0));
  g.add(mesh(rbox(0.026, 0.01, 0.021, 0.004, 3), glass, -0.003, 0.021, 0));
  g.add(mesh(rbox(0.024, 0.0025, 0.0215, 0.001, 2), body, -0.003, 0.0265, 0));
  for (const x of [-0.016, 0.016])
    for (const z of [-0.012, 0.012]) {
      const w = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 18), tire, x, 0.0055, z);
      w.rotation.x = Math.PI / 2;
      g.add(w);
    }
  for (const z of [-0.007, 0.007]) g.add(mesh(new THREE.BoxGeometry(0.002, 0.004, 0.006), paint('#fff2c0', 0.2), 0.025, 0.013, z));
  return shadowAll(g);
}

function dragon(seed: number, paint: Paint) {
  const r = rng(seed);
  const g = new THREE.Group();
  const scale = paint(['#3f7a4a', '#5a3a8a', '#a8402e'][Math.floor(r() * 3)], 0.4);
  const belly = paint('#e2c27a', 0.5);
  const wingM = new THREE.MeshPhysicalMaterial({ color: '#7a5a4a', roughness: 0.6, side: THREE.DoubleSide, sheen: 0.4 });
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  g.add(capsuleBetween(V(-0.012, 0.02, 0), V(0.01, 0.022, 0), 0.0095, scale));
  const b = ellipsoid(0.012, 0.006, 0.006, belly, 12);
  b.position.set(0, 0.016, 0);
  g.add(b);
  for (const [x, z] of [[-0.011, -0.007], [-0.011, 0.007], [0.009, -0.007], [0.009, 0.007]]) g.add(capsuleBetween(V(x, 0.002, z), V(x, 0.016, z), 0.0028, scale));
  g.add(mesh(taperedTube([V(0.012, 0.024, 0), V(0.02, 0.036, 0), V(0.026, 0.045, 0)], (t) => 0.005 - t * 0.0015, { radial: 10, segments: 10 }), scale));
  const head = ellipsoid(0.0085, 0.005, 0.005, scale, 14);
  head.position.set(0.031, 0.046, 0);
  g.add(head);
  for (const z of [-0.0028, 0.0028]) {
    const horn = mesh(new THREE.ConeGeometry(0.0013, 0.007, 6), belly, 0.027, 0.052, z);
    horn.rotation.z = 0.7;
    g.add(horn);
  }
  g.add(mesh(taperedTube([V(-0.018, 0.02, 0), V(-0.03, 0.014, 0.004), V(-0.04, 0.01, -0.002), V(-0.046, 0.014, 0.003)], (t) => 0.0042 * (1 - t * 0.85), { radial: 8, segments: 16 }), scale));
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(-0.014, 0.022);
    sh.quadraticCurveTo(-0.004, 0.016, 0.004, 0.024);
    sh.quadraticCurveTo(0.008, 0.012, 0.016, 0.016);
    sh.lineTo(0.01, 0);
    sh.closePath();
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), wingM);
    w.position.set(-0.002, 0.026, s * 0.004);
    w.rotation.set(s * 1.0, 0, 0);
    g.add(w);
  }
  return shadowAll(g);
}

function chest(paint: Paint) {
  const g = new THREE.Group();
  const wood = paint('#7a4a26', 0.55);
  const gold = new THREE.MeshPhysicalMaterial({ color: '#d4a640', metalness: 1, roughness: 0.28 });
  g.add(mesh(rbox(0.034, 0.016, 0.022, 0.0015, 2), wood, 0, 0.008, 0));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.034, 20, 1, false, 0, Math.PI), wood);
  lid.rotation.set(0, 0, Math.PI / 2);
  lid.position.set(0, 0.016, 0);
  g.add(lid);
  for (const x of [-0.011, 0.011]) {
    g.add(mesh(boxUV(0.0028, 0.0165, 0.0225, 1), gold, x, 0.0082, 0));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.0112, 0.0012, 6, 20, Math.PI), gold);
    band.position.set(x, 0.016, 0);
    band.rotation.y = Math.PI / 2;
    g.add(band);
  }
  g.add(mesh(new THREE.BoxGeometry(0.005, 0.006, 0.002), gold, 0, 0.014, 0.0115));
  return shadowAll(g);
}

export function makeBuilders(paint: Paint): Record<string, (seed: number) => THREE.Group> {
  return {
    Pessoa: (s) => person(s, 1, paint),
    Criança: (s) => person(s, 0.66, paint),
    Bebê: (s) => baby(s, paint),
    Animal: (s) => animal(s, paint),
    Cavalo: (s) => horse(s, paint),
    Leão: () => lion(paint),
    Árvore: (s) => miniTree(s, paint),
    Flor: (s) => flower(s, paint),
    Pedra: (s) => pebble(s, paint),
    Concha: (s) => shell(s),
    Casa: (s) => house(s, paint),
    Ponte: () => bridge(paint),
    Cerca: () => fence(paint),
    Portão: () => gate(paint),
    Barco: (s) => boat(s, paint),
    Carro: (s) => car(s, paint),
    Dragão: (s) => dragon(s, paint),
    Baú: () => chest(paint),
  };
}

/** Renderiza cada miniatura da coleção como imagem (para o painel "Coleção"). */
export function renderThumbnails(renderer: THREE.WebGLRenderer, builders: Record<string, (seed: number) => THREE.Group>, env: THREE.Texture | null) {
  const size = 176;
  const out: Record<string, string> = {};
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 0 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight('#fff6ea', '#a09080', 2.3));
  const key = new THREE.DirectionalLight('#ffffff', 3.4);
  key.position.set(1.2, 2, 1.6);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.005, 5);
  const buf = new Uint8Array(size * size * 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const small = document.createElement('canvas');
  small.width = small.height = 96;
  const sctx = small.getContext('2d')!;
  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const sz = new THREE.Vector3();
  for (const item of CATALOG) {
    const g = builders[item.kind]?.(7 + item.kind.length * 13);
    if (!g) continue;
    scene.add(g);
    box.setFromObject(g);
    box.getCenter(center);
    box.getSize(sz);
    const radius = Math.max(sz.length() / 2, 0.01);
    const dist = (radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2))) * 1.02;
    cam.position.copy(center).add(new THREE.Vector3(0.75, 0.55, 1.0).normalize().multiplyScalar(dist));
    cam.lookAt(center);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const src = (size - 1 - y) * size * 4;
      img.data.set(buf.subarray(src, src + size * 4), y * size * 4);
    }
    ctx.putImageData(img, 0, 0);
    sctx.clearRect(0, 0, 96, 96);
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(canvas, 0, 0, 96, 96);
    out[item.kind] = small.toDataURL('image/png');
    scene.remove(g);
    g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevClear, prevAlpha);
  rt.dispose();
  return out;
}
