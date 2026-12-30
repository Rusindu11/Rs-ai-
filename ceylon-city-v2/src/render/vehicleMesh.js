// Procedural vehicle models. Convention: the front of the vehicle is -Z (matches heading h).
import * as THREE from 'three';
import { colorMaterial, makePlateTexture } from './materials.js';

const glass = new THREE.MeshStandardMaterial({ color: '#1a2330', roughness: 0.1, metalness: 0.4 });
const tyre = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 });
const headMat = new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: 0xffffff, emissiveIntensity: 0 });
const brakeMat = new THREE.MeshStandardMaterial({ color: '#7a0c0c', emissive: 0xff2020, emissiveIntensity: 0 });
const barRed = new THREE.MeshStandardMaterial({ color: '#ff1d1d', emissive: 0xff1d1d, emissiveIntensity: 0 });
const barBlue = new THREE.MeshStandardMaterial({ color: '#1d4dff', emissive: 0x1d4dff, emissiveIntensity: 0 });

/**
 * Build a vehicle group.
 * spec: entry from vehicles.js; paint: hex colour; opts: { police, plate }
 * Returns { group, lights: { head, brake }, lightBar?: {red, blue} }.
 */
export function buildVehicleMesh(spec, paint, opts = {}) {
  const g = new THREE.Group();
  const { w, h, l } = spec.size;
  const body = colorMaterial(opts.police ? '#f5f7fa' : paint, { roughness: 0.45, metalness: 0.25 });
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const wheelR = spec.body === 'tuktuk' ? 0.38 : 0.36;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  if (spec.body === 'tuktuk') {
    // Three-wheeled auto-rickshaw: small front wheel, rear axle with two wheels, canopy.
    add(new THREE.BoxGeometry(w, 0.5, l * 0.6), body, 0, 0.55, 0.3);
    add(new THREE.BoxGeometry(w * 0.9, 0.6, 1.0), body, 0, 0.85, -0.7);
    add(new THREE.BoxGeometry(w * 1.05, 1.0, l * 0.6), colorMaterial('#f2c200'), 0, 1.4, 0.4);
    const canopy = add(new THREE.ConeGeometry(w * 0.85, 0.9, 4), colorMaterial('#15171c'), 0, 2.1, 0.4);
    canopy.rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(w * 0.9, 0.05, 0.05), glass, 0, 1.45, -1.2);
    for (const x of [-w * 0.45, w * 0.45]) {
      const wh = new THREE.Mesh(wheelGeo, tyre); wh.position.set(x, wheelR, l * 0.25); wh.rotation.y = 0; g.add(wh);
    }
    const front = new THREE.Mesh(wheelGeo, tyre); front.position.set(0, wheelR, -l * 0.42); g.add(front);
    const lights = { head: [], brake: [] };
    const hl = add(new THREE.SphereGeometry(0.16, 8, 6), headMat, 0, 0.9, -l * 0.5);
    lights.head.push(hl);
    return { group: g, lights, lightBar: null, plate: null };
  }

  // Four-wheeled body: lower body + cabin + glass band.
  const bodyH = h * 0.55;
  add(new THREE.BoxGeometry(w, bodyH, l), body, 0, wheelR + bodyH / 2, 0);
  const cabinH = h * 0.45;
  const cabinL = spec.body === 'sports' || spec.body === 'supercar' ? l * 0.45 : l * 0.55;
  add(new THREE.BoxGeometry(w * 0.88, cabinH, cabinL), body, 0, wheelR + bodyH + cabinH / 2, spec.body === 'suv' ? 0.2 : 0.1);
  add(new THREE.BoxGeometry(w * 0.92, cabinH * 0.7, cabinL * 0.95), glass, 0, wheelR + bodyH + cabinH * 0.55, spec.body === 'suv' ? 0.2 : 0.1);

  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
    for (const z of [-l * 0.32, l * 0.32]) {
      const wh = new THREE.Mesh(wheelGeo, tyre);
      wh.position.set(x, wheelR, z);
      wh.castShadow = true;
      g.add(wh);
    }
  }

  // Lights.
  const lights = { head: [], brake: [] };
  for (const x of [-w * 0.32, w * 0.32]) {
    lights.head.push(add(new THREE.BoxGeometry(0.4, 0.2, 0.08), headMat, x, wheelR + bodyH * 0.6, -l / 2 - 0.02));
    lights.brake.push(add(new THREE.BoxGeometry(0.42, 0.18, 0.08), brakeMat, x, wheelR + bodyH * 0.6, l / 2 + 0.02));
  }

  // Number plate (back) and police light bar.
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshStandardMaterial({
    map: makePlateTexture(opts.plate || 'CC-1001'), roughness: 0.6,
  }));
  plate.position.set(0, wheelR + bodyH * 0.35, l / 2 + 0.06);
  plate.rotation.y = Math.PI;
  g.add(plate);

  let lightBar = null;
  if (opts.police) {
    const bar = new THREE.Group();
    bar.position.set(0, wheelR + bodyH + cabinH + 0.1, 0.1);
    const r = add(new THREE.BoxGeometry(0.5, 0.2, 0.3), barRed, -0.3, 0, 0); g.remove(r); bar.add(r);
    const b = add(new THREE.BoxGeometry(0.5, 0.2, 0.3), barBlue, 0.3, 0, 0); g.remove(b); bar.add(b);
    g.add(bar);
    lightBar = { red: barRed, blue: barBlue };
  }
  return { group: g, lights, lightBar, plate };
}

/** Set headlight/brake light intensities. */
export function setVehicleLights(mesh, { headlights = false, braking = false }) {
  for (const m of mesh.lights.head) m.material.emissiveIntensity = headlights ? 2.2 : 0;
  for (const m of mesh.lights.brake) m.material.emissiveIntensity = braking ? 2.5 : 0.3;
}
