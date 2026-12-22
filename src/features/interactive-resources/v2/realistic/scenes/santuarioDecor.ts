import * as THREE from 'three';
import { addWind, leafTexture } from '../core/effects';
import { canvasTexture, cylinderBetween, lathe, mesh, rockGeometry, taperedTube } from '../core/model';
import { rng } from '../core/noise';

/**
 * Peças de decoração do Santuário Zen: tapeçaria de mandala, luminária de sal,
 * planta pendente (jiboia) e sombras de contato baratas (oclusão "pintada").
 */

/** Tapeçaria de tecido com mandala dourada sobre fundo violeta, com dobras e franja. */
export function buildTapestry(w = 1.3, h = 1.7, detail = true) {
  const tex = canvasTexture(1024, 1340, (ctx) => {
    const W = 1024;
    const H = 1340;
    const r = rng(7);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#3a2048');
    bg.addColorStop(1, '#2c1838');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // trama do tecido
    ctx.globalAlpha = 0.07;
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = r() > 0.5 ? '#000' : '#fff';
      ctx.fillRect(0, y, W, 1);
    }
    ctx.globalAlpha = 1;
    const gold = '#d9a441';
    const gold2 = '#f0c66a';
    // barras ornamentais
    const band = (y: number) => {
      ctx.fillStyle = gold;
      ctx.fillRect(40, y, W - 80, 6);
      ctx.fillRect(40, y + 22, W - 80, 3);
      for (let x = 60; x < W - 60; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, y + 8);
        ctx.lineTo(x + 12, y + 20);
        ctx.lineTo(x + 24, y + 8);
        ctx.strokeStyle = gold2;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    band(46);
    band(H - 150);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.strokeRect(40, 40, W - 80, H - 140);
    // mandala
    const cx = W / 2;
    const cy = 600;
    ctx.save();
    ctx.translate(cx, cy);
    const ring = (rad: number, lw = 3, color = gold) => {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    };
    const petals = (n: number, r0: number, r1: number, width: number, fill: string | null, stroke = gold) => {
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate((i / n) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, r0);
        ctx.bezierCurveTo(width, r0 + (r1 - r0) * 0.35, width * 0.6, r1 * 0.95, 0, r1);
        ctx.bezierCurveTo(-width * 0.6, r1 * 0.95, -width, r0 + (r1 - r0) * 0.35, 0, r0);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
    };
    const dots = (n: number, rad: number, size: number, color = gold2) => {
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, size, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 420);
    glow.addColorStop(0, 'rgba(240,190,110,0.18)');
    glow.addColorStop(1, 'rgba(240,190,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 420, 0, Math.PI * 2);
    ctx.fill();
    ring(400, 6);
    ring(386, 2);
    dots(72, 393, 3.2);
    petals(24, 300, 380, 34, 'rgba(120,40,90,0.55)');
    ring(298, 4);
    petals(16, 210, 296, 44, 'rgba(200,120,50,0.35)');
    dots(48, 205, 4);
    ring(196, 3);
    petals(12, 120, 192, 36, 'rgba(60,110,120,0.45)');
    ring(116, 4);
    petals(8, 52, 114, 30, 'rgba(217,164,65,0.35)');
    dots(16, 40, 4.5);
    ring(30, 3);
    ctx.fillStyle = gold2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    // raios finos
    ctx.strokeStyle = 'rgba(217,164,65,0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 404, Math.sin(a) * 404);
      ctx.lineTo(Math.cos(a) * 430, Math.sin(a) * 430);
      ctx.stroke();
    }
    ctx.restore();
    // lótus e texto ornamental inferior
    ctx.save();
    ctx.translate(cx, H - 300);
    for (let i = -3; i <= 3; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(26, -40, 14, -90, 0, -110);
      ctx.bezierCurveTo(-14, -90, -26, -40, 0, 0);
      ctx.fillStyle = 'rgba(217,164,65,0.28)';
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // franja
    for (let x = 44; x < W - 44; x += 9) {
      const len = 70 + r() * 18;
      ctx.strokeStyle = r() > 0.5 ? gold : '#b8873a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, H - 96);
      ctx.lineTo(x + (r() - 0.5) * 6, H - 96 + len);
      ctx.stroke();
    }
    // a franja termina em transparência: limpa a área abaixo
    ctx.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < W; x += 9) {
      ctx.fillRect(x + 4, H - 96, 5, 96);
    }
    ctx.fillRect(0, H - 96, 40, 96);
    ctx.fillRect(W - 40, H - 96, 40, 96);
    ctx.globalCompositeOperation = 'source-over';
  });
  const geo = new THREE.PlaneGeometry(w, h, detail ? 28 : 12, detail ? 32 : 14);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const hang = (h / 2 - y) / h; // 0 no varão, 1 embaixo
    p.setZ(i, Math.sin(x * 14 + 0.6) * 0.012 * (0.3 + hang) + Math.sin(x * 31) * 0.003 * hang);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    alphaTest: 0.4,
    roughness: 0.82,
    sheen: 0.8,
    sheenColor: new THREE.Color('#f0c070'),
    sheenRoughness: 0.45,
    side: THREE.DoubleSide,
  });
  const g = new THREE.Group();
  const cloth = new THREE.Mesh(geo, mat);
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  g.add(cloth);
  const rodMat = new THREE.MeshStandardMaterial({ color: '#b89a5e', roughness: 0.5 });
  g.add(cylinderBetween(new THREE.Vector3(-w / 2 - 0.08, h / 2 + 0.02, 0.02), new THREE.Vector3(w / 2 + 0.08, h / 2 + 0.02, 0.02), 0.016, rodMat, 14));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.024, 14, 10), rodMat, s * (w / 2 + 0.09), h / 2 + 0.02, 0.02));
  }
  return g;
}

/** Luminária de cristal de sal: rocha facetada que brilha por dentro. */
export function buildSaltLamp() {
  const mat = new THREE.MeshStandardMaterial({
    color: '#e8936a',
    emissive: new THREE.Color('#ff6a2a'),
    emissiveIntensity: 1.2,
    roughness: 0.55,
    flatShading: true,
  });
  const g = new THREE.Group();
  const base = new THREE.MeshStandardMaterial({ color: '#5a3a24', roughness: 0.6 });
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 28), base, 0, 0.025, 0));
  const rock = mesh(rockGeometry(0.1, 23, 2, 1.25), mat, 0, 0.16, 0);
  rock.scale.set(1, 1.35, 0.95);
  rock.castShadow = false;
  g.add(rock);
  return { group: g, material: mat };
}

/** Jiboia em vaso pendurado: ramos que caem com folhas em forma de coração. */
export function buildHangingPlant(seed: number, wind: { strength: { value: number }; time: { value: number } }) {
  const g = new THREE.Group();
  const r = rng(seed);
  const cord = new THREE.MeshStandardMaterial({ color: '#c8b28a', roughness: 0.95 });
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#efe9df', roughness: 0.35, clearcoat: 0.6 });
  const potY = -0.78;
  g.add(mesh(lathe([[0, 0], [0.09, 0], [0.13, 0.05], [0.14, 0.16], [0.13, 0.165], [0.125, 0.155], [0, 0.14]], 36), ceramic, 0, potY, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(cylinderBetween(new THREE.Vector3(Math.cos(a) * 0.13, potY + 0.16, Math.sin(a) * 0.13), new THREE.Vector3(0, 0, 0), 0.003, cord, 4));
  }
  const stem = new THREE.MeshStandardMaterial({ color: '#4a6a2e', roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTexture({ palette: ['#4f8a3a'], single: true, size: 128, aspect: 0.62, seed: seed + 2 }),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.5,
  });
  addWind(leafMat, { strength: wind.strength, time: wind.time, mode: 'leaves' });
  const cards: THREE.Matrix4[] = [];
  for (let v = 0; v < 7; v++) {
    const a = r() * Math.PI * 2;
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const len = 0.45 + r() * 0.75;
    const p0 = out.clone().multiplyScalar(0.11).setY(potY + 0.15);
    const p1 = out.clone().multiplyScalar(0.2).setY(potY + 0.1);
    const p2 = out.clone().multiplyScalar(0.24 + r() * 0.05).setY(potY - len * 0.5);
    const p3 = out.clone().multiplyScalar(0.2 + r() * 0.1).add(new THREE.Vector3((r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1)).setY(potY - len);
    const pts = [p0, p1, p2, p3];
    g.add(mesh(taperedTube(pts, () => 0.0035, { radial: 5, segments: 16 }), stem));
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = Math.round(len * 16);
    for (let k = 0; k < n; k++) {
      const p = curve.getPoint(0.12 + (k / n) * 0.88);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 1.2, a + (r() - 0.5) * 2, Math.PI + (r() - 0.5) * 0.8));
      cards.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3().setScalar(0.06 + r() * 0.03)));
    }
  }
  // folhas na boca do vaso
  for (let k = 0; k < 14; k++) {
    const a = r() * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * 0.1, potY + 0.18 + r() * 0.04, Math.sin(a) * 0.1);
    cards.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9 + r() * 0.5, a, 0)), new THREE.Vector3().setScalar(0.08)));
  }
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat, cards.length);
  cards.forEach((m, i) => leaves.setMatrixAt(i, m));
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  g.add(leaves);
  return g;
}

let contactTex: THREE.Texture | null = null;
/** Sombra de contato suave sob objetos (oclusão "pintada", custo quase zero). */
export function contactShadow(width: number, depth: number, opacity: number) {
  if (!contactTex) {
    contactTex = canvasTexture(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: contactTex, color: '#000000', transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  m.userData.noAO = true;
  return m;
}

/** Bordo japonês (momiji) com folhagem em tons de vermelho e laranja. */
export function buildMaple(seed: number, bark: THREE.Material, wind: { strength: { value: number }; time: { value: number } }, cards = 900) {
  const g = new THREE.Group();
  const r = rng(seed);
  const trunk = [new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0.15, 1.0, 0.05), new THREE.Vector3(-0.1, 1.9, 0.12), new THREE.Vector3(0.2, 2.6, 0)];
  g.add(mesh(taperedTube(trunk, (t) => 0.16 * (1 - t * 0.6), { radial: 12, segments: 20, noise: 0.25, seed }), bark));
  const tips: THREE.Vector3[] = [];
  const curve = new THREE.CatmullRomCurve3(trunk);
  for (let i = 0; i < 7; i++) {
    const s = curve.getPoint(0.5 + i * 0.07);
    const a = i * 2.4 + r();
    const e = s.clone().add(new THREE.Vector3(Math.cos(a) * (1.1 + r() * 0.6), 0.5 + r() * 0.7, Math.sin(a) * (1.1 + r() * 0.6)));
    g.add(mesh(taperedTube([s, s.clone().lerp(e, 0.5).add(new THREE.Vector3(0, 0.25, 0)), e], (t) => 0.06 * (1 - t * 0.8), { radial: 7, segments: 10 }), bark));
    tips.push(e);
  }
  tips.push(curve.getPoint(1).add(new THREE.Vector3(0, 0.4, 0)));
  const mat = new THREE.MeshStandardMaterial({
    map: leafTexture({ palette: ['#b8321e', '#d24a22', '#e2702a', '#9e2a1c', '#e9a03a'], leaves: 30, size: 256, seed: seed + 5, aspect: 0.55 }),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });
  addWind(mat, { strength: wind.strength, time: wind.time, mode: 'leaves' });
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.9), mat, cards);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < cards; i++) {
    const c = tips[Math.floor(r() * tips.length)];
    const u = r() * Math.PI * 2;
    const v = Math.acos(2 * r() - 1);
    const rad = 0.9 * Math.cbrt(r());
    const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * rad * 1.3, Math.cos(v) * rad * 0.55, Math.sin(v) * Math.sin(u) * rad * 1.3).add(c);
    inst.setMatrixAt(i, m4.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3().setScalar(0.7 + r() * 0.5)));
  }
  inst.castShadow = true;
  g.add(inst);
  return g;
}

/** Lanterna de pedra (tōrō) do jardim, com uma pequena luz interna. */
export function buildToro(stone: THREE.Material) {
  const g = new THREE.Group();
  const glow = new THREE.MeshStandardMaterial({ color: '#2a1a10', emissive: new THREE.Color('#ffae5a'), emissiveIntensity: 0, roughness: 0.6 });
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 6), stone, 0, 0.07, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.7, 12), stone, 0, 0.49, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.12, 6), stone, 0, 0.9, 0));
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), glow, 0, 1.11, 0));
  for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), stone, x, 1.11, z));
  const roof = mesh(new THREE.ConeGeometry(0.42, 0.3, 6), stone, 0, 1.42, 0);
  roof.rotation.y = Math.PI / 6;
  g.add(roof);
  g.add(mesh(new THREE.SphereGeometry(0.07, 12, 10), stone, 0, 1.61, 0));
  return { group: g, glow };
}
