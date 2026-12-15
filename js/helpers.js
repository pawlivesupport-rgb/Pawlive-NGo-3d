// Small geometry helpers. Units: 1 unit = 1 cm of the physical model.
// box/cyl: y is the BOTTOM of the shape. sph: y is the CENTRE.
import * as THREE from 'three';

const cache = new Map();
function G(key, make) {
  let g = cache.get(key);
  if (!g) { g = make(); cache.set(key, g); }
  return g;
}

export const mat = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });

export function grp(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}

function finish(m, o) {
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.recv ?? true;
  return m;
}

export function box(parent, m, w, h, d, x = 0, y = 0, z = 0, o = {}) {
  const mesh = new THREE.Mesh(G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m);
  mesh.position.set(x, y + h / 2, z);
  if (parent) parent.add(mesh);
  return finish(mesh, o);
}

export function cyl(parent, m, r, h, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg ?? 16;
  const rt = o.rt ?? r;
  const mesh = new THREE.Mesh(
    G(`c${r},${rt},${h},${seg}`, () => new THREE.CylinderGeometry(rt, r, h, seg)), m);
  mesh.position.set(x, y + h / 2, z);
  if (parent) parent.add(mesh);
  return finish(mesh, o);
}

export function sph(parent, m, r, x = 0, y = 0, z = 0, o = {}) {
  const seg = o.seg ?? 14;
  const mesh = new THREE.Mesh(
    G(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4))), m);
  mesh.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  if (parent) parent.add(mesh);
  return finish(mesh, o);
}

// Flat plane lying on the ground (normal up) or any plane via rotation.
export function plane(parent, m, w, h, x = 0, y = 0, z = 0, o = {}) {
  const mesh = new THREE.Mesh(G(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m);
  mesh.position.set(x, y, z);
  if (o.flat) mesh.rotation.x = -Math.PI / 2;
  if (parent) parent.add(mesh);
  mesh.castShadow = false;
  mesh.receiveShadow = o.recv ?? false;
  return mesh;
}

export const rad = (d) => (d * Math.PI) / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
export const prog = (t, a, b) => clamp((t - a) / (b - a)); // 0..1 progress of t inside [a,b]

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// board centimetres (x 0..120 across, z 0..80 front-to-back) -> world position
export const wp = (x, z, y = 0) => new THREE.Vector3(x - 60, y, z - 40);
export const place = (obj, x, z, y = 0) => { obj.position.copy(wp(x, z, y)); return obj; };

export function shadowAll(o, cast = true, recv = true) {
  o.traverse((c) => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = recv; } });
}
