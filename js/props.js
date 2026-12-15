// Reusable scene props: trees, street lamps, houses, benches, swings.
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, plane, rng } from './helpers.js';
import { glowTexture, signTexture, redCrossTexture } from './textures.js';

/* ---------- shared night-time materials ---------- */
export const night = {
  lampHead: new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd27a, emissiveIntensity: 0.1, roughness: 0.4 }),
  sprite: null,
  pool: null,
  houseGlass: new THREE.MeshStandardMaterial({
    color: 0xaee0ff, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1,
    emissive: 0xffd88a, emissiveIntensity: 0,
  }),
};
{
  const gt = glowTexture();
  night.sprite = new THREE.SpriteMaterial({ map: gt, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  night.pool = new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
}

const foliage = {};
const fol = (c) => (foliage[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));

export function makeTree({ s = 1, kind = 'round', seed = 1 } = {}) {
  const R = rng(seed);
  const g = new THREE.Group();
  const trunk = mat(0x7a5232, { roughness: 1 });
  const greens = [0x4f9d4a, 0x3f8a43, 0x5fae54, 0x468f4a];
  cyl(g, trunk, 0.4 * s, 3 * s, 0, 0, 0, { seg: 7, rt: 0.28 * s });
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry((2.2 - i * 0.5) * s, 2.6 * s, 7), fol(0x2f7d46));
      c.position.y = (3 + i * 1.5) * s; c.castShadow = c.receiveShadow = true; g.add(c);
    }
  } else {
    [[0, 4.3, 0, 2.1], [1.1, 3.8, 0.5, 1.5], [-1.0, 3.9, -0.5, 1.5], [0.2, 5.4, 0.3, 1.4]].forEach(([x, y, z, r], i) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), fol(greens[(i + Math.floor(R() * 4)) % 4]));
      b.position.set(x * s, y * s, z * s); b.castShadow = b.receiveShadow = true; g.add(b);
    });
  }
  return g;
}

export function makeBush(s = 1, c = 0x4f9d4a) {
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 * s, 1), fol(c));
  b.scale.y = 0.75; b.position.y = 0.7 * s; b.castShadow = b.receiveShadow = true;
  const g = new THREE.Group(); g.add(b); return g;
}

export function makeLamp({ dir = 1, y0 = 0.5, h = 10.5, arm = 2.6 } = {}) {
  const g = new THREE.Group();
  const metal = mat(0x38414a, { roughness: 0.5, metalness: 0.5 });
  cyl(g, metal, 0.6, 0.5, 0, 0, 0, { seg: 10 });
  cyl(g, metal, 0.2, h, 0, 0.4, 0, { seg: 8, rt: 0.15 });
  box(g, metal, arm, 0.25, 0.3, dir * arm / 2, h + 0.15, 0);
  box(g, night.lampHead, 2.4, 0.4, 1.0, dir * arm, h - 0.1, 0, { cast: false });
  const sp = new THREE.Sprite(night.sprite);
  sp.scale.set(7, 7, 1); sp.position.set(dir * arm, h - 0.6, 0); g.add(sp);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), night.pool);
  pool.rotation.x = -Math.PI / 2; pool.position.set(dir * arm, -y0 + 0.07, 0); g.add(pool);
  g.position.y = y0;
  return g;
}

export function makeBench(w = 5) {
  const g = new THREE.Group();
  const wood = mat(0x9b6b3f), metal = mat(0x2d3640, { metalness: 0.4 });
  box(g, wood, w, 0.3, 1.5, 0, 1.2, 0); box(g, wood, w, 1.0, 0.25, 0, 1.7, -0.7);
  [-w / 2 + 0.4, w / 2 - 0.4].forEach((x) => box(g, metal, 0.25, 1.3, 1.4, x, 0, 0));
  return g;
}

export function makeSwing() {
  const g = new THREE.Group();
  const metal = mat(0xd84a3a, { metalness: 0.3, roughness: 0.5 });
  box(g, metal, 9, 0.35, 0.35, 0, 6.2, 0);
  [-4.4, 4.4].forEach((x) => [-1.6, 1.6].forEach((z) => {
    const leg = cyl(g, metal, 0.18, 6.6, x, 0, z * 0.45, { seg: 6 });
    leg.rotation.x = -Math.atan2(z * 0.55, 6.2) * 1;
  }));
  const swings = [];
  [-1.8, 1.8].forEach((x) => {
    const p = grp(g, x, 6.2, 0);
    [-0.7, 0.7].forEach((z) => cyl(p, mat(0x888f96), 0.05, 4.4, 0, -4.4, z, { seg: 4 }));
    box(p, mat(0x1aa6b7), 1.9, 0.25, 1.1, 0, -4.7, 0);
    swings.push(p);
  });
  return { group: g, swings };
}

/* ---------- houses ---------- */
export function makeHouse({ w = 11, d = 18, h = 9, wall = 0xf1e2c4, roof = 0xb5532f, kind = 'house', label = '', labelBg = '#0b2a4a' } = {}) {
  const g = new THREE.Group();            // door faces +Z
  const wallM = mat(wall, { roughness: 0.9 });
  const roofM = mat(roof, { roughness: 0.7 });
  const trim = mat(0xffffff, { roughness: 0.6 });
  const doorM = mat(kind === 'house' ? 0x6b3f23 : 0x1aa6b7, { roughness: 0.6 });
  box(g, wallM, w, h, d, 0, 0, 0);
  if (kind === 'house') {
    const rh = 4.2;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.9, 0); s.lineTo(w / 2 + 0.9, 0); s.lineTo(0, rh); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d + 1.8, bevelEnabled: false });
    geo.translate(0, 0, -(d + 1.8) / 2);
    const m = new THREE.Mesh(geo, roofM); m.position.y = h; m.castShadow = m.receiveShadow = true; g.add(m);
    box(g, mat(0x8a3b2a), 1.2, 3, 1.2, w / 4, h + 1.6, -d / 4);
  } else {
    box(g, roofM, w + 0.8, 0.7, d + 0.8, 0, h, 0);
    box(g, trim, w + 0.8, 0.5, 0.2, 0, h + 0.7, d / 2 + 0.3);
  }
  // door, step, porch roof
  box(g, doorM, 2.4, 4.3, 0.3, 0, 0.3, d / 2 + 0.05);
  box(g, trim, 3.4, 0.3, 1.4, 0, 0, d / 2 + 0.7);
  box(g, trim, 3.8, 0.3, 1.8, 0, 4.9, d / 2 + 0.7);
  [-1.6, 1.6].forEach((x) => box(g, trim, 0.2, 4.6, 0.2, x, 0.3, d / 2 + 1.4));
  // windows
  const win = (x, y, z, ry) => {
    const wg = grp(g, x, y, z); wg.rotation.y = ry;
    box(wg, trim, 2.6, 2.4, 0.25, 0, 0, 0, { cast: false });
    box(wg, night.houseGlass, 2.2, 2.0, 0.3, 0, 0.2, 0.02, { cast: false });
    box(wg, trim, 2.2, 0.12, 0.34, 0, 1.15, 0.02, { cast: false });
  };
  [-3.6, 3.6].forEach((x) => win(x, 3.0, d / 2 + 0.05, 0));
  [-4.5, 1.5, 6].forEach((z) => { win(w / 2 + 0.05, 3.0, z, Math.PI / 2); win(-w / 2 - 0.05, 3.0, z, -Math.PI / 2); });
  if (label) {
    const m = new THREE.MeshStandardMaterial({ map: signTexture(label, { w: 384, h: 96, bg: labelBg, paw: false, size: 52 }) });
    plane(g, m, 6, 1.5, 0, h - 1.2, d / 2 + 0.2);
  }
  if (kind === 'police') {
    box(g, new THREE.MeshStandardMaterial({ color: 0xd62828, emissive: 0xd62828, emissiveIntensity: 0.4 }), 1.0, 0.6, 0.8, -0.8, h + 0.7, 0);
    box(g, new THREE.MeshStandardMaterial({ color: 0x2a6fdb, emissive: 0x2a6fdb, emissiveIntensity: 0.4 }), 1.0, 0.6, 0.8, 0.8, h + 0.7, 0);
  }
  if (kind === 'vet') {
    const m = new THREE.MeshStandardMaterial({ map: redCrossTexture('#1aa6b7'), roughness: 0.6 });
    const p = plane(g, m, 2.6, 2.6, 0, h + 2.2, d / 2 - 0.2);
    cyl(g, mat(0x1aa6b7), 0.15, 0.9, 0, h + 0.7, d / 2 - 0.25, { seg: 6 });
  }
  return g;
}
