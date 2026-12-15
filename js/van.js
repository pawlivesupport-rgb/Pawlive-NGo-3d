// Rescue van (about 14 x 7 x 7.5 cm). Faces +Z.
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, plane } from './helpers.js';
import { vanTexture, redCrossTexture } from './textures.js';

export function makeVan() {
  const g = new THREE.Group();
  const white = mat(0xf8f8f6, { roughness: 0.45, metalness: 0.1 });
  const dark = mat(0x1c2630, { roughness: 0.25, metalness: 0.3 });
  const glass = mat(0x7fb7d6, { roughness: 0.08, metalness: 0.4 });

  // side profile (z, y) extruded across the width
  const s = new THREE.Shape();
  [[-7, 1.5], [-7, 7.5], [2.2, 7.5], [2.2, 5.4], [4.2, 5.4], [5.8, 3.4], [7, 3.2], [7, 1.5]].forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 6.8, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2); geo.translate(3.4, 0, 0);
  const body = new THREE.Mesh(geo, white); body.castShadow = body.receiveShadow = true; g.add(body);
  box(g, dark, 6.9, 0.9, 13.6, 0, 0.7, 0);                            // chassis
  box(g, mat(0x333b44), 6.9, 0.6, 0.5, 0, 1.0, 7.1);                  // bumpers
  box(g, mat(0x333b44), 6.9, 0.6, 0.5, 0, 1.0, -7.1);

  // windows
  const ws = plane(g, glass, 5.8, 2.56, 0, 4.4, 5.0);
  ws.rotation.x = -0.675; ws.position.add(new THREE.Vector3(0, 0.02, 0.03));
  [3.43, -3.43].forEach((x) => {
    const w = plane(g, glass, 2.0, 1.5, x, 4.3, 3.3); w.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
  });
  // livery
  const liv = new THREE.MeshStandardMaterial({ map: vanTexture(), roughness: 0.5 });
  const lr = plane(g, liv, 9.0, 5.6, 3.42, 4.5, -2.4); lr.rotation.y = Math.PI / 2;
  const ll = plane(g, liv, 9.0, 5.6, -3.42, 4.5, -2.4); ll.rotation.y = -Math.PI / 2;
  const cross = plane(g, new THREE.MeshStandardMaterial({ map: redCrossTexture() }), 3.2, 3.2, 0, 4.6, -7.02);
  cross.rotation.y = Math.PI;

  // wheels
  [[3.4, 4.4], [-3.4, 4.4], [3.4, -4.0], [-3.4, -4.0]].forEach(([x, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.9, 16), mat(0x15181b, { roughness: 0.9 }));
    w.rotation.z = Math.PI / 2; w.position.set(x, 1.2, z); w.castShadow = true; g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 10), mat(0xcfd5db, { metalness: 0.6, roughness: 0.3 }));
    hub.rotation.z = Math.PI / 2; hub.position.set(x, 1.2, z); g.add(hub);
  });

  // lights
  const head = new THREE.MeshBasicMaterial({ color: 0xfff3c0 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xaa1111, emissive: 0xaa1111, emissiveIntensity: 0.5 });
  [-2.3, 2.3].forEach((x) => { sph(g, head, 0.42, x, 2.45, 7.0, { seg: 8, cast: false }); sph(g, tail, 0.36, x, 2.6, -7.05, { seg: 8, cast: false }); });
  box(g, dark, 3.8, 1.1, 0.12, 0, 1.9, 7.03);                         // grille

  // roof light bar + siren light
  const barRed = new THREE.MeshStandardMaterial({ color: 0xd62828, emissive: 0xff1a1a, emissiveIntensity: 0.1 });
  const barBlue = new THREE.MeshStandardMaterial({ color: 0x2a6fdb, emissive: 0x2a6fdb, emissiveIntensity: 0.1 });
  box(g, dark, 4.2, 0.35, 1.3, 0, 7.5, -0.6);
  box(g, barRed, 1.9, 0.5, 1.1, -1.0, 7.85, -0.6, { cast: false });
  box(g, barBlue, 1.9, 0.5, 1.1, 1.0, 7.85, -0.6, { cast: false });
  const light = new THREE.PointLight(0xff2a2a, 0, 26, 1.5);
  light.position.set(0, 9, -0.6); g.add(light);

  function siren(on, t) {
    if (!on) { barRed.emissiveIntensity = 0.1; barBlue.emissiveIntensity = 0.1; light.intensity = 0; return; }
    const a = Math.sin(t * 14) > 0;
    barRed.emissiveIntensity = a ? 2.4 : 0.1;
    barBlue.emissiveIntensity = a ? 0.1 : 2.4;
    light.color.set(a ? 0xff2a2a : 0x2a6fff);
    light.intensity = 22;
  }
  return { group: g, siren };
}
