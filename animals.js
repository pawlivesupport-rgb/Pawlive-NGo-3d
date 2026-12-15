// Toy-style animals and the person. All characters face +X in their own space.
import * as THREE from 'three';
import { mat, box, cyl, sph, grp, rad } from './helpers.js';

const darken = (hex, f = 0.7) => new THREE.Color(hex).multiplyScalar(f);

export function makeDog(o = {}) {
  const {
    fur = 0xc98b4f, patch = 0xfff4e6, ear = null, size = 1,
    collar = 0xd62828, earType = 'flop', tailLen = 1,
  } = o;
  const group = new THREE.Group();
  const rig = grp(group);
  const furM = mat(fur, { roughness: 0.95 });
  const patchM = mat(patch, { roughness: 0.95 });
  const earM = mat(ear ?? darken(fur, 0.62), { roughness: 0.95 });
  const dark = mat(0x151515, { roughness: 0.45 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 1.7, 4, 12), furM);
  body.rotation.z = Math.PI / 2; body.position.set(0, 1.55, 0);
  body.castShadow = true; rig.add(body);
  sph(rig, patchM, 0.55, 0.95, 1.35, 0, { sx: 0.9, sy: 0.85, sz: 0.95 });             // chest patch
  sph(rig, patchM, 0.42, -0.2, 1.05, 0, { sx: 1.9, sy: 0.55, sz: 1.0 });              // belly patch

  const head = grp(rig, 1.5, 2.0, 0);
  sph(head, furM, 0.64, 0.55, 0.22, 0);
  box(head, patchM, 0.8, 0.46, 0.5, 1.0, -0.2, 0);
  sph(head, dark, 0.15, 1.42, -0.05, 0, { seg: 8 });
  sph(head, dark, 0.09, 0.95, 0.5, 0.3, { seg: 8 });
  sph(head, dark, 0.09, 0.95, 0.5, -0.3, { seg: 8 });
  [-1, 1].forEach((s) => {
    if (earType === 'flop') {
      const e = box(head, earM, 0.22, 0.72, 0.42, 0.35, 0.18, 0.45 * s);
      e.rotation.x = 0.32 * s; e.rotation.z = 0.18;
    } else {
      const e = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 4), earM);
      e.position.set(0.35, 1.0, 0.4 * s); e.castShadow = true; head.add(e);
    }
  });

  // collar
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 14), mat(collar));
  col.rotation.y = Math.PI / 2; col.position.set(1.42, 1.85, 0); col.rotation.x = 0.15; rig.add(col);

  const tail = grp(rig, -1.6, 1.95, 0);
  const tl = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.7 * tailLen, 3, 8), furM);
  tl.position.set(0, 0.4 * tailLen, 0); tl.castShadow = true; tail.add(tl);
  tail.rotation.z = 0.7;

  const legs = {};
  [['fl', 1.05, 0.46], ['fr', 1.05, -0.46], ['bl', -1.05, 0.46], ['br', -1.05, -0.46]].forEach(([k, x, z]) => {
    const p = grp(rig, x, 1.05, z);
    cyl(p, furM, 0.2, 0.95, 0, -0.95, 0, { seg: 8 });
    sph(p, patchM, 0.26, 0, -0.95, 0, { sy: 0.7, seg: 8 });
    legs[k] = p;
  });

  group.scale.setScalar(size);
  return { group, rig, head, tail, legs, parts: { body, furM } };
}

// phase in radians, amp = swing amplitude
export function walkPose(dog, phase, amp = 0.7) {
  const a = Math.sin(phase) * amp;
  dog.legs.fl.rotation.z = a; dog.legs.br.rotation.z = a;
  dog.legs.fr.rotation.z = -a; dog.legs.bl.rotation.z = -a;
  dog.rig.position.y = Math.abs(Math.sin(phase)) * 0.12 * (amp / 0.7);
  dog.tail.rotation.y = Math.sin(phase * 2) * 0.5;
}

export function standPose(dog) {
  Object.values(dog.legs).forEach((l) => { l.rotation.z = 0; });
  dog.rig.position.y = 0;
}

// Toy dog lying on its side, bandaged, with a clearly fake wound (safe prop)
export function makeInjuredDog() {
  const dog = makeDog({ fur: 0xcf9a62, patch: 0xfff4e6, size: 1.25, collar: 0x1aa6b7 });
  const { rig } = dog;
  const white = mat(0xffffff, { roughness: 0.9 });
  const red = mat(0xb3121b, { roughness: 0.6 });

  // bandage around the head (like a head wrap) and one around the hind leg
  const hb = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.12, 8, 16), white);
  hb.position.set(0.55, 0.3, 0); hb.rotation.y = Math.PI / 2; dog.head.add(hb);
  const lb = cyl(dog.legs.bl, white, 0.26, 0.55, 0, -0.78, 0, { seg: 10 });
  // wound pad on the upper flank (local -z becomes the upward side when lying)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.1), white);
  pad.position.set(-0.4, 1.7, -0.7); pad.castShadow = true; rig.add(pad);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), red);
  spot.position.set(-0.4, 1.7, -0.77); spot.scale.set(1, 1, 0.4); rig.add(spot);

  // lying on its side
  rig.rotation.x = Math.PI / 2 * 0.985;
  rig.position.set(0, 0.78, -1.5);
  dog.head.rotation.z = 0.25;
  dog.tail.rotation.z = 1.3;
  dog.legs.fl.rotation.z = 0.5; dog.legs.fr.rotation.z = 0.7;
  dog.legs.bl.rotation.z = -0.5; dog.legs.br.rotation.z = -0.65;
  return dog;
}

export function makeCat(o = {}) {
  const { fur = 0x8f8f94, stripe = 0x5d5d63, size = 1 } = o;
  const group = new THREE.Group();
  const furM = mat(fur, { roughness: 0.95 });
  const dark = mat(0x151515, { roughness: 0.4 });
  const pink = mat(0xe8a5b0);
  const rig = grp(group);
  sph(rig, furM, 0.62, 0, 0.95, 0, { sx: 0.85, sy: 1.15, sz: 0.85 });                 // sitting body
  sph(rig, mat(0xffffff), 0.4, 0.3, 0.8, 0, { sx: 0.6, sy: 1.0, sz: 0.8 });           // chest
  const head = grp(rig, 0.15, 1.95, 0);
  sph(head, furM, 0.44, 0, 0, 0);
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 4), furM);
    e.position.set(-0.02, 0.42, 0.24 * s); e.castShadow = true; head.add(e);
    sph(head, dark, 0.06, 0.38, 0.08, 0.16 * s, { seg: 6 });
  });
  sph(head, pink, 0.06, 0.43, -0.04, 0, { seg: 6 });
  const tail = grp(rig, -0.5, 0.35, 0);
  const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.2, 3, 8), mat(stripe));
  t.position.set(-0.3, 0.5, 0); t.rotation.z = 0.7; t.castShadow = true; tail.add(t);
  [-1, 1].forEach((s) => cyl(rig, furM, 0.13, 0.5, 0.35, 0, 0.22 * s, { seg: 8 }));
  group.scale.setScalar(size);
  return { group, rig, head, tail };
}

export function makePerson(o = {}) {
  const { shirt = 0x1aa6b7, pants = 0x26344f, skin = 0xe0ac82, hair = 0x2a1c12 } = o;
  const group = new THREE.Group();
  const skinM = mat(skin), shirtM = mat(shirt), pantsM = mat(pants), hairM = mat(hair), shoeM = mat(0x222222);
  // legs + shoes
  [-0.38, 0.38].forEach((z) => {
    box(group, shoeM, 1.15, 0.35, 0.62, 0.15, 0, z);
    cyl(group, pantsM, 0.34, 2.15, 0, 0.35, z, { seg: 10 });
  });
  box(group, pantsM, 1.0, 0.5, 1.45, 0, 2.3, 0);
  // torso + shoulders + neck + head
  box(group, shirtM, 1.0, 2.1, 1.6, 0, 2.7, 0);
  box(group, shirtM, 0.9, 0.4, 2.05, 0, 4.4, 0);
  cyl(group, skinM, 0.22, 0.35, 0, 4.78, 0, { seg: 8 });
  sph(group, skinM, 0.68, 0.05, 5.5, 0);
  const cap = sph(group, hairM, 0.72, -0.08, 5.68, 0, { sy: 0.72 });
  sph(group, mat(0x111111), 0.07, 0.68, 5.55, 0.25, { seg: 6 });
  sph(group, mat(0x111111), 0.07, 0.68, 5.55, -0.25, { seg: 6 });
  // arms raised, holding the phone in front of the face
  const arms = [];
  [1, -1].forEach((s) => {
    const arm = grp(group, 0, 4.4, 0.98 * s);
    const m = cyl(arm, shirtM, 0.27, 2.1, 0, 0, 0, { seg: 8 });
    m.rotation.z = -Math.PI / 2; m.position.set(1.05, 0, 0);
    sph(arm, skinM, 0.3, 2.15, 0, 0, { seg: 8 });
    arm.rotation.y = 0.37 * s; arm.rotation.z = 0.26;
    arms.push(arm);
  });
  // phone
  const phone = grp(group, 2.45, 5.0, 0);
  box(phone, mat(0x10161d, { roughness: 0.3 }), 0.14, 1.5, 0.78, 0, -0.75, 0);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.36), screenMat);
  screen.rotation.y = -Math.PI / 2; screen.position.set(-0.075, 0, 0); phone.add(screen);
  const flashLed = sph(phone, new THREE.MeshBasicMaterial({ color: 0xfff3c0 }), 0.08, 0.1, 0.55, 0.22, { seg: 6, cast: false });
  return { group, phone, screen, screenMat, flashLed, arms };
}
