import * as THREE from 'three';
import {
  sandHeightAt,
  TRAY_HALF_D,
  TRAY_HALF_W,
  WOOD_TONE_HEX,
} from '../state/territoryLogic';
import type {
  TerritoryBoundary,
  TerritoryObject,
  TerritoryPath,
  WoodTone,
} from '../types/territory';
import type { ProceduralTextureLibrary } from './textures';

export interface MaterialPalette {
  textures: ProceduralTextureLibrary;
  isSoftwareGl: boolean;
  woodMaterials: Map<WoodTone, THREE.MeshStandardMaterial>;
  brassMat: THREE.MeshStandardMaterial;
  bronzeMat: THREE.MeshStandardMaterial;
  plasterMat: THREE.MeshStandardMaterial;
  roofDarkMat: THREE.MeshStandardMaterial;
  roofWarmMat: THREE.MeshStandardMaterial;
  windowDarkMat: THREE.MeshStandardMaterial;
  stoneMat: THREE.MeshStandardMaterial;
  stoneDarkMat: THREE.MeshStandardMaterial;
  mossMat: THREE.MeshStandardMaterial;
  foliageLightMat: THREE.MeshStandardMaterial;
  foliageDeepMat: THREE.MeshStandardMaterial;
  resinGlassMat: THREE.MeshPhysicalMaterial;
  sandPathMat: THREE.MeshStandardMaterial;
  threadMat: THREE.MeshStandardMaterial;
  selectionRingMat: THREE.MeshBasicMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialPalette(
  textures: ProceduralTextureLibrary,
  isSoftwareGl: boolean,
): MaterialPalette {
  const woodMaterials = new Map<WoodTone, THREE.MeshStandardMaterial>();
  (Object.keys(WOOD_TONE_HEX) as WoodTone[]).forEach((tone) => {
    const mat = new THREE.MeshStandardMaterial({
      color: WOOD_TONE_HEX[tone],
      map: textures.figureWoodColor,
      bumpMap: textures.figureWoodBump,
      bumpScale: 0.008,
      roughness: 0.38,
      metalness: 0.04,
    });
    woodMaterials.set(tone, mat);
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc5a267,
    roughness: 0.28,
    metalness: 0.85,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x72563c,
    roughness: 0.34,
    metalness: 0.82,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd2,
    bumpMap: textures.stoneBump,
    bumpScale: 0.01,
    roughness: 0.86,
    metalness: 0.02,
  });

  const roofDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4738,
    map: textures.tableWoodColor,
    roughness: 0.68,
    metalness: 0.05,
  });

  const roofWarmMat = new THREE.MeshStandardMaterial({
    color: 0x9b7152,
    map: textures.tableWoodColor,
    roughness: 0.62,
    metalness: 0.04,
  });

  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x261e18,
    roughness: 0.5,
    metalness: 0.1,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9d9990,
    map: textures.stoneColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.025,
    roughness: 0.84,
    metalness: 0.03,
  });

  const stoneDarkMat = new THREE.MeshStandardMaterial({
    color: 0x6c6b66,
    map: textures.stoneColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.022,
    roughness: 0.78,
    metalness: 0.04,
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.mossColor,
    bumpMap: textures.stoneBump,
    bumpScale: 0.02,
    roughness: 0.92,
    metalness: 0.0,
  });

  const foliageLightMat = new THREE.MeshStandardMaterial({
    color: 0x457335,
    map: textures.mossColor,
    roughness: 0.86,
    metalness: 0.0,
  });

  const foliageDeepMat = new THREE.MeshStandardMaterial({
    color: 0x2b5224,
    map: textures.mossColor,
    roughness: 0.88,
    metalness: 0.0,
  });

  const resinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e8e3,
    roughness: 0.22,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.92,
    ior: 1.48,
    thickness: 0.35,
    clearcoat: 0.6,
    clearcoatRoughness: 0.18,
  });

  const sandPathMat = new THREE.MeshStandardMaterial({
    color: 0xcab696,
    map: textures.sandRough,
    bumpMap: textures.sandBump,
    bumpScale: 0.025,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const threadMat = new THREE.MeshStandardMaterial({
    color: 0xb78f56,
    roughness: 0.42,
    metalness: 0.35,
  });

  const selectionRingMat = new THREE.MeshBasicMaterial({
    color: 0xe6be7e,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const allMaterials: THREE.Material[] = [
    ...woodMaterials.values(),
    brassMat,
    bronzeMat,
    plasterMat,
    roofDarkMat,
    roofWarmMat,
    windowDarkMat,
    stoneMat,
    stoneDarkMat,
    mossMat,
    foliageLightMat,
    foliageDeepMat,
    resinGlassMat,
    sandPathMat,
    threadMat,
    selectionRingMat,
    contactShadowMat,
  ];

  return {
    textures,
    isSoftwareGl,
    woodMaterials,
    brassMat,
    bronzeMat,
    plasterMat,
    roofDarkMat,
    roofWarmMat,
    windowDarkMat,
    stoneMat,
    stoneDarkMat,
    mossMat,
    foliageLightMat,
    foliageDeepMat,
    resinGlassMat,
    sandPathMat,
    threadMat,
    selectionRingMat,
    contactShadowMat,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}

function addContactShadow(group: THREE.Group, radius: number, palette: MaterialPalette) {
  const shadowGeo = new THREE.CircleGeometry(radius, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(shadowGeo, palette.contactShadowMat.clone());
  shadowMesh.position.y = 0.012;
  shadowMesh.name = '__contact_shadow';
  shadowMesh.renderOrder = 2;
  group.add(shadowMesh);

  // Subtle selection indicator ring (hidden unless selected)
  const ringGeo = new THREE.RingGeometry(radius * 0.84, radius * 0.96, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, palette.selectionRingMat);
  ringMesh.position.y = 0.016;
  ringMesh.visible = false;
  ringMesh.name = '__selection_ring';
  ringMesh.renderOrder = 3;
  group.add(ringMesh);
}

function setShadowFlags(group: THREE.Group) {
  group.traverse((child) => {
    if (
      child instanceof THREE.Mesh &&
      child.name !== '__contact_shadow' &&
      child.name !== '__selection_ring'
    ) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createTurnedFigureMesh(
  heightScale: number,
  widthScale: number,
  woodMat: THREE.MeshStandardMaterial,
  palette: MaterialPalette,
): THREE.Group {
  const g = new THREE.Group();

  // Lathe silhouette for turned-wood peg figure (no face, stable weighted base)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135 * widthScale, 0.0),
    new THREE.Vector2(0.138 * widthScale, 0.035),
    new THREE.Vector2(0.115 * widthScale, 0.07),
    new THREE.Vector2(0.125 * widthScale, 0.24 * heightScale),
    new THREE.Vector2(0.11 * widthScale, 0.36 * heightScale),
    new THREE.Vector2(0.075 * widthScale, 0.42 * heightScale),
    new THREE.Vector2(0.056 * widthScale, 0.44 * heightScale), // neck groove
    new THREE.Vector2(0.092 * widthScale, 0.48 * heightScale), // chin/jaw
    new THREE.Vector2(0.098 * widthScale, 0.54 * heightScale),
    new THREE.Vector2(0.075 * widthScale, 0.595 * heightScale),
    new THREE.Vector2(0.0, 0.618 * heightScale),
  ];

  const latheGeo = new THREE.LatheGeometry(pts, 28);
  const bodyMesh = new THREE.Mesh(latheGeo, woodMat);
  g.add(bodyMesh);

  // Subtle inlaid brass collar ring at base for tactile craftsmanship
  const collarGeo = new THREE.TorusGeometry(0.124 * widthScale, 0.008, 8, 28);
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, palette.brassMat);
  collarMesh.position.y = 0.048;
  g.add(collarMesh);

  // Turned shoulder cap accent
  const capGeo = new THREE.TorusGeometry(0.09 * widthScale, 0.007, 8, 24);
  capGeo.rotateX(Math.PI / 2);
  const capMesh = new THREE.Mesh(capGeo, woodMat);
  capMesh.position.y = 0.405 * heightScale;
  g.add(capMesh);

  return g;
}

function buildHouse(
  tall: boolean,
  woodMat: THREE.MeshStandardMaterial,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const w = tall ? 0.46 : 0.52;
  const h = tall ? 0.44 : 0.3;
  const d = tall ? 0.42 : 0.44;

  // 1. Stone/wood foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.045, d + 0.08), palette.stoneMat);
  plinth.position.y = 0.0225;
  group.add(plinth);

  // 2. Plaster main walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), palette.plasterMat);
  walls.position.y = 0.045 + h / 2;
  group.add(walls);

  // 3. Pitched gable roof via ExtrudeGeometry with bevels
  const roofH = tall ? 0.25 : 0.21;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-w * 0.62, 0);
  roofShape.lineTo(0, roofH);
  roofShape.lineTo(w * 0.62, 0);
  roofShape.lineTo(w * 0.54, -0.02);
  roofShape.lineTo(0, roofH - 0.045);
  roofShape.lineTo(-w * 0.54, -0.02);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: d + 0.1,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -(d + 0.1) / 2);
  const roof = new THREE.Mesh(roofGeo, tall ? palette.roofWarmMat : palette.roofDarkMat);
  roof.position.y = 0.045 + h - 0.01;
  group.add(roof);

  // 4. Gable wall triangle infill
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w / 2, 0);
  gableShape.lineTo(0, roofH - 0.035);
  gableShape.lineTo(w / 2, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: d - 0.01,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -(d - 0.01) / 2);
  const gable = new THREE.Mesh(gableGeo, palette.plasterMat);
  gable.position.y = 0.045 + h;
  group.add(gable);

  // 5. Recessed doorway & timber frame
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.025), palette.windowDarkMat);
  door.position.set(-0.07, 0.045 + 0.085, d / 2 + 0.002);
  group.add(door);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.185, 0.016), woodMat);
  doorFrame.position.set(-0.07, 0.045 + 0.092, d / 2 - 0.002);
  group.add(doorFrame);

  // 6. Small window with frame
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.022), palette.windowDarkMat);
  win.position.set(0.1, 0.045 + h * 0.56, d / 2 + 0.002);
  group.add(win);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.115, 0.014), woodMat);
  winFrame.position.set(0.1, 0.045 + h * 0.56, d / 2 - 0.002);
  group.add(winFrame);

  // 7. Small chimney accent
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.075), palette.plasterMat);
  chimney.position.set(w * 0.24, 0.045 + h + roofH * 0.55, -d * 0.16);
  group.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.09), palette.stoneDarkMat);
  chimneyCap.position.set(w * 0.24, 0.045 + h + roofH * 0.55 + 0.085, -d * 0.16);
  group.add(chimneyCap);

  addContactShadow(group, 0.42, palette);
  return group;
}

function buildTree(
  isPine: boolean,
  woodMat: THREE.MeshStandardMaterial,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();

  // 1. Mossy base mound
  const moundGeo = new THREE.SphereGeometry(0.32, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  moundGeo.scale(1.15, 0.26, 1.05);
  const mound = new THREE.Mesh(moundGeo, palette.mossMat);
  group.add(mound);

  // 2. Curved organic trunk via TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.02, 0.26, 0.01),
    new THREE.Vector3(-0.015, 0.52, -0.01),
    new THREE.Vector3(0.0, isPine ? 0.84 : 0.72, 0),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 12, 0.036, 10, false);
  const trunk = new THREE.Mesh(trunkGeo, woodMat);
  group.add(trunk);

  if (isPine) {
    // 5 layered organic foliage tiers
    const tiers = [
      { y: 0.38, r: 0.23, h: 0.28, mat: palette.foliageDeepMat },
      { y: 0.54, r: 0.2, h: 0.26, mat: palette.foliageLightMat },
      { y: 0.7, r: 0.16, h: 0.24, mat: palette.foliageDeepMat },
      { y: 0.85, r: 0.11, h: 0.2, mat: palette.foliageLightMat },
    ];
    tiers.forEach((t, i) => {
      const geo = new THREE.ConeGeometry(t.r, t.h, 14);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v);
        const vz = pos.getZ(v);
        const angle = Math.atan2(vz, vx);
        const wobble = 1 + Math.sin(angle * 5 + i) * 0.09;
        pos.setX(v, vx * wobble);
        pos.setZ(v, vz * wobble);
      }
      geo.computeVertexNormals();
      const tier = new THREE.Mesh(geo, t.mat);
      tier.position.y = t.y;
      group.add(tier);
    });
  } else {
    // 5 clustered organic crown lobes
    const lobes = [
      { x: 0, y: 0.74, z: 0, r: 0.24, mat: palette.foliageDeepMat },
      { x: 0.13, y: 0.67, z: 0.08, r: 0.17, mat: palette.foliageLightMat },
      { x: -0.14, y: 0.69, z: 0.05, r: 0.16, mat: palette.foliageLightMat },
      { x: 0.02, y: 0.68, z: -0.13, r: 0.17, mat: palette.foliageDeepMat },
      { x: 0.01, y: 0.92, z: 0.02, r: 0.16, mat: palette.foliageLightMat },
    ];
    lobes.forEach((l, idx) => {
      const geo = new THREE.IcosahedronGeometry(l.r, 1);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v);
        const vy = pos.getY(v);
        const vz = pos.getZ(v);
        const factor = 1 + Math.sin(vx * 18 + vy * 14 + idx) * 0.12;
        pos.setXYZ(v, vx * factor, vy * factor * 0.92, vz * factor);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, l.mat);
      mesh.position.set(l.x, l.y, l.z);
      group.add(mesh);
    });
  }

  addContactShadow(group, 0.38, palette);
  return group;
}

function buildBench(woodMat: THREE.MeshStandardMaterial, palette: MaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // 4 legs
  const legGeo = new THREE.BoxGeometry(0.032, 0.12, 0.032);
  [
    [-0.19, -0.075],
    [0.19, -0.075],
    [-0.19, 0.075],
    [0.19, 0.075],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, palette.bronzeMat);
    leg.position.set(lx, 0.06, lz);
    group.add(leg);
  });

  // 3 seat slats
  const slatGeo = new THREE.BoxGeometry(0.46, 0.02, 0.052);
  [-0.06, 0, 0.06].forEach((sz) => {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, 0.125, sz);
    group.add(slat);
  });

  // 2 backrest posts + 2 slats
  const postGeo = new THREE.BoxGeometry(0.026, 0.16, 0.026);
  [-0.19, 0.19].forEach((px) => {
    const post = new THREE.Mesh(postGeo, palette.bronzeMat);
    post.position.set(px, 0.19, -0.082);
    post.rotation.x = -0.14;
    group.add(post);
  });

  const backSlatGeo = new THREE.BoxGeometry(0.44, 0.035, 0.018);
  [0.19, 0.245].forEach((by, i) => {
    const bSlat = new THREE.Mesh(backSlatGeo, woodMat);
    bSlat.position.set(0, by, -0.085 - i * 0.008);
    bSlat.rotation.x = -0.14;
    group.add(bSlat);
  });

  addContactShadow(group, 0.32, palette);
  return group;
}

function buildSmoothStone(
  radius: number,
  flatness: number,
  mat: THREE.MeshStandardMaterial,
  seed: number,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 1 + Math.sin(vx * 7 + seed) * 0.11 + Math.cos(vz * 6 - seed) * 0.09;
    pos.setXYZ(i, vx * n * 1.15, vy * flatness, vz * n * 0.94);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : -radius * flatness;
  geo.translate(0, -minY, 0);
  return new THREE.Mesh(geo, mat);
}

function buildStoneCairn(palette: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  const s1 = buildSmoothStone(0.18, 0.56, palette.stoneDarkMat, 1.3);
  const s2 = buildSmoothStone(0.13, 0.58, palette.stoneMat, 2.7);
  s2.position.set(0.01, 0.18, -0.01);
  s2.rotation.y = 0.6;
  const s3 = buildSmoothStone(0.085, 0.62, palette.stoneDarkMat, 4.1);
  s3.position.set(-0.005, 0.315, 0.005);
  s3.rotation.y = 1.4;

  group.add(s1, s2, s3);
  addContactShadow(group, 0.28, palette);
  return group;
}

function buildPortal(isBronze: boolean, palette: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = isBronze ? palette.bronzeMat : palette.stoneMat;
  const accentMat = isBronze ? palette.brassMat : palette.stoneDarkMat;

  // 2 plinths
  const plinthGeo = new THREE.BoxGeometry(0.15, 0.05, 0.15);
  [-0.24, 0.24].forEach((px) => {
    const plinth = new THREE.Mesh(plinthGeo, accentMat);
    plinth.position.set(px, 0.025, 0);
    group.add(plinth);
  });

  // 2 pillars
  const pillarGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.5, 16);
  [-0.24, 0.24].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, 0.29, 0);
    group.add(pillar);
  });

  // Curved arch lintel via ExtrudeGeometry
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, 0.29, 0, Math.PI, false);
  archShape.absarc(0, 0, 0.19, Math.PI, 0, true);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0, -0.055);
  const arch = new THREE.Mesh(archGeo, pillarMat);
  arch.position.set(0, 0.52, 0);
  group.add(arch);

  // Keystone accent
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.135), accentMat);
  keystone.position.set(0, 0.77, 0);
  group.add(keystone);

  addContactShadow(group, 0.42, palette);
  return group;
}

function buildBridgeArch(
  woodMat: THREE.MeshStandardMaterial,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();

  // Arched curve spanning X from -0.62 to +0.62
  const span = 0.62;
  const archHeight = 0.22;

  const archPoints = (zOffset: number) => [
    new THREE.Vector3(-span, 0.01, zOffset),
    new THREE.Vector3(-span * 0.5, archHeight * 0.76, zOffset),
    new THREE.Vector3(0, archHeight, zOffset),
    new THREE.Vector3(span * 0.5, archHeight * 0.76, zOffset),
    new THREE.Vector3(span, 0.01, zOffset),
  ];

  // Two side arch stringers
  [-0.19, 0.19].forEach((zOff) => {
    const curve = new THREE.CatmullRomCurve3(archPoints(zOff));
    const beamGeo = new THREE.TubeGeometry(curve, 20, 0.022, 8, false);
    const beam = new THREE.Mesh(beamGeo, palette.stoneMat);
    group.add(beam);

    // Curved handrail
    const railPts = archPoints(zOff).map((p) => new THREE.Vector3(p.x, p.y + 0.155, p.z));
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 20, 0.012, 8, false);
    const rail = new THREE.Mesh(railGeo, palette.roofDarkMat);
    group.add(rail);

    // 5 balustrade posts per side
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const pt = curve.getPoint(t);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.012, 0.16, 8),
        palette.roofDarkMat,
      );
      post.position.set(pt.x, pt.y + 0.08, pt.z);
      group.add(post);
    }
  });

  // 9 wooden deck planks following the curve
  const deckCurve = new THREE.CatmullRomCurve3(archPoints(0));
  const plankGeo = new THREE.BoxGeometry(0.09, 0.02, 0.37);
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + (i / 8) * 0.88;
    const pt = deckCurve.getPoint(t);
    const tan = deckCurve.getTangent(t);
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(pt.x, pt.y + 0.012, 0);
    plank.rotation.z = Math.atan2(tan.y, tan.x);
    group.add(plank);
  }

  addContactShadow(group, 0.62, palette);
  return group;
}

function buildGlassMarker(palette: MaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // Translucent chamfered disc
  const discGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.045, 28);
  const disc = new THREE.Mesh(discGeo, palette.resinGlassMat);
  disc.position.y = 0.025;
  group.add(disc);

  // Delicate brass outer bezel ring
  const bezelGeo = new THREE.TorusGeometry(0.255, 0.01, 10, 32);
  bezelGeo.rotateX(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeo, palette.brassMat);
  bezel.position.y = 0.024;
  group.add(bezel);

  // Center jewel dot
  const dotGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.052, 16);
  const dot = new THREE.Mesh(dotGeo, palette.brassMat);
  dot.position.y = 0.027;
  group.add(dot);

  addContactShadow(group, 0.28, palette);
  return group;
}

export function buildTerritoryObjectGroup(
  obj: TerritoryObject,
  palette: MaterialPalette,
): THREE.Group {
  const woodMat = palette.woodMaterials.get(obj.tone) ?? palette.woodMaterials.get('freijo')!;
  let group: THREE.Group;

  switch (obj.kind) {
    case 'figure_small': {
      group = createTurnedFigureMesh(0.76, 0.84, woodMat, palette);
      addContactShadow(group, 0.22, palette);
      break;
    }
    case 'figure_medium': {
      group = createTurnedFigureMesh(1.0, 1.0, woodMat, palette);
      addContactShadow(group, 0.25, palette);
      break;
    }
    case 'figure_large': {
      group = createTurnedFigureMesh(1.26, 1.12, woodMat, palette);
      addContactShadow(group, 0.28, palette);
      break;
    }
    case 'figure_pair': {
      group = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.032, 24), woodMat);
      base.scale.set(1.2, 1, 0.85);
      base.position.y = 0.016;
      group.add(base);

      const f1 = createTurnedFigureMesh(0.95, 0.86, woodMat, palette);
      f1.position.set(-0.1, 0.025, 0);
      const secondaryMat =
        palette.woodMaterials.get(obj.tone === 'carvalho' ? 'freijo' : 'carvalho') ?? woodMat;
      const f2 = createTurnedFigureMesh(0.84, 0.8, secondaryMat, palette);
      f2.position.set(0.1, 0.025, 0.02);
      group.add(f1, f2);
      addContactShadow(group, 0.32, palette);
      break;
    }
    case 'house_cozy':
      group = buildHouse(false, woodMat, palette);
      break;
    case 'house_refuge':
      group = buildHouse(true, woodMat, palette);
      break;
    case 'tree_canopy':
      group = buildTree(false, woodMat, palette);
      break;
    case 'tree_pine':
      group = buildTree(true, woodMat, palette);
      break;
    case 'bench_wood':
      group = buildBench(woodMat, palette);
      break;
    case 'stone_smooth': {
      group = new THREE.Group();
      const stone = buildSmoothStone(0.2, 0.56, palette.stoneMat, 0.7);
      group.add(stone);
      addContactShadow(group, 0.27, palette);
      break;
    }
    case 'stone_cairn':
      group = buildStoneCairn(palette);
      break;
    case 'portal_stone':
      group = buildPortal(false, palette);
      break;
    case 'portal_bronze':
      group = buildPortal(true, palette);
      break;
    case 'bridge_arch':
      group = buildBridgeArch(woodMat, palette);
      break;
    case 'marker_glass':
      group = buildGlassMarker(palette);
      break;
    default:
      group = createTurnedFigureMesh(1, 1, woodMat, palette);
      addContactShadow(group, 0.24, palette);
  }

  setShadowFlags(group);
  group.userData.objectId = obj.id;
  group.userData.kind = obj.kind;
  group.position.set(obj.x, sandHeightAt(obj.x, obj.z), obj.z);
  group.rotation.y = obj.rotationY;
  group.scale.setScalar(obj.scale);

  return group;
}

export function buildBoundaryGroup(
  boundary: TerritoryBoundary,
  selected: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const colorMap = {
    protecao: 0xc29e65,
    limite: 0xa4684f,
    acolhimento: 0x7c9b84,
  };
  const tint = colorMap[boundary.style];

  // Translucent floor disc resting just above sand
  const discGeo = new THREE.CircleGeometry(boundary.radius, 48);
  discGeo.rotateX(-Math.PI / 2);
  const discMat = new THREE.MeshBasicMaterial({
    color: tint,
    transparent: true,
    opacity: selected ? 0.16 : 0.08,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = 0.022;
  disc.renderOrder = 1;
  group.add(disc);

  // Tactile thin metal/linen hoop
  const hoopGeo = new THREE.TorusGeometry(boundary.radius, selected ? 0.022 : 0.015, 10, 64);
  hoopGeo.rotateX(Math.PI / 2);
  const hoopMat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.42,
    metalness: 0.55,
  });
  const hoop = new THREE.Mesh(hoopGeo, hoopMat);
  hoop.position.y = 0.025;
  hoop.castShadow = true;
  group.add(hoop);

  group.userData.boundaryId = boundary.id;
  const groundY = sandHeightAt(boundary.x, boundary.z);
  group.position.set(boundary.x, Math.max(0, groundY), boundary.z);
  return group;
}

export function buildPathGroup(
  path: TerritoryPath,
  palette: MaterialPalette,
  selected: boolean,
): THREE.Group {
  const group = new THREE.Group();
  if (path.points.length < 2) return group;

  const curvePts = path.points.map((p) => {
    const y = sandHeightAt(p.x, p.z) + (path.style === 'fio' ? 0.032 : 0.016);
    return new THREE.Vector3(p.x, y, p.z);
  });
  const curve = new THREE.CatmullRomCurve3(curvePts);

  if (path.style === 'pedras') {
    const length = curve.getLength();
    const count = Math.max(3, Math.min(28, Math.floor(length / 0.24)));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const pt = curve.getPoint(t);
      const stoneRadius = 0.07 + ((i * 37) % 10) * 0.003;
      const stoneMat = i % 2 === 0 ? palette.stoneMat : palette.stoneDarkMat;
      const stone = buildSmoothStone(stoneRadius, 0.45, stoneMat, i * 1.7);
      stone.position.set(pt.x, sandHeightAt(pt.x, pt.z) - 0.005, pt.z);
      stone.rotation.y = i * 1.1;
      stone.castShadow = true;
      stone.receiveShadow = true;
      group.add(stone);
    }
  } else if (path.style === 'fio') {
    const tubeGeo = new THREE.TubeGeometry(curve, 36, selected ? 0.022 : 0.015, 8, false);
    const tube = new THREE.Mesh(tubeGeo, selected ? palette.brassMat : palette.threadMat);
    tube.castShadow = true;
    group.add(tube);

    // Small brass anchor pins at start & end
    [curvePts[0], curvePts[curvePts.length - 1]].forEach((end) => {
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.02, 0.07, 12),
        palette.brassMat,
      );
      pin.position.set(end.x, end.y + 0.015, end.z);
      pin.castShadow = true;
      group.add(pin);
    });
  } else {
    // 'areia': Carved sand groove with subtle raised side ridges
    const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.075, 8, false);
    tubeGeo.scale(1, 0.22, 1);
    const pathMesh = new THREE.Mesh(tubeGeo, palette.sandPathMat);
    pathMesh.receiveShadow = true;
    group.add(pathMesh);
  }

  group.userData.pathId = path.id;
  return group;
}

export function buildSandtrayEnvironment(textures: ProceduralTextureLibrary): {
  trayGroup: THREE.Group;
  sandMesh: THREE.Mesh;
  sandMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
} {
  const trayGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Natural oak table surface underneath the sandtray (framed by quiet room depth)
  const tableGeo = new THREE.BoxGeometry(15.2, 0.42, 9.8);
  geometries.push(tableGeo);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.tableWoodColor,
    bumpMap: textures.tableWoodBump,
    bumpScale: 0.018,
    roughnessMap: textures.tableWoodRough,
    roughness: 0.62,
    metalness: 0.04,
  });
  materials.push(tableMat);
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.set(0, -0.46, 0.4);
  tableMesh.receiveShadow = true;
  trayGroup.add(tableMesh);

  // 2. Sculpted sand mesh inside the wooden tray
  const segX = 144;
  const segZ = 104;
  const sandGeo = new THREE.PlaneGeometry(TRAY_HALF_W * 2, TRAY_HALF_D * 2, segX, segZ);
  sandGeo.rotateX(-Math.PI / 2);
  const pos = sandGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, sandHeightAt(vx, vz));
  }
  sandGeo.computeVertexNormals();
  geometries.push(sandGeo);

  const sandMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6dac5,
    map: textures.sandColor,
    bumpMap: textures.sandBump,
    bumpScale: 0.045,
    roughnessMap: textures.sandRough,
    roughness: 0.94,
    metalness: 0.0,
  });
  materials.push(sandMaterial);

  const sandMesh = new THREE.Mesh(sandGeo, sandMaterial);
  sandMesh.receiveShadow = true;
  sandMesh.name = 'sand_surface';
  trayGroup.add(sandMesh);

  // 3. Handcrafted mitered oak wooden frame around the sandtray
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xdfb98a,
    map: textures.tableWoodColor,
    bumpMap: textures.tableWoodBump,
    bumpScale: 0.015,
    roughness: 0.46,
    metalness: 0.05,
  });
  materials.push(frameMat);

  const wallThickness = 0.24;
  const wallHeight = 0.68;
  const wallY = 0.08;

  // Front & back rails
  const fbGeo = new THREE.BoxGeometry(TRAY_HALF_W * 2 + wallThickness * 2, wallHeight, wallThickness);
  geometries.push(fbGeo);
  [-TRAY_HALF_D - wallThickness / 2, TRAY_HALF_D + wallThickness / 2].forEach((zPos) => {
    const rail = new THREE.Mesh(fbGeo, frameMat);
    rail.position.set(0, wallY, zPos);
    rail.castShadow = true;
    rail.receiveShadow = true;
    trayGroup.add(rail);
  });

  // Left & right rails (rotated 90deg so wood grain runs lengthwise along the rail)
  const lrGeo = new THREE.BoxGeometry(TRAY_HALF_D * 2, wallHeight, wallThickness);
  geometries.push(lrGeo);
  [-TRAY_HALF_W - wallThickness / 2, TRAY_HALF_W + wallThickness / 2].forEach((xPos) => {
    const rail = new THREE.Mesh(lrGeo, frameMat);
    rail.position.set(xPos, wallY, 0);
    rail.rotation.y = Math.PI / 2;
    rail.castShadow = true;
    rail.receiveShadow = true;
    trayGroup.add(rail);
  });

  // 4. Brass corner joinery pins (like a cabinetmaker's box)
  const cornerPinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12);
  geometries.push(cornerPinGeo);
  const cornerPinMat = new THREE.MeshStandardMaterial({
    color: 0xc29e65,
    roughness: 0.3,
    metalness: 0.85,
  });
  materials.push(cornerPinMat);

  [
    [-TRAY_HALF_W - wallThickness * 0.5, -TRAY_HALF_D - wallThickness * 0.5],
    [TRAY_HALF_W + wallThickness * 0.5, -TRAY_HALF_D - wallThickness * 0.5],
    [-TRAY_HALF_W - wallThickness * 0.5, TRAY_HALF_D + wallThickness * 0.5],
    [TRAY_HALF_W + wallThickness * 0.5, TRAY_HALF_D + wallThickness * 0.5],
  ].forEach(([cx, cz]) => {
    const pin = new THREE.Mesh(cornerPinGeo, cornerPinMat);
    pin.position.set(cx, wallY + wallHeight / 2 + 0.005, cz);
    trayGroup.add(pin);
  });

  // 5. Tray underside base panel
  const baseGeo = new THREE.BoxGeometry(TRAY_HALF_W * 2 + 0.1, 0.14, TRAY_HALF_D * 2 + 0.1);
  geometries.push(baseGeo);
  const basePanel = new THREE.Mesh(baseGeo, frameMat);
  basePanel.position.y = -0.18;
  basePanel.receiveShadow = true;
  basePanel.castShadow = true;
  trayGroup.add(basePanel);

  return {
    trayGroup,
    sandMesh,
    sandMaterial,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
