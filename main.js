import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setAniso, glowTexture } from './textures.js';
import { buildWorld } from './world.js';
import { lerp, clamp, ease, prog, wp, place, mat, rad } from './helpers.js';
import { H as NGO_H } from './ngo.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('#stage');
const canvas = $('#gl');
const params = new URLSearchParams(location.search);

/* ------------------------------------------------------------------ renderer */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  stage.classList.add('no-webgl');
  $('#loader').innerHTML = '<p><strong>3D view unavailable.</strong><br>Your browser or device could not start WebGL. The plans and information below still work.</p>';
  throw err;
}
const coarse = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 1, 700);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 12; controls.maxDistance = 420;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.screenSpacePanning = true;
controls.autoRotateSpeed = 0.7;

/* ------------------------------------------------------------------ lights */
const hemi = new THREE.HemisphereLight(0xe3f0ff, 0x8d7d66, 1.05);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.7);
sun.position.set(60, 105, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 62, bottom: -62, near: 10, far: 260 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
const moon = new THREE.DirectionalLight(0x86a2ff, 0);
moon.position.set(-60, 90, -40);
const fill = new THREE.DirectionalLight(0xdbe9ff, 0.55);
fill.position.set(-70, 40, 60);
scene.add(hemi, sun, sun.target, moon, fill);

/* ------------------------------------------------------------------ world */
const W = buildWorld();
scene.add(W.root);
W.root.updateMatrixWorld(true);
const { ngo, van, person, dog, fence } = W;

// ground shadow catcher below the board
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.28 }));
  g.rotation.x = -Math.PI / 2; g.position.y = -1.85; g.receiveShadow = true; scene.add(g);
}

/* demo-only props */
const pin = new THREE.Group();
{
  const red = new THREE.MeshStandardMaterial({ color: 0xff3b47, emissive: 0xff1f2d, emissiveIntensity: 0.6, roughness: 0.4 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.4, 16), red); cone.rotation.x = Math.PI; cone.position.y = 1.7;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 12), red); ball.position.y = 4.4;
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hole.position.y = 4.4;
  pin.add(cone, ball, hole); pin.visible = false; scene.add(pin);
}
const scanMat = new THREE.MeshBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
const scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), scanMat); scanSheet.rotation.y = Math.PI / 2; scanSheet.visible = false; scene.add(scanSheet);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x3ddc97, transparent: true, opacity: 0.8, depthWrite: false });
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring);
const flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0, depthTest: false, blending: THREE.AdditiveBlending }));
flashSprite.scale.set(7, 7, 1); flashSprite.renderOrder = 30; scene.add(flashSprite);
const bed = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.9, 20), mat(0x1aa6b7, { roughness: 0.9 }));
place(bed, 12, 46, 0.45); bed.visible = false; bed.castShadow = bed.receiveShadow = true; scene.add(bed);

/* ------------------------------------------------------------------ state */
const S = {
  night: 0, nightT: 0, roof: 'on', roofOff: 0, roofT: 0, cut: 0, cutT: 0,
  labels: false, auto: false, optional: true, dims: false, shadows: true,
};

function setNight(on) { S.nightT = on ? 1 : 0; $('#t-night').checked = on; }
function setRoof(mode) {
  S.roof = mode; S.roofT = mode === 'on' ? 0 : mode === 'lift' ? 30 : 80;
  $$('[data-roof]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.roof === mode)));
}
function setCut(on) { S.cutT = on ? 1 : 0; $('#t-cut').checked = on; if (on && S.roof === 'on') setRoof('lift'); }

function applyNight(n) {
  sun.intensity = lerp(2.7, 0, n);
  hemi.intensity = lerp(1.05, 0.34, n);
  hemi.color.set(0xe3f0ff).lerp(new THREE.Color(0x41557a), n);
  fill.intensity = lerp(0.55, 0.1, n);
  moon.intensity = lerp(0, 0.7, n);
  renderer.toneMappingExposure = lerp(1.0, 1.15, n);
  const nt = W.night;
  nt.lampHead.emissiveIntensity = 0.1 + n * 2.8;
  nt.sprite.opacity = n * 0.95; nt.pool.opacity = n * 0.8;
  nt.houseGlass.emissiveIntensity = n * 0.95;
  ngo.nightMats.forEach(({ m, night }) => { m.emissiveIntensity = n * night; });
  ngo.lights.forEach(({ l, i }) => { l.intensity = n * i; });
  stage.classList.toggle('is-night', n > 0.5);
}

/* ------------------------------------------------------------------ camera poses */
const P = (px, py, pz, tx, ty, tz, roof = 'on') => ({ pos: new THREE.Vector3(px, py, pz), tgt: new THREE.Vector3(tx, ty, tz), roof });
const VIEWS = {
  overview: P(34, 80, 100, 0, 0, 4),
  top: P(0, 128, 0.01, 0, 0, 0),
  front: P(0, 26, 112, 0, 3, 0),
  ngo: P(-16, 52, 6, -33, 2, -25, 'lift'),
  feeding: P(-6, 26, 36, -33, 1, 0),
  playground: P(-8, 30, 60, -33, 1, 26),
  road: P(34, 22, 56, 12, 2, 26),
  housing: P(72, 44, 14, 40, 3, -14),
  park: P(72, 28, 60, 47, 1, 31),
  roofdetail: P(16, 21, -25, -33, 10, -25),
};
function fitScale() { const a = camera.aspect; return clamp(1.75 / a, 1, 3); }

let fly = null;
function flyTo(name, dur = 1.5) {
  const v = typeof name === 'string' ? VIEWS[name] : name;
  if (!v) return;
  const f = fitScale();
  const tgt = v.tgt.clone();
  const pos = tgt.clone().add(v.pos.clone().sub(v.tgt).multiplyScalar(f));
  fly = { t: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt };
  if (typeof name === 'string') { setRoof(v.roof); }
  $$('.view-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
}
function snapTo(name) {
  const v = VIEWS[name]; const f = fitScale();
  controls.target.copy(v.tgt);
  camera.position.copy(v.tgt).add(v.pos.clone().sub(v.tgt).multiplyScalar(f));
  controls.update();
}

/* ------------------------------------------------------------------ hotspots */
const ngoW = (x, y, z) => ngo.root.localToWorld(new THREE.Vector3(x, y, z));
const HS = [
  { n: 1, id: 'ngo', t: 'NGO building', view: 'ngo', pos: ngoW(23, 18, 12), more: '#inside',
    d: 'MDF building, 46 × 24 cm footprint, with a V-shaped (butterfly) roof. Six interior spaces: gate and reception, staff room, emergency treatment room, animal admit room, caged room for aggressive animals, and the outdoor areas.' },
  { n: 2, id: 'solar', t: 'Solar roof + battery', view: 'roofdetail', pos: ngoW(23, 16.5, 5), more: '#smart',
    d: 'Solar modules sit on both slopes of the V roof and charge a battery. The battery and charge controller box is on the back wall. On the physical model this is a small panel plus a battery pack (planned).' },
  { n: 3, id: 'fence', t: 'Ice-cream-stick boundary', view: 'front', pos: wp(27, 79.5, 7), more: '#parts',
    d: 'The compound boundary is built from craft sticks: vertical pickets, two rails and posts, with a two-leaf gate that opens to the road.' },
  { n: 4, id: 'feed', t: 'Feeding area (20 cm)', view: 'feeding', pos: wp(27, 40, 8), more: '#parts',
    d: 'Paved area with food and water bowls, a shaded stick canopy, a water station and a feeding cat and dogs.' },
  { n: 5, id: 'play', t: 'Playground (30 cm)', view: 'playground', pos: wp(30, 62, 8), more: '#parts',
    d: 'Turf with a running track, seesaw, tunnel, hurdles and weave poles. Animals play here: a runner, a ball-chasing puppy, a jumper, a seesaw pair and a cat on a platform.' },
  { n: 6, id: 'van', t: 'Rescue van', view: 'road', pos: wp(63.5, 17, 11), more: '#flow',
    d: 'The NGO rescue van, parked near the gate. Its roof lights flash and it drives to the animal in the demo.' },
  { n: 7, id: 'person', t: 'Person clicking a photo', view: 'road', pos: wp(78, 66, 8.5), more: '#flow',
    d: 'A figure photographing the injured toy dog with the Pawlive Scanner: this shows the Click to Help feature.' },
  { n: 8, id: 'dog', t: 'Injured toy dog', view: 'road', pos: wp(73.2, 66.4, 4.5), more: '#flow',
    d: 'A soft toy made to look injured, with safe effects only. No real animal and no real blood. Detection at the exhibition is simulated.' },
  { n: 9, id: 'lamp', t: 'Street lamps', view: 'road', pos: wp(57, 50, 12.5), more: '#smart',
    d: 'Lamps along both footpaths, the side road, the lane and the park. Use the Night switch to see the light-sensor idea.' },
  { n: 10, id: 'houses', t: 'Housing area', view: 'housing', pos: wp(94, 30, 14), more: '#parts',
    d: 'Four houses in two rows with a paved lane between them. This is the enlarged housing area on the right of the road.' },
  { n: 11, id: 'pv', t: 'Police and vet (optional)', view: 'housing', pos: wp(106.5, 37, 13), more: '#parts',
    d: 'Nearby points the app can connect. They are optional on the board: switch them off with the toggle.' },
  { n: 12, id: 'park', t: 'Small park', view: 'park', pos: wp(107.5, 70, 8), more: '#parts',
    d: 'A small 21 × 14 cm park with a pond, swing, benches and trees, next to an open lawn. No houses in this area.' },
  { n: 13, id: 'road', t: 'Main road + zebra crossing', view: 'road', pos: wp(67.5, 43.5, 3), more: '#parts',
    d: '25 cm wide: 4 cm footpath each side, a 17 cm carriageway, dashed centre line and a zebra crossing. A 10 cm side road joins it.' },
];
HS.forEach((h) => { h.base = h.pos.clone(); h.roof = h.id === 'ngo' || h.id === 'solar'; });
const roomHS = ngo.rooms.map((r) => ({ id: 'room-' + r.id, room: true, t: r.name, pos: ngo.root.localToWorld(r.local.clone()) }));
const hsLayer = $('#hotspots');
const poiCard = $('#poi-card');
[...HS, ...roomHS].forEach((h) => {
  const b = document.createElement('button');
  b.className = 'hs' + (h.room ? ' room' : '');
  b.type = 'button';
  b.innerHTML = h.room ? `<span class="t">${h.t}</span>` : `<span class="n">${h.n}</span><span class="t">${h.t}</span>`;
  b.setAttribute('aria-label', h.t);
  if (!h.room) b.addEventListener('click', () => { flyTo(h.view); showPoi(h); });
  hsLayer.appendChild(b);
  h.el = b;
});
function showPoi(h) {
  poiCard.hidden = false;
  poiCard.innerHTML = `<button class="x" aria-label="Close">×</button><h3><span class="n">${h.n}</span>${h.t}</h3><p>${h.d}</p><a href="${h.more}">Read more below ↓</a>`;
  $('.x', poiCard).onclick = () => { poiCard.hidden = true; };
}
// jump list under the viewer
const jump = $('#jump');
HS.forEach((h) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.innerHTML = `<span class="n">${h.n}</span>${h.t}`;
  b.addEventListener('click', () => { flyTo(h.view); showPoi(h); stage.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  jump.appendChild(b);
});
const _v = new THREE.Vector3();
function updateHotspots() {
  const rw = stage.clientWidth, rh = stage.clientHeight;
  const interior = S.roofOff > 8 || S.cut > 0.4;
  [...HS, ...roomHS].forEach((h) => {
    if (h.room && !interior) { h.el.style.display = 'none'; return; }
    if (h.id === 'pv' && !S.optional) { h.el.style.display = 'none'; return; }
    if (h.roof) h.pos.y = h.base.y + S.roofOff;
    _v.copy(h.pos).project(camera);
    const vis = _v.z < 1 && _v.x > -1.05 && _v.x < 1.05 && _v.y > -1.05 && _v.y < 1.05;
    h.el.style.display = vis ? '' : 'none';
    if (vis) h.el.style.transform = `translate(${((_v.x + 1) / 2) * rw}px, ${((1 - _v.y) / 2) * rh}px) translate(-50%, -50%)`;
  });
}

/* ------------------------------------------------------------------ Click to Help demo */
const STEPS = [
  { name: 'Spotted', start: 0, title: 'A passer-by sees an injured dog', text: 'They stop at a safe distance and open Pawlive.', card: 'Open Scanner' },
  { name: 'Photo', start: 2, title: 'Scanner: photo and location', text: 'The phone camera takes a photo and attaches the location (a manual map pin is the fallback).', card: 'Photo captured · location attached' },
  { name: 'Analysis', start: 4, title: 'Analysis (simulated)', text: 'A short analysing animation, then a scripted result. There is no real computer vision yet: the stall uses the same toy every time.', card: 'Analysing… (simulated)' },
  { name: 'Reported', start: 6.5, title: 'Case created: PL-0001', text: 'The case appears on the NGO dashboard with photo, map pin, urgency colour and assessment. The NGO beacon starts flashing.', card: 'Case PL-0001 · urgency HIGH (scripted)' },
  { name: 'Accepted', start: 8.5, title: 'NGO accepts the case', text: 'The NGO taps Accept. The reporter can now leave; their status page updates.', card: 'Your case was accepted' },
  { name: 'On the way', start: 10, title: 'Rescue van on the way', text: 'The van heads to the pinned location with its roof lights flashing.', card: 'Rescue van on the way' },
  { name: 'Reached', start: 15, title: 'Rescuer reached the animal', text: 'The animal is taken into the van and brought back to the NGO.', card: 'Rescuer reached the animal' },
  { name: 'Treated', start: 24, title: 'Emergency treatment', text: 'The NGO gate opens and the animal is treated in the emergency room.', card: 'Treatment started' },
  { name: 'Closed', start: 28.5, title: 'Case closed', text: 'The animal rests in the feeding area, recovering. The case is closed.', card: 'Case closed · animal recovering' },
];
const DEMO_END = 33;
const demo = { active: false, playing: false, t: 0, stage: -1 };
const vanPark = { x: 63.5, z: 17 }, vanDest = { x: 65.5, z: 66.2 };
const dogHome = W.dogHome.clone();
const tmpV = new THREE.Vector3();
const toast = (el, txt) => { el.textContent = txt; };
const stepEls = [];
{
  const ol = $('#demo-steps');
  STEPS.forEach((s, i) => {
    const li = document.createElement('li'); li.innerHTML = `<span>${i + 1}</span><em>${s.name}</em>`;
    li.addEventListener('click', () => { demoSeek(s.start + 0.05); });
    ol.appendChild(li); stepEls.push(li);
  });
}
function stageAt(t) { let k = 0; STEPS.forEach((s, i) => { if (t >= s.start) k = i; }); return k; }

function drawDisplay(k, t) {
  const D = W.display.draw;
  if (k < 3) return D({});
  const base = { id: 'PL-0001', urgency: 'HIGH', color: '#ff5a5f', note: 'Demo data · detection simulated' };
  if (k === 3) return D({ ...base, status: 'Reported' });
  if (k === 4) return D({ ...base, status: 'Accepted' });
  if (k === 5) return D({ ...base, status: 'On the way' });
  if (k === 6) return D({ ...base, status: t >= 17.5 ? 'Returning to NGO' : 'Reached' });
  if (k === 7) return D({ ...base, status: 'Treated', color: '#f2c230' });
  return D({ ...base, status: 'Closed', urgency: 'RESOLVED', color: '#3ddc97' });
}

function onStage(k, t) {
  stepEls.forEach((li, i) => { li.classList.toggle('done', i < k); li.classList.toggle('now', i === k); });
  $('#demo-title').textContent = STEPS[k].title;
  $('#demo-text').textContent = STEPS[k].text;
  $('#demo-screen-line').textContent = STEPS[k].card;
  $('#demo-chip').className = 'urg ' + (k >= 8 ? 'ok' : k >= 3 ? 'hi' : 'none');
  $('#demo-chip').textContent = k >= 8 ? 'RESOLVED' : k >= 3 ? 'URGENCY: HIGH' : 'NO CASE';
  drawDisplay(k, t);
  if (!demo.active) return;
  if (k === 0 || k === 6) flyTo('road', 1.4);
  if (k === 4) flyTo('overview', 1.6);
  if (k === 7) flyTo('ngo', 1.8);
  if (k === 8) flyTo('feeding', 1.6);
  if (k === 3) flyTo('overview', 1.4);
  if (k !== 7 && k !== 8 && S.roof !== 'on' && demo.t < 24) setRoof('on');
}

function applyDemo(t) {
  const k = stageAt(t);
  if (k !== demo.stage) { demo.stage = k; onStage(k, t); }
  else if (k === 6) drawDisplay(k, t);

  /* van */
  let vx = vanPark.x, vz = vanPark.z, ry = 0;
  if (t >= 10 && t < 15) { const s = ease(prog(t, 10, 15)); vx = lerp(vanPark.x, vanDest.x, s); vz = lerp(vanPark.z, vanDest.z, s); }
  else if (t >= 15 && t < 17.5) { vx = vanDest.x; vz = vanDest.z; }
  else if (t >= 17.5 && t < 18.3) { vx = vanDest.x; vz = vanDest.z; ry = Math.PI * ease(prog(t, 17.5, 18.3)); }
  else if (t >= 18.3 && t < 23.3) { const s = ease(prog(t, 18.3, 23.3)); vx = lerp(vanDest.x, vanPark.x, s); vz = lerp(vanDest.z, vanPark.z, s); ry = Math.PI; }
  else if (t >= 23.3 && t < 24.1) { ry = Math.PI * (1 - ease(prog(t, 23.3, 24.1))); }
  place(van.group, vx, vz); van.group.rotation.y = ry;
  van.siren(t >= 10 && t < 24, t);

  /* dog */
  const d = dog.group;
  d.visible = true;
  if (t < 15.3) { d.position.copy(dogHome); d.rotation.set(0, 0.35, 0); d.scale.setScalar(1); }
  else if (t < 16.8) {
    const u = ease(prog(t, 15.3, 16.8));
    const side = wp(69.0, 66.4, 3.6);
    d.position.lerpVectors(dogHome, side, u); d.position.y += Math.sin(u * Math.PI) * 3;
    d.scale.setScalar(lerp(1, 0.25, u));
  } else if (t < 24) { d.visible = false; }
  else if (t < 28.5) {
    const tp = ngo.root.localToWorld(ngo.anchors.treatTable.clone());
    d.position.copy(tp); d.rotation.set(0, 0, 0); d.scale.setScalar(0.9);
  } else { d.position.copy(wp(12, 46, 0.9)); d.rotation.set(0, 0.2, 0); d.scale.setScalar(0.95); }
  bed.visible = t >= 28.5;

  /* pin, scan, flash */
  pin.visible = t >= 6.5 && t < 15.3;
  if (pin.visible) pin.position.set(dogHome.x, 5.6 + Math.sin(t * 3) * 0.6, dogHome.z);
  const sc = t >= 4 && t < 6.5;
  scanSheet.visible = ring.visible = sc;
  if (sc) {
    const p = prog(t, 4, 6.5);
    scanSheet.position.set(dogHome.x - 4 + 8 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2)), 3.4, dogHome.z);
    ring.position.set(dogHome.x, 0.6, dogHome.z); ring.scale.setScalar(2.5 + 3.5 * ((p * 3) % 1));
    ringMat.opacity = 0.9 - 0.7 * ((p * 3) % 1);
  }
  const fl = t >= 2.0 && t < 2.5 ? 1 - prog(t, 2.0, 2.5) : 0;
  W.flash.intensity = fl * 90;
  person.phone.getWorldPosition(tmpV);
  flashSprite.position.copy(tmpV).add(new THREE.Vector3(-0.6, 0, 0)); flashSprite.material.opacity = fl * 0.9;
  person.screenMat.color.setScalar(fl > 0 ? 1.8 : 1);

  /* beacon + gate */
  const bOn = t >= 6.5 && t < 24;
  const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  ngo.beacon.mat.emissiveIntensity = bOn ? 0.4 + 2.4 * pulse : 0.12;
  ngo.beacon.light.intensity = bOn ? 18 + 60 * pulse : 0;
  const g = t < 22 ? 0 : t < 28.5 ? ease(prog(t, 22, 23.5)) : 1 - ease(prog(t, 28.5, 30));
  fence.setGate(g);

  /* UI */
  $('#demo-scrub').value = t;
  $('#demo-time').textContent = `${t.toFixed(1)} s / ${DEMO_END} s`;
}

function demoStart() {
  demo.active = true; demo.playing = true; demo.t = 0; demo.stage = -1;
  $('#demo-card').hidden = false; $('#demo-btn').setAttribute('aria-pressed', 'true');
  stage.classList.add('demo-on');
  setRoof('on'); flyTo('road', 1.2); syncPlay();
}
function demoStop() {
  demo.active = false; demo.playing = false; demo.stage = -1;
  $('#demo-card').hidden = true; $('#demo-btn').setAttribute('aria-pressed', 'false');
  stage.classList.remove('demo-on');
  applyDemo(0); demo.stage = -1; drawDisplay(0, 0);
  W.flash.intensity = 0; van.siren(false, 0); ngo.beacon.light.intensity = 0; ngo.beacon.mat.emissiveIntensity = 0.12;
  pin.visible = scanSheet.visible = ring.visible = false; flashSprite.material.opacity = 0;
}
function demoSeek(t) { demo.t = clamp(t, 0, DEMO_END); demo.playing = false; syncPlay(); applyDemo(demo.t); }
function syncPlay() { const b = $('#demo-play'); b.textContent = demo.playing ? 'Pause' : (demo.t >= DEMO_END ? 'Replay' : 'Play'); }
$('#demo-btn').addEventListener('click', () => { demo.active ? demoStop() : demoStart(); });
$('#demo-close').addEventListener('click', demoStop);
$('#demo-restart').addEventListener('click', () => { demo.t = 0; demo.stage = -1; demo.playing = true; syncPlay(); });
$('#demo-play').addEventListener('click', () => {
  if (demo.t >= DEMO_END) { demo.t = 0; demo.stage = -1; demo.playing = true; } else demo.playing = !demo.playing;
  syncPlay();
});
$('#demo-scrub').addEventListener('input', (e) => demoSeek(parseFloat(e.target.value)));

/* ------------------------------------------------------------------ UI wiring */
$$('.view-btn').forEach((b) => b.addEventListener('click', () => { flyTo(b.dataset.view); poiCard.hidden = true; }));
$$('[data-roof]').forEach((b) => b.addEventListener('click', () => setRoof(b.dataset.roof)));
$('#t-cut').addEventListener('change', (e) => setCut(e.target.checked));
$('#t-night').addEventListener('change', (e) => setNight(e.target.checked));
$('#t-labels').addEventListener('change', (e) => { S.labels = e.target.checked; stage.classList.toggle('labels-on', S.labels); });
$('#t-auto').addEventListener('change', (e) => { S.auto = e.target.checked; controls.autoRotate = S.auto; });
$('#t-opt').addEventListener('change', (e) => { S.optional = e.target.checked; W.police.visible = W.vet.visible = S.optional; });
$('#t-dims').addEventListener('change', (e) => { S.dims = e.target.checked; W.dims.visible = S.dims; });
$('#t-shadow').addEventListener('change', (e) => { S.shadows = e.target.checked; sun.castShadow = S.shadows; });
$('#panel-toggle').addEventListener('click', (e) => {
  const open = $('#panel').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', String(open));
});
$('#btn-shot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a'); a.download = 'pawlive-smart-ngo-model.png'; a.href = canvas.toDataURL('image/png'); a.click();
});
$('#btn-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen(); else (stage.requestFullscreen || stage.webkitRequestFullscreen)?.call(stage);
});
if (!stage.requestFullscreen && !stage.webkitRequestFullscreen) $('#btn-full').hidden = true;
controls.addEventListener('start', () => { fly = null; });

/* ------------------------------------------------------------------ resize + loop */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

// URL options (handy for sharing and testing): ?view=top&night=1&roof=lift&cut=1&demo=12&labels=1&dims=1
snapTo(VIEWS[params.get('view')] ? params.get('view') : 'overview');
if (params.get('night') === '1') { S.night = S.nightT = 1; $('#t-night').checked = true; }
if (params.get('roof')) { setRoof(params.get('roof')); S.roofOff = S.roofT; }
if (params.get('cut') === '1') { setCut(true); S.cut = 1; }
if (params.get('labels') === '1') { $('#t-labels').checked = true; S.labels = true; stage.classList.add('labels-on'); }
if (params.get('dims') === '1') { $('#t-dims').checked = true; W.dims.visible = true; }
if (params.get('demo')) { demoStart(); demo.t = parseFloat(params.get('demo')) || 0; demo.playing = params.get('play') === '1'; syncPlay(); fly = null; }
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { $('#t-auto').disabled = true; }

const clock = new THREE.Clock();
let T = 0;
const bounds = { x: 85, z: 62 };
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  T += dt;

  // camera flight
  if (fly) {
    fly.t += dt / fly.dur;
    const k = ease(fly.t);
    camera.position.lerpVectors(fly.p0, fly.p1, k);
    controls.target.lerpVectors(fly.t0, fly.t1, k);
    if (fly.t >= 1) fly = null;
  }
  controls.target.x = clamp(controls.target.x, -bounds.x, bounds.x);
  controls.target.z = clamp(controls.target.z, -bounds.z, bounds.z);
  controls.target.y = clamp(controls.target.y, 0, 40);
  controls.update();

  // eased state changes
  const e = (a, b) => a + (b - a) * (1 - Math.exp(-dt * 5));
  if (Math.abs(S.nightT - S.night) > 0.002) { S.night = e(S.night, S.nightT); applyNight(S.night); }
  else if (S.night !== S.nightT) { S.night = S.nightT; applyNight(S.night); }
  S.roofOff = e(S.roofOff, S.roofT);
  ngo.roofG.position.y = NGO_H + S.roofOff;
  ngo.roofG.visible = S.roofOff < 60;
  S.cut = e(S.cut, S.cutT);
  const sy = lerp(1, 0.32, S.cut);
  ngo.ext.scale.y = sy; ngo.inn.scale.y = sy;

  if (demo.active && demo.playing) {
    demo.t = Math.min(DEMO_END, demo.t + dt);
    if (demo.t >= DEMO_END) { demo.playing = false; syncPlay(); }
  }
  if (demo.active) applyDemo(demo.t);

  W.updaters.forEach((u) => u(T, dt));
  renderer.render(scene, camera);
  updateHotspots();
  if (!frame.shown) { frame.shown = true; stage.classList.add('ready'); $('#loader').hidden = true; }
}
if (coarse) { S.shadows = false; sun.castShadow = false; $('#t-shadow').checked = false; }   // lighter default on phones
applyNight(S.night);
drawDisplay(0, 0);
onStage(0, 0);
frame();
window.__pawlive = { S, demo, flyTo, setRoof, setNight, camera, controls, scene, renderer };
