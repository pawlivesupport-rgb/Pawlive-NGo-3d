// Boundary of the NGO compound made of ice-cream (craft) sticks.
import * as THREE from 'three';
import { mat, box, grp, rng, place, wp } from './helpers.js';

const PITCH = 1.15;       // spacing of the vertical sticks (stick 0.9 wide + 0.25 gap)
const STICK_H = 5.4;      // vertical sticks, about 5-6 cm after cutting
const X0 = 0.5, X1 = 54.5, Z0 = 0.5, Z1 = 79.5;
const GATE_A = 11, GATE_B = 23;

function stickGeometry() {
  const w = 0.9, r = 0.45;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, STICK_H - r);
  s.absarc(0, STICK_H - r, r, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -0.11);
  return g;
}

export function buildFence() {
  const group = new THREE.Group();
  const R = rng(21);
  const birch = [0xecd6a8, 0xe5cb98, 0xf1deb4, 0xdcc08a, 0xe8d09f];
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const sGeo = stickGeometry();

  // collect vertical stick positions
  const pos = [];
  const along = (a, b, fixed, axis, rotY) => {
    for (let v = a; v <= b + 0.01; v += PITCH) pos.push(axis === 'x' ? [v, fixed, rotY] : [fixed, v, rotY]);
  };
  along(X0, X1, Z0, 'x', 0);
  along(X0, X1, Z1, 'x', 0);
  along(Z0 + 1, Z1 - 1, X0, 'z', Math.PI / 2);
  along(Z0 + 1, GATE_A - 0.8, X1, 'z', Math.PI / 2);
  along(GATE_B + 0.8, Z1 - 1, X1, 'z', Math.PI / 2);

  const inst = new THREE.InstancedMesh(sGeo, stickMat, pos.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), c = new THREE.Color();
  pos.forEach(([x, z, ry], i) => {
    e.set(0, ry, (R() - 0.5) * 0.04); q.setFromEuler(e);
    sc.set(1, 0.96 + R() * 0.08, 1);
    m4.compose(wp(x, z, 0), q, sc);
    inst.setMatrixAt(i, m4);
    c.setHex(birch[Math.floor(R() * birch.length)]); c.offsetHSL(0, 0, (R() - 0.5) * 0.04);
    inst.setColorAt(i, c);
  });
  inst.castShadow = inst.receiveShadow = true;
  group.add(inst);

  // horizontal rails made of stick-length pieces (about 11.4 cm each)
  const railGeo = new THREE.BoxGeometry(1, 0.9, 0.22);
  const rails = [];
  const railRun = (a, b, fixed, axis) => {
    for (const y of [1.5, 3.9]) {
      let cur = a;
      while (cur < b - 0.2) {
        const len = Math.min(11.3, b - cur);
        const mid = cur + len / 2;
        rails.push(axis === 'x' ? [mid, fixed, len, y, 0] : [fixed, mid, len, y, Math.PI / 2]);
        cur += len + 0.1;
      }
    }
  };
  railRun(X0 - 0.4, X1 + 0.4, Z0 + 0.22, 'x');
  railRun(X0 - 0.4, X1 + 0.4, Z1 - 0.22, 'x');
  railRun(Z0, Z1, X0 + 0.22, 'z');
  railRun(Z0, GATE_A - 0.4, X1 - 0.22, 'z');
  railRun(GATE_B + 0.4, Z1, X1 - 0.22, 'z');
  const rInst = new THREE.InstancedMesh(railGeo, stickMat, rails.length);
  rails.forEach(([x, z, len, y, ry], i) => {
    e.set(0, ry, 0); q.setFromEuler(e); sc.set(len, 1, 1);
    m4.compose(wp(x, z, y), q, sc); rInst.setMatrixAt(i, m4);
    c.setHex(birch[Math.floor(R() * birch.length)]).offsetHSL(0, 0, -0.04); rInst.setColorAt(i, c);
  });
  rInst.castShadow = rInst.receiveShadow = true;
  group.add(rInst);

  // posts (stacked sticks) at corners, every ~13.5 cm and at the gate
  const post = mat(0xc9a265, { roughness: 0.9 });
  const posts = [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]];
  for (let x = 14; x < X1; x += 13.6) { posts.push([x, Z0]); posts.push([x, Z1]); }
  for (let z = 14; z < Z1; z += 13.2) { posts.push([X0, z]); if (z < GATE_A - 2 || z > GATE_B + 2) posts.push([X1, z]); }
  posts.forEach(([x, z]) => { const p = box(group, post, 1.5, 6.6, 1.5, 0, 0, 0); place(p, x, z, 3.3); });
  [GATE_A - 0.6, GATE_B + 0.6].forEach((z) => { const p = box(group, post, 2.0, 7.6, 2.0, 0, 0, 0); place(p, X1, z, 3.8); });

  // two-leaf gate (opens into the compound)
  const leaves = [];
  [[GATE_A, 1], [GATE_B, -1]].forEach(([z, dir]) => {
    const pivot = new THREE.Group(); place(pivot, X1, z); group.add(pivot);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(sGeo, stickMat.clone());
      m.material.color.setHex(birch[(i + (dir > 0 ? 0 : 2)) % birch.length]);
      m.position.set(0, 0, dir * (0.65 + i * PITCH)); m.rotation.y = Math.PI / 2; m.castShadow = true; pivot.add(m);
    }
    [1.5, 3.9].forEach((y) => box(pivot, mat(0xdcc08a), 0.22, 0.9, 6.0, -0.22, y - 0.45, dir * 3.0));
    box(pivot, mat(0xdcc08a), 0.22, 4.6, 0.9, -0.22, 0.6, dir * 2.9, { cast: false }).rotation.x = dir * 0.9;
    leaves.push({ pivot, dir });
  });
  function setGate(u) { leaves.forEach(({ pivot, dir }) => { pivot.rotation.y = -dir * 1.45 * u; }); }
  setGate(0);

  return { group, setGate };
}
