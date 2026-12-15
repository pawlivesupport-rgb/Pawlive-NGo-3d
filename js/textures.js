// Procedural canvas textures: no image files needed, so the site stays tiny.
import * as THREE from 'three';
import { rng } from './helpers.js';

let ANISO = 4;
export const setAniso = (n) => { ANISO = n; };

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function toTex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export function drawPaw(g, x, y, s, color) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x, y + s * 0.28, s * 0.42, s * 0.34, 0, 0, Math.PI * 2); g.fill();
  [[-0.5, -0.12, 0.17], [-0.2, -0.45, 0.18], [0.2, -0.45, 0.18], [0.5, -0.12, 0.17]].forEach(([dx, dy, r]) => {
    g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s, r * s * 1.25, 0, 0, Math.PI * 2); g.fill();
  });
}

/* ------------------------------------------------------------------ */
/* Ground map for the whole 120 x 80 cm board (top face).               */
/* canvas x <-> board x (cm), canvas y <-> board z (cm). 12 px per cm.  */
/* ------------------------------------------------------------------ */
export const K = 12;

export function groundMapTexture() {
  const c = makeCanvas(120 * K, 80 * K);
  const g = c.getContext('2d');
  const R = rng(7);
  const rect = (x, z, w, d, fill) => { g.fillStyle = fill; g.fillRect(x * K, z * K, w * K, d * K); };
  const line = (x1, z1, x2, z2, col, wd) => {
    g.strokeStyle = col; g.lineWidth = wd * K; g.beginPath();
    g.moveTo(x1 * K, z1 * K); g.lineTo(x2 * K, z2 * K); g.stroke();
  };
  const speckle = (x, z, w, d, col, a, dens = 1.1) => {
    g.fillStyle = col;
    for (let i = 0; i < w * d * dens; i++) {
      g.globalAlpha = a * R();
      g.fillRect((x + R() * w) * K, (z + R() * d) * K, K * (0.1 + R() * 0.18), K * (0.1 + R() * 0.18));
    }
    g.globalAlpha = 1;
  };
  const grid = (x, z, w, d, step, col, wd = 0.05) => {
    for (let xx = x; xx <= x + w + 0.01; xx += step) line(xx, z, xx, z + d, col, wd);
    for (let zz = z; zz <= z + d + 0.01; zz += step) line(x, zz, x + w, zz, col, wd);
  };

  // base grass
  rect(0, 0, 120, 80, '#b3d79a');
  speckle(0, 0, 120, 80, '#7fae68', 0.35);

  /* ---------- LEFT ZONE: NGO compound (x 0-55) ---------- */
  rect(0, 0, 55, 30, '#cfc9bd');                        // NGO zone paving
  grid(0, 0, 55, 30, 5, 'rgba(0,0,0,0.07)');
  speckle(0, 0, 55, 30, '#8c867a', 0.25);
  rect(0, 30, 55, 20, '#e3cfa0');                        // feeding area, brick paving
  for (let zz = 30, row = 0; zz < 50; zz += 1.4, row++) {
    line(0, zz, 55, zz, 'rgba(120,90,40,0.18)', 0.06);
    for (let xx = (row % 2) * 1.2; xx < 55; xx += 2.4) line(xx, zz, xx, zz + 1.4, 'rgba(120,90,40,0.18)', 0.06);
  }
  rect(0, 50, 55, 30, '#74b866');                        // playground turf
  for (let xx = 0; xx < 55; xx += 6) rect(xx, 50, 3, 30, 'rgba(255,255,255,0.07)');
  speckle(0, 50, 55, 30, '#4f8f45', 0.35);
  // rubber running track (ellipse) used by the playing dogs
  g.strokeStyle = 'rgba(214,142,100,0.85)'; g.lineWidth = 1.3 * K;
  g.beginPath(); g.ellipse(22 * K, 67 * K, 11 * K, 7 * K, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.12 * K;
  g.beginPath(); g.ellipse(22 * K, 67 * K, 11.7 * K, 7.7 * K, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(22 * K, 67 * K, 10.3 * K, 6.3 * K, 0, 0, Math.PI * 2); g.stroke();
  // paths: gate -> door, admit-room exit -> feeding area
  rect(50, 11, 4.7, 8, '#bdb4a2');
  grid(50, 11, 4.7, 8, 1.6, 'rgba(0,0,0,0.1)', 0.05);
  rect(24, 27, 6, 3.2, '#bdb4a2');

  /* NGO building floors (building origin = board 4,3; local x,z) */
  const fl = (lx, lz, w, d, fill) => rect(4 + lx, 3 + lz, w, d, fill);
  fl(30, 0, 16, 24, '#dcbf90');                                            // lobby: light wood
  for (let zz = 0; zz < 24; zz += 1.6) line(34, 3 + zz, 50, 3 + zz, 'rgba(90,60,20,0.15)', 0.05);
  fl(0, 0, 16, 12, '#b98e5e');                                             // staff room: warm wood
  for (let xx = 0; xx < 16; xx += 1.6) line(4 + xx, 3, 4 + xx, 15, 'rgba(60,35,10,0.18)', 0.05);
  g.fillStyle = '#c0504d'; g.beginPath(); g.ellipse(11 * K, 9 * K, 4.3 * K, 3.3 * K, 0, 0, Math.PI * 2); g.fill(); // rug
  fl(16, 0, 14, 12, '#e8f1f5');                                            // emergency room: white-blue tiles
  grid(20, 3, 14, 12, 1.4, 'rgba(60,120,160,0.22)', 0.05);
  fl(16, 12, 14, 12, '#c7ced3');                                           // admit room: grey tiles
  grid(20, 15, 14, 12, 1.4, 'rgba(0,0,0,0.1)', 0.05);
  rect(21, 15, 0.45, 12, '#f2c230');                                       // guide stripe
  fl(0, 12, 16, 12, '#a9afb4');                                            // cage room: concrete
  speckle(4, 15, 16, 12, '#6f757a', 0.3);
  for (let i = 0; i < 6; i++) {                                            // hazard strip at the cage-room door
    rect(19, 19 + i * 0.5, 1.2, 0.5, i % 2 ? '#222' : '#f2c230');
  }
  rect(51, 9.4, 3, 3.2, '#7a2e2e');                                        // entrance mat

  /* ---------- MAIN ROAD x 55-80 ---------- */
  rect(55, 0, 25, 80, '#3a3e44');
  speckle(55, 0, 25, 80, '#757b83', 0.45);
  rect(55, 0, 4, 80, '#cfd2d6'); rect(76, 0, 4, 80, '#cfd2d6');            // footpaths (raised in 3D)
  line(59.7, 0, 59.7, 80, '#f4f4f4', 0.22);                                // edge lines
  line(75.3, 0, 75.3, 80, '#f4f4f4', 0.22);
  for (let zz = 1.5; zz < 80; zz += 5) {                                   // dashed centre line
    if (zz > 36 && zz < 49) continue;
    line(67.5, zz, 67.5, zz + 3, '#f4f4f4', 0.24);
  }
  for (let xx = 60.4; xx < 75; xx += 2.3) rect(xx, 40, 1.2, 7, '#f4f4f4'); // zebra crossing
  rect(60, 38.3, 7.2, 0.4, '#f4f4f4'); rect(67.8, 48.3, 7.2, 0.4, '#f4f4f4');

  /* ---------- RIGHT ZONE: housing, side road, park (x 80-120) ---------- */
  rect(80, 0, 40, 51, '#a9d18f');
  speckle(80, 0, 40, 51, '#6e9f58', 0.3);
  rect(80, 23, 40, 5, '#ddd6c8');                                          // paved lane between the house rows
  grid(80, 23, 40, 5, 2.5, 'rgba(0,0,0,0.08)', 0.05);
  // side road
  rect(76, 52, 44, 10, '#3a3e44'); speckle(76, 52, 44, 10, '#757b83', 0.45);
  rect(80, 50.6, 40, 1.4, '#cfd2d6'); rect(80, 62, 40, 1.4, '#cfd2d6');
  line(76, 52.2, 120, 52.2, '#f4f4f4', 0.2); line(76, 61.8, 120, 61.8, '#f4f4f4', 0.2);
  for (let xx = 77; xx < 120; xx += 5) line(xx, 57, xx + 3, 57, '#f4f4f4', 0.22);
  // lawn + park (small)
  rect(80, 63.4, 40, 16.6, '#a3d089');
  for (let xx = 80; xx < 120; xx += 6) rect(xx, 63.4, 3, 16.6, 'rgba(255,255,255,0.08)');
  speckle(80, 63.4, 40, 16.6, '#6e9f58', 0.3);
  rect(96.5, 63.9, 22.5, 15.4, '#cfc8b6');                                 // park path ring
  rect(97.5, 64.9, 20.5, 13.4, '#7fc56a');                                 // park lawn
  speckle(97.5, 64.9, 20.5, 13.4, '#4e9a3f', 0.35);
  rect(106.6, 64.9, 1.2, 13.4, '#d9d2c0'); rect(97.5, 71, 20.5, 1.2, '#d9d2c0'); // cross paths
  g.fillStyle = '#9fd0e8'; g.beginPath(); g.ellipse(113 * K, 68 * K, 3.7 * K, 2.3 * K, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4aa3c8'; g.beginPath(); g.ellipse(113 * K, 68 * K, 3.2 * K, 1.9 * K, 0, 0, Math.PI * 2); g.fill();

  return toTex(c);
}

export function plyEdgeTexture() {
  const c = makeCanvas(512, 64);
  const g = c.getContext('2d');
  const R = rng(3);
  const cols = ['#e7c995', '#d3a56b', '#e2bd86', '#c99a62'];
  const plies = 9;
  for (let i = 0; i < plies; i++) {
    g.fillStyle = cols[i % cols.length];
    g.fillRect(0, (i * 64) / plies, 512, 64 / plies + 1);
    g.fillStyle = 'rgba(70,40,10,0.35)';
    g.fillRect(0, (i * 64) / plies, 512, 1.2);
  }
  g.globalAlpha = 0.18; g.fillStyle = '#5a3a14';
  for (let i = 0; i < 600; i++) g.fillRect(R() * 512, R() * 64, 6 + R() * 20, 1);
  g.globalAlpha = 1;
  return toTex(c);
}

export function mdfTexture(light = false) {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const R = rng(light ? 5 : 11);
  g.fillStyle = light ? '#e9dcc2' : '#c29a6a';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = R() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,35,10,0.10)';
    g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2);
  }
  g.strokeStyle = 'rgba(60,35,10,0.16)'; g.lineWidth = 1;
  for (let y = 64; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 64); g.moveTo(64, 64); g.lineTo(64, 128); g.moveTo(192, 128); g.lineTo(192, 192); g.stroke();
  return toTex(c);
}

export function pavingTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#cfd2d6'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  return toTex(c, [1, 1]);
}

export function solarTexture() {
  const c = makeCanvas(256, 192);
  const g = c.getContext('2d');
  g.fillStyle = '#d5dbe3'; g.fillRect(0, 0, 256, 192);
  const grad = g.createLinearGradient(0, 0, 256, 192);
  grad.addColorStop(0, '#1d3f78'); grad.addColorStop(1, '#0d2147');
  g.fillStyle = grad; g.fillRect(8, 8, 240, 176);
  g.strokeStyle = 'rgba(190,210,240,0.55)'; g.lineWidth = 1.4;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(8 + i * 40, 8); g.lineTo(8 + i * 40, 184); g.stroke(); }
  for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(8, 8 + j * 44); g.lineTo(248, 8 + j * 44); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(8, 184); g.lineTo(130, 8); g.stroke();
  return toTex(c);
}

export function signTexture(text, { w = 512, h = 128, bg = '#1aa6b7', fg = '#ffffff', paw = true, size = 56, sub = '' } = {}) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center';
  let tx = w / 2;
  if (paw) { drawPaw(g, h * 0.62, h / 2 - 4, h * 0.42, fg); tx = w / 2 + h * 0.3; }
  g.font = `800 ${size}px "Segoe UI", Arial, sans-serif`;
  g.fillText(text, tx, sub ? h * 0.42 : h / 2 + 2);
  if (sub) { g.font = `600 ${Math.round(size * 0.38)}px "Segoe UI", Arial, sans-serif`; g.fillText(sub, tx, h * 0.8); }
  return toTex(c);
}

export function vanTexture() {
  const c = makeCanvas(640, 400);
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 640, 400);
  g.fillStyle = '#f28c28'; g.fillRect(0, 250, 640, 48);
  g.fillStyle = '#1aa6b7'; g.fillRect(0, 298, 640, 22);
  g.fillStyle = '#0b2a4a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 56px "Segoe UI", Arial, sans-serif';
  g.fillText('PAWLIVE RESCUE', 372, 120);
  g.font = '600 30px "Segoe UI", Arial, sans-serif';
  g.fillStyle = '#c0392b'; g.fillText('ANIMAL AMBULANCE', 372, 185);
  drawPaw(g, 92, 120, 70, '#f28c28');
  g.fillStyle = '#c0392b';
  g.fillRect(556, 230, 0, 0);
  return toTex(c);
}

export function redCrossTexture(bg = '#ffffff') {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d62828';
  g.fillRect(50, 20, 28, 88); g.fillRect(20, 50, 88, 28);
  return toTex(c);
}

export function cautionTexture() {
  const c = makeCanvas(256, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#f2c230'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#111'; g.fillRect(0, 0, 256, 18); g.fillRect(0, 110, 256, 18);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 34px Arial, sans-serif';
  g.fillText('CAUTION', 128, 48); g.font = '700 21px Arial, sans-serif'; g.fillText('ISOLATION ROOM', 128, 82);
  return toTex(c);
}

export function phoneTexture() {
  const c = makeCanvas(64, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#10202e'; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = '#3ddc97'; g.lineWidth = 3;
  [[8, 14, 1, 1], [56, 14, -1, 1], [8, 100, 1, -1], [56, 100, -1, -1]].forEach(([x, y, sx, sy]) => {
    g.beginPath(); g.moveTo(x, y + 14 * sy); g.lineTo(x, y); g.lineTo(x + 14 * sx, y); g.stroke();
  });
  drawPaw(g, 32, 56, 16, '#f28c28');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 116, 7, 0, Math.PI * 2); g.fill();
  return toTex(c);
}

export function glowTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,230,170,1)');
  gr.addColorStop(0.35, 'rgba(255,214,130,0.45)');
  gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* Live dashboard screen inside the NGO lobby (redrawn when the demo changes) */
export function makeDisplay() {
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = ANISO;
  function draw({ status = 'No active case', id = '', urgency = '', color = '#3ddc97', note = 'Demo data only' } = {}) {
    g.fillStyle = '#0b2a4a'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#1aa6b7'; g.fillRect(0, 0, 512, 52);
    g.fillStyle = '#fff'; g.font = '700 28px "Segoe UI", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText('PAWLIVE  NGO DASHBOARD', 20, 27);
    drawPaw(g, 478, 26, 24, '#fff');
    g.fillStyle = color; g.fillRect(20, 76, 12, 110);
    g.fillStyle = '#fff'; g.font = '800 44px "Segoe UI", Arial, sans-serif';
    g.fillText(id || 'No case', 48, 98);
    g.font = '600 30px "Segoe UI", Arial, sans-serif'; g.fillStyle = '#cfe8ff';
    g.fillText(status, 48, 150);
    if (urgency) {
      g.fillStyle = color; g.fillRect(48, 172, 190, 40);
      g.fillStyle = '#0b2a4a'; g.font = '800 24px "Segoe UI", Arial, sans-serif';
      g.fillText('URGENCY: ' + urgency, 58, 193);
    }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '500 20px "Segoe UI", Arial, sans-serif';
    g.fillText(note, 20, 236);
    tex.needsUpdate = true;
  }
  draw();
  return { tex, draw };
}
