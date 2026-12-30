// Low-poly human model with procedural walk / run / jump / swim / sit animation.
// Front of the character is -Z (matches heading h). Height about 1.75 m.
import * as THREE from 'three';
import { colorMaterial } from './materials.js';

const skin = colorMaterial('#c68c5e', { roughness: 0.7 });
const hair = colorMaterial('#1b1410', { roughness: 0.9 });
const shoe = colorMaterial('#f2f2f2', { roughness: 0.6 });

export function buildCharacter(outfit = {}) {
  const shirt = colorMaterial(outfit.shirt || '#16181d', { roughness: 0.8 });
  const pants = colorMaterial(outfit.pants || '#2b3445', { roughness: 0.8 });
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.85; root.add(hips);
  const legMesh = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 0.24), pants);
    leg.position.y = -0.4;
    leg.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.36), shoe);
    foot.position.set(0, -0.84, -0.06);
    pivot.add(leg, foot);
    return pivot;
  };
  const legL = legMesh(-0.13), legR = legMesh(0.13);
  hips.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.7, 0.26), shirt);
  torso.position.y = 1.2;
  torso.castShadow = true;
  root.add(torso);
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.24), pants);
  pelvis.position.y = 0.88;
  root.add(pelvis);

  const armMesh = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.5, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18), shirt);
    arm.position.y = -0.3;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), skin);
    hand.position.y = -0.66;
    pivot.add(arm, hand);
    return pivot;
  };
  const armL = armMesh(-0.31), armR = armMesh(0.31);
  root.add(armL, armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
  head.position.y = 1.75;
  head.castShadow = true;
  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), hair);
  hairMesh.position.y = 1.78;
  root.add(head, hairMesh);

  const parts = { root, hips, legL, legR, armL, armR, head, torso, phase: 0, pose: 'stand' };
  return parts;
}

/**
 * Animate a character. state: { speed (m/s), running, airborne, swimming, seated }
 */
export function animateCharacter(c, state, dt) {
  const { speed = 0, running = false, airborne = false, swimming = false, seated = false } = state;
  const moving = speed > 0.2;
  const freq = running ? 11 : 7;
  if (moving && !airborne && !swimming) c.phase += dt * freq * Math.min(1.4, speed / 3);
  const swing = moving && !airborne && !swimming ? Math.sin(c.phase) * (running ? 0.9 : 0.55) : 0;

  if (seated) {
    c.legL.rotation.x = -1.4; c.legR.rotation.x = -1.4;
    c.armL.rotation.x = -0.6; c.armR.rotation.x = -0.6;
    c.root.position.y = 0.0;
  } else if (airborne) {
    c.legL.rotation.x = -0.4; c.legR.rotation.x = 0.5;
    c.armL.rotation.x = -2.6; c.armR.rotation.x = -2.6;
  } else if (swimming) {
    const s = Math.sin(c.phase * 0.7);
    c.armL.rotation.x = -2.2 + s * 1.2; c.armR.rotation.x = -2.2 - s * 1.2;
    c.legL.rotation.x = Math.sin(c.phase * 0.5) * 0.4; c.legR.rotation.x = -Math.sin(c.phase * 0.5) * 0.4;
    c.root.position.y = -0.55;
    c.phase += dt * 4;
  } else {
    c.legL.rotation.x = swing; c.legR.rotation.x = -swing;
    c.armL.rotation.x = -swing * 0.8; c.armR.rotation.x = swing * 0.8;
    c.root.position.y = 0;
  }
  c.pose = seated ? 'sit' : airborne ? 'jump' : swimming ? 'swim' : moving ? 'walk' : 'stand';
}
