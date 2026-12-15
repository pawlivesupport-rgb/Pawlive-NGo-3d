// Assembles the whole 120 x 80 cm board.
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, plane, place, wp, rng, rad } from './helpers.js';
import {
  groundMapTexture, plyEdgeTexture, pavingTexture, makeDisplay, signTexture, makeCanvas, toTex, phoneTexture,
} from './textures.js';
import { buildNGO } from './ngo.js';
import { buildFence } from './fence.js';
import { buildCompound } from './compound.js';
import { makeVan } from './van.js';
import { makeInjuredDog, makePerson, makeDog, makeCat, standPose } from './animals.js';
import { makeTree, makeBush, makeLamp, makeBench, makeSwing, makeHouse, night } from './props.js';

function textSprite(text, { size = 40, color = '#ff7a00', scale = 9 } = {}) {
  const c = makeCanvas(448, 72);
  const g = c.getContext('2d');
  g.font = `800 ${size}px "Segoe UI", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.strokeText(text, 224, 37);
  g.fillStyle = color; g.fillText(text, 224, 37);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTex(c), depthTest: false, transparent: true }));
  sp.scale.set(scale * 1.75, scale * 1.75 * (72 / 448), 1); sp.renderOrder = 20;
  return sp;
}

function buildDimensions() {
  const g = new THREE.Group();
  const lm = new THREE.LineBasicMaterial({ color: 0xff7a00, depthTest: false, transparent: true });
  const seg = (pts) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => wp(x, z, 0.35)));
    const l = new THREE.LineSegments(geo, lm); l.renderOrder = 19; g.add(l);
  };
  const dim = (x1, z1, x2, z2, label, off = [0, 0]) => {
    seg([[x1, z1], [x2, z2]]);
    const s = textSprite(label); s.position.copy(wp((x1 + x2) / 2 + off[0], (z1 + z2) / 2 + off[1], 1.5)); g.add(s);
  };
  dim(0, 83, 120, 83, '120 cm', [0, 2.5]);
  dim(-4, 0, -4, 80, '80 cm', [-6, 0]);
  dim(0, 78.4, 55, 78.4, 'left zone 55', [0, -2.6]);
  dim(55, 78.4, 80, 78.4, 'road 25', [0, -2.6]);
  dim(80, 78.4, 120, 78.4, 'right zone 40', [0, -2.6]);
  dim(4, 1.2, 50, 1.2, 'NGO 46 x 24', [0, 0.2]);
  seg([[4, 3], [50, 3], [50, 27], [4, 27], [4, 3]]);
  seg([[0, 30], [55, 30]]); seg([[0, 50], [55, 50]]);
  const t1 = textSprite('NGO zone 30 deep', { scale: 12 }); t1.position.copy(wp(27, 28.5, 1.5)); g.add(t1);
  const t2 = textSprite('feeding 20 deep', { scale: 12 }); t2.position.copy(wp(27, 49.0, 1.5)); g.add(t2);
  const t3 = textSprite('playground 30 deep', { scale: 12 }); t3.position.copy(wp(27, 62.5, 1.5)); g.add(t3);
  seg([[97.5, 64.9], [118, 64.9], [118, 78.3], [97.5, 78.3], [97.5, 64.9]]);
  const t4 = textSprite('park 21 x 14', { scale: 10 }); t4.position.copy(wp(107.5, 79.6, 1.5)); g.add(t4);
  g.visible = false;
  return g;
}

export function buildWorld() {
  const root = new THREE.Group();
  const updaters = [];

  /* ---------- plywood base ---------- */
  const edge = new THREE.MeshStandardMaterial({ map: plyEdgeTexture(), roughness: 0.85 });
  const top = new THREE.MeshStandardMaterial({ map: groundMapTexture(), roughness: 0.95 });
  const baseGeo = new THREE.BoxGeometry(120, 1.8, 80);
  const base = new THREE.Mesh(baseGeo, [edge, edge, top, edge, edge, edge]);
  base.position.y = -0.9; base.receiveShadow = true; base.castShadow = true; root.add(base);

  // raised footpaths along the main road
  const pave = pavingTexture();
  [[55, 0, 4, 80], [76, 0, 4, 52], [76, 62, 4, 18]].forEach(([x, z, w, d]) => {
    const t = pave.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 3, d / 3);
    const m = box(root, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), w, 0.5, d, 0, 0, 0);
    place(m, x + w / 2, z + d / 2, 0.25);
  });

  /* ---------- NGO building + fence + compound ---------- */
  const display = makeDisplay();
  const ngo = buildNGO({ display });
  root.add(ngo.root);
  const fence = buildFence(); root.add(fence.group);
  const compound = buildCompound(); root.add(compound.group); updaters.push(compound.update);

  /* ---------- rescue van, injured dog, person ---------- */
  const van = makeVan(); root.add(van.group);
  const person = makePerson(); root.add(person.group);
  place(person.group, 78.0, 66.0, 0.5); person.group.rotation.y = Math.PI;       // faces west, toward the dog
  person.screenMat.map = phoneTexture();
  const dog = makeInjuredDog(); root.add(dog.group);
  const dogHome = new THREE.Vector3();
  place(dog.group, 73.2, 66.4); dog.group.rotation.y = 0.35;
  dogHome.copy(dog.group.position);
  const flash = new THREE.PointLight(0xffffff, 0, 24, 1.2); flash.position.set(0, 0, 0);
  person.phone.add(flash);

  /* ---------- street lamps ---------- */
  const lamps = grp(root);
  [8, 28, 50, 74].forEach((z) => {
    const a = makeLamp({ dir: 1, y0: 0.5 }); place(a, 57, z); a.position.y = 0.5; lamps.add(a);
    const b = makeLamp({ dir: -1, y0: 0.5 }); place(b, 78, z); b.position.y = 0.5; lamps.add(b);
  });
  [92, 112].forEach((x) => { const l = makeLamp({ dir: 1, y0: 0, h: 9 }); place(l, x, 51.3); l.rotation.y = -Math.PI / 2; lamps.add(l); });
  [[88, 25.5], [106, 25.5]].forEach(([x, z]) => { const l = makeLamp({ dir: 1, y0: 0, h: 7, arm: 1.5 }); place(l, x, z); lamps.add(l); });
  [[107.2, 66.6], [107.2, 77.2]].forEach(([x, z]) => { const l = makeLamp({ dir: 1, y0: 0, h: 6.5, arm: 1.5 }); place(l, x, z); lamps.add(l); });
  // road sign
  {
    const s = grp(root); place(s, 57.2, 36.5, 0.5);
    cyl(s, mat(0x38414a, { metalness: 0.4 }), 0.18, 7, 0, 0, 0, { seg: 6 });
    const m = new THREE.MeshStandardMaterial({ map: signTexture('SLOW', { w: 256, h: 256, bg: '#f28c28', size: 58, paw: true, sub: 'ANIMALS' }), roughness: 0.5 });
    const p = plane(s, m, 3.6, 3.6, 0.1, 7.6, 0); p.rotation.y = Math.PI / 2;
  }

  /* ---------- housing area ---------- */
  const housing = grp(root);
  const H = (opts, x, z, ry = 0) => { const h = makeHouse(opts); place(h, x, z); h.rotation.y = ry; housing.add(h); return h; };
  H({ w: 11, d: 18, h: 10, wall: 0xf6e7c8, roof: 0xb5532f }, 87.5, 14);
  H({ w: 11, d: 18, h: 9, wall: 0xbfdcee, roof: 0x6b4a36 }, 100.5, 14);
  H({ w: 11, d: 18, h: 11, wall: 0xf3c9b0, roof: 0x4a5560 }, 113.5, 14);
  H({ w: 11, d: 18, h: 9.5, wall: 0xcfe8c9, roof: 0xc2693a }, 87.5, 37, Math.PI);
  const police = H({ w: 11, d: 18, h: 8.5, wall: 0xeef2f7, roof: 0x2a4d82, kind: 'police', label: 'POLICE', labelBg: '#0b2a4a' }, 100.5, 37, Math.PI);
  const vet = H({ w: 10, d: 18, h: 8.5, wall: 0xe6f6f7, roof: 0x1aa6b7, kind: 'vet', label: 'VET CLINIC', labelBg: '#1aa6b7' }, 113, 37, Math.PI);
  [[87.5, 2.4], [100.5, 2.4], [113.5, 2.4], [118.8, 48.4], [82, 48.6], [94, 48.6]].forEach(([x, z], i) => {
    const t = makeTree({ s: 0.85, seed: 40 + i }); place(t, x, z); root.add(t);
  });

  /* ---------- open lawn + small park ---------- */
  [[85, 72, 1.0, 'round'], [92, 77, 0.9, 'pine'], [100.5, 68, 1.0, 'round'], [100, 76.5, 0.9, 'round'], [116.5, 76.5, 0.9, 'pine']].forEach(([x, z, s, kind], i) => {
    const t = makeTree({ s, kind, seed: 60 + i }); place(t, x, z); root.add(t);
  });
  [[83, 66], [89, 67.5], [94, 74.5], [82, 78], [90.5, 79]].forEach(([x, z], i) => {
    const b = makeBush(0.9 + (i % 2) * 0.2, i % 2 ? 0x5fae54 : 0x3f8a43); place(b, x, z); root.add(b);
  });
  const bench = makeBench(5.4); place(bench, 102.6, 73.4); bench.rotation.y = Math.PI; root.add(bench);
  const bench2 = makeBench(5.4); place(bench2, 111, 72.6); root.add(bench2);
  const swing = makeSwing(); place(swing.group, 113.5, 75.6); root.add(swing.group);
  updaters.push((t) => { swing.swings.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.6 + i * 0.7) * 0.45; }); });
  // flowers
  {
    const R = rng(99);
    const fg = new THREE.SphereGeometry(0.28, 6, 5);
    const spots = [];
    while (spots.length < 70) {
      const x = 81 + R() * 38, z = 64 + R() * 15.5;
      const inPark = x > 96.5 && x < 119 && z > 63.9 && z < 79.3;
      if (inPark) {
        const onPath = Math.abs(x - 107.2) < 1.2 || Math.abs(z - 71.6) < 1.2;
        const inPond = ((x - 113) / 4) ** 2 + ((z - 68) / 2.6) ** 2 < 1;
        if (onPath || inPond || x < 97.8 || x > 117.8 || z < 65.2 || z > 78.1) continue;
      } else if (R() < 0.55) continue;
      spots.push([x, z]);
    }
    const inst = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), spots.length);
    const cols = [0xff6b6b, 0xffd166, 0xffffff, 0xc77dff, 0xff9f1c];
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    spots.forEach(([x, z], i) => { m4.setPosition(wp(x, z, 0.3)); inst.setMatrixAt(i, m4); inst.setColorAt(i, c.setHex(cols[i % cols.length])); });
    root.add(inst);
  }

  /* ---------- dimension overlay ---------- */
  const dims = buildDimensions(); root.add(dims);

  return {
    root, ngo, fence, compound, van, person, dog, dogHome, flash, lamps, housing, police, vet, dims, display,
    updaters, night,
  };
}
