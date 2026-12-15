// NGO outdoor area: feeding area (20 cm deep) and playground (30 cm deep) with animals.
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, plane, place, rad } from './helpers.js';
import { makeDog, makeCat, walkPose, standPose } from './animals.js';
import { makeTree } from './props.js';
import { signTexture } from './textures.js';

function restPose(d) {
  d.rig.position.y = -0.62;
  d.legs.fl.rotation.z = 1.5; d.legs.fr.rotation.z = 1.5;
  d.legs.bl.rotation.z = -1.0; d.legs.br.rotation.z = -1.0;
  d.head.rotation.z = 0.12; d.tail.rotation.z = 1.3;
}

function signPost(parent, text, x, z, w = 9) {
  const g = grp(parent);
  place(g, x, z);
  const wood = mat(0x8a5a33);
  cyl(g, wood, 0.22, 4.6, -w / 2 + 0.6, 0, 0, { seg: 6 }); cyl(g, wood, 0.22, 4.6, w / 2 - 0.6, 0, 0, { seg: 6 });
  const m = new THREE.MeshStandardMaterial({ map: signTexture(text, { w: 512, h: 128, bg: '#f28c28', size: 52, paw: false }), roughness: 0.6 });
  box(g, mat(0x6b4426), w, 2.1, 0.25, 0, 2.5, 0);
  plane(g, m, w - 0.4, 1.7, 0, 3.55, 0.14);
  return g;
}

export function buildCompound() {
  const group = new THREE.Group();
  const steel = mat(0xcdd5db, { roughness: 0.3, metalness: 0.6 });
  const kibble = mat(0x7a4a2a, { roughness: 1 });
  const water = new THREE.MeshStandardMaterial({ color: 0x4fb4e6, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
  const stickWood = mat(0xe5cd9b, { roughness: 0.85 });
  const teal = mat(0x1aa6b7, { roughness: 0.6 });

  /* ---------------- FEEDING AREA (z 30-50) ---------------- */
  signPost(group, 'FEEDING AREA', 14, 31.2);
  const feeders = [];
  [[9, 0xc98b4f, 0xfff4e6], [22, 0x2b2b2d, 0xffffff], [35, 0xe0c590, 0x8a5a2b]].forEach(([x, fur, patch], i) => {
    const m = box(group, mat(0x2d6a74, { roughness: 0.9 }), 8.6, 0.12, 6.4, 0, 0, 0); place(m, x + 1.1, 40.4, 0.06);
    const d = makeDog({ fur, patch, size: 1.0, earType: i === 1 ? 'point' : 'flop' });
    place(d.group, x, 40.2); standPose(d); group.add(d.group); feeders.push(d);
    const b1 = grp(group); place(b1, x + 3.4, 39.2, 0.12);
    cyl(b1, steel, 0.95, 0.55, 0, 0, 0, { seg: 18, rt: 1.15 }); sph(b1, kibble, 0.85, 0, 0.5, 0, { sy: 0.4, seg: 10 });
    const b2 = grp(group); place(b2, x + 3.4, 42.0, 0.12);
    cyl(b2, steel, 0.95, 0.55, 0, 0, 0, { seg: 18, rt: 1.15 }); cyl(b2, water, 0.85, 0.05, 0, 0.5, 0, { seg: 18 });
  });
  // water station
  {
    const w = grp(group); place(w, 50, 46);
    [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([a, b]) => cyl(w, mat(0x6b4426), 0.2, 2.4, a, 0, b, { seg: 6 }));
    box(w, mat(0x6b4426), 3.4, 0.25, 3.4, 0, 2.4, 0);
    cyl(w, teal, 1.4, 3.6, 0, 2.65, 0, { seg: 20 });
    cyl(w, steel, 0.12, 0.8, 1.4, 3.0, 0, { seg: 6 });
    box(w, steel, 3.0, 0.3, 1.8, 2.8, 0.2, 0);
    cyl(w, water, 1.0, 0.05, 2.8, 0.5, 0, { seg: 14 });
  }
  // shade canopy made of stick slats
  {
    const c = grp(group); place(c, 47, 35);
    [[-4.6, -3.2], [4.6, -3.2], [-4.6, 3.2], [4.6, 3.2]].forEach(([a, b]) => box(c, stickWood, 0.9, 6.2, 0.9, a, 0, b));
    [-3.2, 3.2].forEach((z) => box(c, mat(0xc9ad76), 10.6, 0.5, 0.6, 0, 6.0, z));
    for (let i = 0; i < 7; i++) box(c, stickWood, 0.9, 0.22, 7.6, -4.5 + i * 1.5, 6.5, 0);
    box(c, mat(0xb27a45), 3.6, 1.6, 2.0, -2.6, 0, -1.8);          // food storage bins
    box(c, mat(0x1aa6b7), 3.0, 1.2, 2.0, 2.2, 0, -2.0);
    sph(c, mat(0xe9dcc2), 1.0, 2.8, 1.0, 1.5, { sy: 0.8 });       // food sack
  }
  const cat1 = makeCat({ fur: 0xd8a35a }); place(cat1.group, 46, 37.3); cat1.group.rotation.y = -Math.PI / 2 - 0.4; group.add(cat1.group);

  /* ---------------- PLAYGROUND (z 50-80) ---------------- */
  signPost(group, 'PLAYGROUND', 14, 52.2);
  // trees
  const t1 = makeTree({ s: 1.1, seed: 3 }); place(t1, 5, 54); group.add(t1);
  const t2 = makeTree({ s: 1.0, seed: 8, kind: 'pine' }); place(t2, 51, 77.5); group.add(t2);
  // seesaw with two puppies
  const see = grp(group); place(see, 9, 58);
  box(see, mat(0xd84a3a), 1.6, 1.6, 1.6, 0, 0, 0);
  const plank = grp(see, 0, 1.6, 0);
  box(plank, mat(0x1aa6b7), 11, 0.4, 1.8, 0, -0.2, 0);
  const sp1 = makeDog({ fur: 0xe0b074, patch: 0xffffff, size: 0.5 }); sp1.group.position.set(-3.6, 0.2, 0); standPose(sp1); plank.add(sp1.group);
  const sp2 = makeDog({ fur: 0x4b3a2f, patch: 0xd8c6a8, size: 0.5 }); sp2.group.position.set(3.6, 0.2, 0); sp2.group.rotation.y = Math.PI; standPose(sp2); plank.add(sp2.group);
  // tunnel + peeking puppy
  {
    const tg = new THREE.CylinderGeometry(2.7, 2.7, 9, 22, 1, true, 0, Math.PI);
    tg.rotateZ(Math.PI / 2);
    const tm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0xf28c28, roughness: 0.6, side: THREE.DoubleSide }));
    tm.castShadow = tm.receiveShadow = true; place(tm, 45, 58); group.add(tm);
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.12, 6, 18, Math.PI), mat(0xffffff));
      ring.position.set(0, 0, 0); ring.rotation.y = Math.PI / 2; ring.position.set(-3.6 + i * 2.4, 0, 0); tm.add(ring);
    }
  }
  const peek = makeDog({ fur: 0xcaa06a, patch: 0xfff4e6, size: 0.62 }); place(peek.group, 40, 58); group.add(peek.group);
  // hurdles + weave poles
  [30, 41].forEach((x) => {
    const h = grp(group); place(h, x, 74.5);
    cyl(h, mat(0xffffff), 0.2, 3.2, 0, 0, -2.6, { seg: 6 }); cyl(h, mat(0xffffff), 0.2, 3.2, 0, 0, 2.6, { seg: 6 });
    box(h, mat(0xd62828), 0.3, 0.35, 5.6, 0, 2.7, 0);
  });
  for (let i = 0; i < 6; i++) { const p = cyl(group, mat(i % 2 ? 0xf28c28 : 0xffffff), 0.17, 3.2, 0, 0, 0, { seg: 6 }); place(p, 5 + i * 2.1, 77, 1.6); }
  // cat platform + cat
  box(group, mat(0xb27a45), 4.4, 2.4, 4.4, 0, 0, 0).position.copy(new THREE.Vector3(50 - 60, 1.2, 68 - 40));
  const cat2 = makeCat({ fur: 0x8f8f94 }); place(cat2.group, 50, 68, 2.4); cat2.group.rotation.y = -Math.PI / 2 - 0.3; group.add(cat2.group);
  // resting dog on a mat
  box(group, mat(0x2d6a74), 6.2, 0.12, 4.2, 0, 0, 0).position.copy(new THREE.Vector3(8 - 60, 0.06, 70.5 - 40));
  const rest = makeDog({ fur: 0xb98d5a, patch: 0xffffff, size: 0.9 }); place(rest.group, 8, 70.5); rest.group.rotation.y = 0.5; restPose(rest); group.add(rest.group);
  // running dog, ball + puppy, jumper
  const runner = makeDog({ fur: 0x6b4a32, patch: 0xf4e7d0, size: 0.95 }); group.add(runner.group);
  const jumper = makeDog({ fur: 0xe8e0d2, patch: 0x9a6b3c, size: 0.9, earType: 'point' }); group.add(jumper.group);
  const ball = sph(group, mat(0xf2c230, { roughness: 0.4 }), 0.75, 0, 0, 0);
  const puppy = makeDog({ fur: 0xd9a35f, patch: 0xffffff, size: 0.55 }); place(puppy.group, 20, 67); group.add(puppy.group);
  const puppyPos = new THREE.Vector2(20, 67);

  function update(t, dt) {
    feeders.forEach((d, i) => { d.head.rotation.z = -0.62 + Math.sin(t * 5 + i * 2) * 0.14; d.tail.rotation.y = Math.sin(t * 8 + i) * 0.5; });
    cat1.tail.rotation.y = Math.sin(t * 2.0) * 0.5; cat1.head.rotation.y = Math.sin(t * 0.6) * 0.5;
    cat2.tail.rotation.y = Math.sin(t * 2.4 + 1) * 0.5; cat2.head.rotation.y = Math.sin(t * 0.7 + 1) * 0.6;
    // runner around the track
    const a = t * 0.75;
    const rx = 22 + 10.4 * Math.cos(a), rz = 67 + 6.6 * Math.sin(a);
    place(runner.group, rx, rz); runner.group.rotation.y = Math.atan2(-(6.6 * Math.cos(a)), -(10.4 * Math.sin(a)));
    walkPose(runner, t * 13, 0.85);
    // ball + puppy chase
    const bx = 22 + 5 * Math.sin(t * 0.9), bz = 67 + 2.6 * Math.sin(t * 1.7);
    place(ball, bx, bz, 0.75 + Math.abs(Math.sin(t * 4)) * 0.9);
    const dx = bx - puppyPos.x, dz = bz - puppyPos.y;
    const dist = Math.hypot(dx, dz);
    const k = 1 - Math.exp(-dt * 2.4);
    puppyPos.x += dx * k; puppyPos.y += dz * k;
    place(puppy.group, puppyPos.x, puppyPos.y);
    if (dist > 0.4) puppy.group.rotation.y = Math.atan2(-dz, dx);
    walkPose(puppy, t * 14, dist > 0.6 ? 0.8 : 0.1);
    // jumper over the hurdles
    const jx = 35.5 + 10 * Math.sin(t * 0.6);
    const jv = Math.cos(t * 0.6);
    const hop = (c) => Math.max(0, 1 - Math.pow((jx - c) / 1.7, 2)) * 2.6;
    place(jumper.group, jx, 74.5, hop(30) + hop(41));
    jumper.group.rotation.y = jv > 0 ? 0 : Math.PI;
    walkPose(jumper, t * 12, 0.85);
    // tunnel peeker
    const px = 40.6 + 2.8 * Math.sin(t * 0.8);
    place(peek.group, px, 58); peek.group.rotation.y = Math.cos(t * 0.8) > 0 ? 0 : Math.PI;
    walkPose(peek, t * 9, 0.55);
    // seesaw
    plank.rotation.z = Math.sin(t * 1.3) * 0.2;
    sp1.head.rotation.z = Math.sin(t * 3) * 0.1;
    // sleeping dog breathes
    rest.rig.scale.y = 1 + Math.sin(t * 1.8) * 0.025;
  }
  return { group, update };
}
