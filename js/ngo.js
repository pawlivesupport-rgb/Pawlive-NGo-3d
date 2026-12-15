// The NGO building: MDF walls, V-shaped (butterfly) roof with solar modules, six interior spaces.
// Local building space: x 0..46 (west->east), z 0..24 (north->south), y up. Origin = board (4, 3).
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, plane, rad, place } from './helpers.js';
import {
  mdfTexture, solarTexture, signTexture, redCrossTexture, cautionTexture, drawPaw, makeCanvas, toTex,
} from './textures.js';
import { makeDog, makeCat, standPose } from './animals.js';

export const H = 10;            // wall height (cm)
const LOW = 1.0, HIGH = 6.4;    // V roof: valley height and high-edge height above the wall top (cm)
const SLOPE = (HIGH - LOW) / 13.8;
const EDGE = LOW + SLOPE * 12 - 0.1;   // north/south walls rise to meet the roof edges
const ORIGIN = { x: 4, z: 3 };  // board position of the building's NW corner

export function buildNGO({ display }) {
  const root = new THREE.Group();
  place(root, ORIGIN.x, ORIGIN.z);
  const ext = grp(root);      // exterior walls (scaled for the cut-away view)
  const inn = grp(root);      // interior walls
  const furn = grp(root);     // furniture (never scaled)
  const roofG = grp(root, 0, H, 0);

  const mdfExt = mat(0xffffff, { map: mdfTexture(false), roughness: 0.9 });
  const mdfInt = mat(0xffffff, { map: mdfTexture(true), roughness: 0.9 });
  const teal = mat(0x1aa6b7, { roughness: 0.6 });
  const navy = mat(0x0b2a4a, { roughness: 0.6 });
  const white = mat(0xf4f4f2, { roughness: 0.6 });
  const wood = mat(0xa9774a, { roughness: 0.8 });
  const lightWood = mat(0xd2a870, { roughness: 0.8 });
  const steel = mat(0xcdd5db, { roughness: 0.35, metalness: 0.6 });
  const darkMetal = mat(0x4a5258, { roughness: 0.45, metalness: 0.5 });
  const rubber = mat(0x1d1f22, { roughness: 0.9 });
  const orange = mat(0xf28c28, { roughness: 0.6 });
  const redM = mat(0xd62828, { roughness: 0.6 });
  const green = mat(0x2e8b57, { roughness: 0.55 });
  const roofMat = mat(0x2e4a66, { roughness: 0.55, metalness: 0.15 });
  const nightMats = [];   // { m, night } emissive switches for the day/night control

  const glass = new THREE.MeshStandardMaterial({
    color: 0xaee0ff, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.1,
    emissive: 0xffe2a0, emissiveIntensity: 0,
  });
  nightMats.push({ m: glass, night: 1.1 });

  /* ---------- wall helper ---------- */
  function wall(parent, m, axis, at, a, b, h, th, holes = []) {
    const sorted = [...holes].sort((p, q) => p.a - q.a);
    let cur = a;
    const seg = (s, e, y0, y1) => {
      if (e - s < 1e-3 || y1 - y0 < 1e-3) return;
      if (axis === 'x') box(parent, m, e - s, y1 - y0, th, (s + e) / 2, y0, at);
      else box(parent, m, th, y1 - y0, e - s, at, y0, (s + e) / 2);
    };
    for (const hole of sorted) {
      seg(cur, hole.a, 0, h);
      const isDoor = hole.kind === 'door';
      const y0 = isDoor ? 0 : (hole.sill ?? 3.2);
      const y1 = hole.top ?? (isDoor ? 7.4 : 7.2);
      if (!isDoor) seg(hole.a, hole.b, 0, y0);
      seg(hole.a, hole.b, y1, h);
      const mid = (hole.a + hole.b) / 2;
      if (!isDoor) {
        if (axis === 'x') {
          box(parent, glass, hole.b - hole.a - 0.3, y1 - y0 - 0.3, 0.12, mid, y0 + 0.15, at, { cast: false });
          box(parent, white, 0.2, y1 - y0, th + 0.15, mid, y0, at, { cast: false });
        } else {
          box(parent, glass, 0.12, y1 - y0 - 0.3, hole.b - hole.a - 0.3, at, y0 + 0.15, mid, { cast: false });
          box(parent, white, th + 0.15, y1 - y0, 0.2, at, y0, mid, { cast: false });
        }
      } else {
        // door frame (teal jambs)
        const fw = 0.28;
        if (axis === 'x') {
          box(parent, teal, fw, y1, th + 0.2, hole.a + fw / 2, 0, at);
          box(parent, teal, fw, y1, th + 0.2, hole.b - fw / 2, 0, at);
          box(parent, teal, hole.b - hole.a, fw, th + 0.2, mid, y1 - fw, at);
        } else {
          box(parent, teal, th + 0.2, y1, fw, at, 0, hole.a + fw / 2);
          box(parent, teal, th + 0.2, y1, fw, at, 0, hole.b - fw / 2);
          box(parent, teal, th + 0.2, fw, hole.b - hole.a, at, y1 - fw, mid);
        }
      }
      cur = hole.b;
    }
    seg(cur, b, 0, h);
  }

  /* ---------- exterior walls ---------- */
  const T = 0.7;
  const HN = H + EDGE;
  wall(ext, mdfExt, 'x', 0, -T / 2, 46 + T / 2, HN, T, [
    { a: 5, b: 11, kind: 'win' }, { a: 20, b: 26, kind: 'win' }, { a: 36, b: 42, kind: 'win' }]);
  wall(ext, mdfExt, 'x', 24, -T / 2, 46 + T / 2, HN, T, [
    { a: 5, b: 11, kind: 'win' }, { a: 22, b: 28, kind: 'door' }, { a: 34, b: 40, kind: 'win' }]);
  wall(ext, mdfExt, 'z', 0, T / 2, 24 - T / 2, H, T, [
    { a: 4, b: 8, kind: 'win' }, { a: 16, b: 20, kind: 'win' }]);
  wall(ext, mdfExt, 'z', 46, T / 2, 24 - T / 2, H, T, [
    { a: 2, b: 5.5, kind: 'win' }, { a: 8, b: 16, kind: 'door', top: 7.6 }, { a: 18.5, b: 22, kind: 'win' }]);

  // V-shaped bands on the east/west walls so the wall top follows the V roof
  const vShape = new THREE.Shape();
  const edgeY = LOW + SLOPE * 12.35;
  vShape.moveTo(-0.35, 0); vShape.lineTo(-0.35, edgeY); vShape.lineTo(12, LOW); vShape.lineTo(24.35, edgeY); vShape.lineTo(24.35, 0); vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, { depth: T, bevelEnabled: false });
  vGeo.rotateY(-Math.PI / 2); vGeo.translate(T / 2, 0, 0);
  [0, 46].forEach((x) => {
    const m = new THREE.Mesh(vGeo, mdfExt); m.position.set(x, H, 0); m.castShadow = m.receiveShadow = true; ext.add(m);
  });
  // base skirting
  box(ext, navy, 47.4, 0.5, 0.3, 23, 0, -0.5, { cast: false });
  box(ext, navy, 47.4, 0.5, 0.3, 23, 0, 24.5, { cast: false });

  /* ---------- interior walls ---------- */
  const IT = 0.4;
  wall(inn, mdfInt, 'z', 30, 0, 24, H, IT, [{ a: 4, b: 8, kind: 'door' }, { a: 15, b: 19, kind: 'door' }]);
  wall(inn, mdfInt, 'z', 16, 0, 24, H, IT, [{ a: 4, b: 8, kind: 'door' }, { a: 16.5, b: 19.5, kind: 'door' }]);
  wall(inn, mdfInt, 'x', 12, 0, 30, H, IT, [{ a: 21, b: 26, kind: 'door' }]);

  /* ---------- entrance: open double doors + sign ---------- */
  [[8, 1.15], [16, -1.15]].forEach(([hz, ang]) => {
    const pivot = grp(ext, 46.35, 0, hz);
    const dir = hz === 8 ? 1 : -1;
    box(pivot, teal, 0.3, 7.3, 3.7, 0, 0, dir * 1.85);
    box(pivot, glass, 0.12, 2.6, 2.4, 0.15, 3.4, dir * 1.85, { cast: false });
    pivot.rotation.y = ang * 0.9;
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTexture('PAWLIVE NGO', { w: 640, h: 128, bg: '#0b2a4a', size: 62 }), roughness: 0.5,
    emissive: 0xffffff, emissiveIntensity: 0,
  });
  signMat.emissiveMap = signMat.map;
  nightMats.push({ m: signMat, night: 0.7 });
  box(ext, signMat, 0.4, 2.3, 11.5, 46.55, 7.8, 12);

  /* ---------- V-shaped roof ---------- */
  const OV = 1.8, OV2 = 25.8;
  const span = 12 - -OV;                      // 13.8
  const Lr = Math.hypot(span, HIGH - LOW);
  const th = Math.atan2(HIGH - LOW, span);
  const roofW = 49.4;
  const solarMat = new THREE.MeshStandardMaterial({
    map: solarTexture(), roughness: 0.25, metalness: 0.35, emissive: 0x0a1b3a, emissiveIntensity: 0.25,
  });
  const panels = [];
  [[1, (OV * -1 + 12) / 2], [-1, 12 + (OV2 - 12) / 2]].forEach(([sgn, zc]) => {
    const pg = grp(roofG, 23, (LOW + HIGH) / 2 + 0.3, zc);
    pg.rotation.x = th * sgn;
    box(pg, roofMat, roofW, 0.5, Lr, 0, -0.25, 0);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      box(pg, solarMat, 8, 0.28, 6.2, -18 + i * 9, 0.25, (j ? 3.5 : -3.5));
    }
    panels.push(pg);
  });
  // white fascia on the two high edges + valley gutter
  box(roofG, white, roofW, 0.9, 0.45, 23, HIGH - 0.2, -OV - 0.05);
  box(roofG, white, roofW, 0.9, 0.45, 23, HIGH - 0.2, OV2 + 0.05);
  box(roofG, steel, 46.6, 0.5, 1.5, 23, LOW - 0.3, 12);
  // beacon on the valley (flashes when a case is created)
  cyl(roofG, darkMetal, 0.3, 1.8, 23, LOW + 0.2, 12);
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff9f1c, emissive: 0xff7a00, emissiveIntensity: 0.12, roughness: 0.3 });
  const dome = sph(roofG, beaconMat, 0.95, 23, LOW + 2.4, 12);
  const beaconLight = new THREE.PointLight(0xff8a1c, 0, 40, 1.4);
  beaconLight.position.set(23, LOW + 3.0, 12); roofG.add(beaconLight);

  /* ---------- battery & charge controller on the north wall (outside) ---------- */
  const batt = grp(ext, 14.5, 0, -1.7);
  box(batt, white, 5.2, 3.6, 1.9, 0, 0, 0);
  box(batt, navy, 4.6, 1.2, 0.1, 0, 2.0, 0.98, { cast: false });
  [-1.4, 0, 1.4].forEach((x, i) => sph(batt, new THREE.MeshBasicMaterial({ color: [0x3ddc97, 0x3ddc97, 0xf2c230][i] }), 0.17, x, 1.0, 0.98, { seg: 8, cast: false }));

  /* ======================== INTERIOR ======================== */
  const lights = [];
  const rooms = [];
  const addRoom = (id, name, cx, cz, note) => rooms.push({ id, name, note, local: new THREE.Vector3(cx, 5, cz) });
  const addLight = (x, z, i = 26) => {
    const l = new THREE.PointLight(0xffe4b0, 0, 22, 1.6); l.position.set(x, H - 1.2, z); furn.add(l); lights.push({ l, i });
  };

  // ---- 1. Gate / lobby + reception counter ----
  addRoom('lobby', 'Gate and reception', 38, 12);
  box(furn, teal, 2.4, 3.9, 10, 36.7, 0, 16);
  box(furn, lightWood, 3.0, 0.35, 10.6, 36.7, 3.9, 16);
  const counterSign = new THREE.MeshStandardMaterial({ map: signTexture('RECEPTION', { w: 512, h: 128, bg: '#0b2a4a', size: 54, paw: false }) });
  const cs = plane(furn, counterSign, 8, 2, 37.95, 2.0, 16); cs.rotation.y = Math.PI / 2;
  box(furn, darkMetal, 0.25, 1.6, 2.4, 36.0, 4.25, 18.2);
  const mon = plane(furn, new THREE.MeshBasicMaterial({ color: 0x3ddc97 }), 2.1, 1.3, 35.86, 5.05, 18.2); mon.rotation.y = -Math.PI / 2;
  box(furn, white, 0.9, 0.12, 2.2, 36.6, 4.25, 15.4);
  cyl(furn, mat(0xd4a017, { metalness: 0.7, roughness: 0.3 }), 0.4, 0.3, 37.0, 4.25, 13);
  // staff chair
  box(furn, navy, 1.8, 0.3, 1.8, 33.6, 1.6, 16.5);
  box(furn, navy, 0.3, 1.7, 1.8, 32.8, 1.9, 16.5);
  [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([dx, dz]) => cyl(furn, darkMetal, 0.1, 1.6, 33.6 + dx, 0, 16.5 + dz, { seg: 6 }));
  // waiting bench
  box(furn, wood, 8, 0.5, 1.9, 40, 1.4, 1.9);
  box(furn, wood, 8, 1.8, 0.25, 40, 1.9, 0.75);
  [36.4, 43.6].forEach((x) => box(furn, darkMetal, 0.3, 1.4, 1.7, x, 0, 1.9));
  // plant
  cyl(furn, mat(0xb5553a), 0.85, 1.3, 44.4, 0, 21.8, { seg: 10 });
  sph(furn, mat(0x3f9d4a), 1.3, 44.4, 2.7, 21.8, { sy: 1.2 });
  sph(furn, mat(0x57b45e), 0.8, 44.9, 3.3, 22.2);
  // paw welcome mat is in the ground map; live dashboard screen on the west wall of the lobby
  box(furn, navy, 0.2, 3.5, 6.6, 30.3, 4.7, 11.5, { cast: false });
  const screen = plane(furn, new THREE.MeshBasicMaterial({ map: display.tex }), 6.2, 3.1, 30.42, 6.4, 11.5);
  screen.rotation.y = Math.PI / 2;
  addLight(38, 12, 34);

  // ---- 2. Staff room ----
  addRoom('staff', 'Staff room', 8, 6);
  cyl(furn, wood, 2.1, 0.3, 7, 2.5, 6, { seg: 20 });
  cyl(furn, darkMetal, 0.3, 2.5, 7, 0, 6, { seg: 8 });
  [[0, 3.2], [0, -3.2], [3.2, 0], [-3.2, 0]].forEach(([dx, dz], i) => {
    box(furn, i < 2 ? navy : teal, 1.5, 0.3, 1.5, 7 + dx, 1.5, 6 + dz);
    [[-.55, -.55], [.55, -.55], [-.55, .55], [.55, .55]].forEach(([a, b]) => cyl(furn, darkMetal, 0.09, 1.5, 7 + dx + a, 0, 6 + dz + b, { seg: 6 }));
  });
  cyl(furn, white, 0.28, 0.5, 6.2, 2.8, 5.4, { seg: 8 }); cyl(furn, orange, 0.28, 0.5, 7.7, 2.8, 6.8, { seg: 8 });
  box(furn, darkMetal, 1.4, 0.08, 1.0, 7.0, 2.8, 6.0);
  [2, 4.2, 6.4].forEach((x) => {
    box(furn, steel, 2.0, 7, 1.6, x, 0, 11.0);
    box(furn, darkMetal, 1.7, 0.08, 0.08, x, 5.2, 10.18); box(furn, darkMetal, 0.2, 0.2, 0.08, x + 0.6, 3.6, 10.15);
  });
  box(furn, white, 2.4, 6, 2.2, 13.6, 0, 10.7);
  box(furn, darkMetal, 0.1, 1.2, 0.1, 12.5, 2.5, 9.55);
  box(furn, white, 3.2, 2.2, 0.12, 14, 4.3, 0.55);
  box(furn, redM, 3.2, 0.12, 0.14, 14, 4.2, 0.55);
  addLight(8, 6, 22);

  // ---- 3. Emergency treatment room ----
  addRoom('treat', 'Emergency treatment room', 23, 6);
  [19.9, 26.1].forEach((x) => box(furn, darkMetal, 0.6, 2.8, 3.0, x, 0, 6));
  box(furn, steel, 8.2, 0.45, 3.8, 23, 2.8, 6);
  box(furn, teal, 7.4, 0.22, 3.2, 23, 3.25, 6);
  cyl(furn, darkMetal, 0.2, 8.2, 28, 0, 3.4, { seg: 8 });
  box(furn, darkMetal, 5.2, 0.22, 0.22, 25.4, 8.0, 3.4);
  const lampHead = cyl(furn, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6dd, emissiveIntensity: 0.35 }), 1.3, 0.4, 22.9, 7.55, 4.6, { seg: 20 });
  box(furn, darkMetal, 0.2, 0.6, 0.2, 22.9, 7.9, 4.0);
  box(furn, white, 4, 7, 1.8, 19.3, 0, 1.3);
  const cross = plane(furn, new THREE.MeshStandardMaterial({ map: redCrossTexture() }), 1.8, 1.8, 19.3, 4.8, 2.24);
  box(furn, darkMetal, 3.6, 0.08, 0.05, 19.3, 3.0, 2.23);
  cyl(furn, green, 0.6, 4.2, 28.5, 0, 2.2, { seg: 14 });
  sph(furn, darkMetal, 0.38, 28.5, 4.4, 2.2, { seg: 8 });
  cyl(furn, steel, 0.09, 6.6, 19.6, 0, 10, { seg: 6 });
  box(furn, steel, 1.5, 0.09, 0.09, 19.6, 6.5, 10);
  box(furn, mat(0xcfe9ff, { transparent: true, opacity: 0.8 }), 0.7, 1.2, 0.3, 19.6, 5.3, 10);
  box(furn, white, 1.8, 2.8, 1.8, 28.2, 0, 9.5); box(furn, darkMetal, 1.5, 1.0, 0.1, 28.2, 1.4, 8.54);
  plane(furn, new THREE.MeshBasicMaterial({ color: 0x3ddc97 }), 1.3, 0.8, 28.2, 2.0, 8.57);
  addLight(23, 6, 30);

  // ---- 4. Animal admit room ----
  addRoom('admit', 'Animal admit room', 23, 18);
  box(furn, steel, 4.6, 0.45, 3.4, 21.4, 0, 15.6);
  box(furn, darkMetal, 0.6, 2.4, 1.0, 19.5, 0, 15.6); box(furn, mat(0x111111), 0.12, 0.7, 0.9, 19.15, 1.6, 15.6);
  [0, 2.0].forEach((y) => {
    box(furn, mat(0x6b7a86), 2.4, 2.0, 3.2, 18.4, y, 22.0);
    box(furn, darkMetal, 0.1, 1.5, 2.6, 18.4, y + 0.25, 20.35, { cast: false });
  });
  box(furn, steel, 6.2, 0.35, 2.4, 24.5, 1.7, 18);
  box(furn, white, 5.8, 0.2, 2.1, 24.5, 2.05, 18);
  [[-2.6, -0.9], [2.6, -0.9], [-2.6, 0.9], [2.6, 0.9]].forEach(([a, b]) => {
    cyl(furn, darkMetal, 0.12, 1.5, 24.5 + a, 0.2, 18 + b, { seg: 6 });
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), rubber); w.rotation.x = Math.PI / 2; w.position.set(24.5 + a, 0.3, 18 + b); furn.add(w);
  });
  box(furn, wood, 1.6, 2.6, 5, 29, 0, 15.5); box(furn, white, 0.5, 0.06, 0.8, 28.7, 2.6, 15.0);
  addLight(23, 18, 28);

  // ---- 5. Caged room for aggressive animals ----
  addRoom('cage', 'Caged room (aggressive animals)', 8, 18);
  const cageDefs = [];
  [[0.6, 12.6, 1], [5.6, 12.6, 1], [10.6, 12.6, 1], [0.6, 20.3, -1], [5.6, 20.3, -1], [10.6, 20.3, -1]].forEach(([x, z, face]) => {
    const w = 4.4, d = 3.4, hh = 3.7;
    const g = grp(furn, x + w / 2, 0, z + d / 2);
    box(g, darkMetal, w, 0.3, d, 0, 0, 0);
    // top rails
    [[w, 0.12, 0.12, 0, hh, -d / 2 + 0.06], [w, 0.12, 0.12, 0, hh, d / 2 - 0.06], [0.12, 0.12, d, -w / 2 + 0.06, hh, 0], [0.12, 0.12, d, w / 2 - 0.06, hh, 0]]
      .forEach(([bw, bh, bd, bx, by, bz]) => box(g, darkMetal, bw, bh, bd, bx, by, bz, { cast: false }));
    // front bars (aisle side) + side bars
    const fz = face * (d / 2 - 0.06);
    for (let i = 0; i < 9; i++) cyl(g, darkMetal, 0.07, hh - 0.3, -w / 2 + 0.3 + i * (w - 0.6) / 8, 0.3, fz, { seg: 5, cast: false });
    [-w / 2 + 0.06, w / 2 - 0.06].forEach((sx) => { for (let i = 0; i < 4; i++) cyl(g, darkMetal, 0.07, hh - 0.3, sx, 0.3, -d / 2 + 0.4 + i * (d - 0.8) / 3, { seg: 5, cast: false }); });
    box(g, redM, 0.3, 0.3, 0.15, w / 2 - 0.5, 1.6, fz + face * 0.1, { cast: false });
    g.userData.face = face;
    cageDefs.push(g);
  });
  // animals inside the cages
  const cageAnimals = [];
  const put = (obj, g, ry, y = 0.3) => { obj.group.position.set(0, y, 0); obj.group.rotation.y = ry; g.add(obj.group); cageAnimals.push(obj); };
  const d1 = makeDog({ fur: 0x2d2a28, patch: 0x6b625a, size: 0.72 }); standPose(d1); put(d1, cageDefs[0], Math.PI, 0.3);
  const d2 = makeDog({ fur: 0x8a6a45, patch: 0xf0e2c8, size: 0.74 }); standPose(d2); put(d2, cageDefs[2], 0, 0.3);
  const d3 = makeDog({ fur: 0xb9b2a6, patch: 0xffffff, size: 0.7, earType: 'point' }); standPose(d3); put(d3, cageDefs[3], 0, 0.3);
  const d4 = makeDog({ fur: 0x3a2f2a, patch: 0xc8a37a, size: 0.74 }); standPose(d4); put(d4, cageDefs[5], Math.PI, 0.3);
  const c1 = makeCat({ fur: 0xd8a35a, size: 0.8 }); c1.group.position.set(0, 0.3, 0); cageDefs[1].add(c1.group);
  const cautionM = new THREE.MeshStandardMaterial({ map: cautionTexture() });
  plane(furn, cautionM, 4.2, 2.1, 12, 5.8, 12.26);
  addLight(8, 18, 24);

  // ---- Gate pad lights (entrance lamp) ----
  const porch = sph(ext, new THREE.MeshBasicMaterial({ color: 0xfff1c9 }), 0.35, 47.2, 8.6, 5.3, { seg: 8, cast: false });

  return {
    root, ext, inn, furn, roofG, panels, glass, signMat, nightMats, lights, rooms,
    beacon: { dome, mat: beaconMat, light: beaconLight },
    cageAnimals, screen, lampHead,
    // handy local anchors (building space)
    anchors: {
      treatTable: new THREE.Vector3(23, 3.5, 6),
      door: new THREE.Vector3(46, 4, 12),
      roofCentre: new THREE.Vector3(23, H + 3, 12),
      solar: new THREE.Vector3(23, H + 4, 5.5),
      battery: new THREE.Vector3(14.5, 2, -1.7),
      counter: new THREE.Vector3(36.7, 5, 16),
      cages: new THREE.Vector3(8, 4, 18),
    },
  };
}
