// Builds the static city from the simulation layout: ground, roads, sidewalks,
// lane markings, buildings, landmarks, street lights, trees, mountains, port and sea.
import * as THREE from 'three';
import {
  GRID, BEACH_X, SEA_X, MOUNTAIN_Z, ROAD_HALF_WIDTH, SIDEWALK_OFFSET, POI_DEFS, poiPosition, BOUNDS,
} from '../sim/layout.js';
import { rng } from '../sim/math.js';
import { colorMaterial, makeWindowTextures, makeSignTexture } from './materials.js';

const KIND_COLOR = {
  landmark: '#f4efe4', shop: '#e6b84d', hospital: '#f7f7f7', police: '#2d4f8a',
  garage: '#7a8592', fuel: '#d64541', park: '#7fae5f', port: '#9aa3ad',
};

const dummy = new THREE.Object3D();

export function buildCity(layout, scene, { quality = 'medium' } = {}) {
  const root = new THREE.Group();
  root.name = 'city';
  scene.add(root);
  const rand = rng(99);
  const windows = makeWindowTextures();
  const buildingMats = [];
  const shadowCasters = quality !== 'low';

  // Ground (land) and beach.
  const land = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    colorMaterial('#7d9b5e', { roughness: 1 }),
  );
  land.rotation.x = -Math.PI / 2;
  land.position.set(0, -0.05, 0);
  land.receiveShadow = true;
  root.add(land);

  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(SEA_X - BEACH_X, 1400),
    colorMaterial('#e6d3a3', { roughness: 1 }),
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set((SEA_X + BEACH_X) / 2, 0.02, 0);
  beach.receiveShadow = true;
  root.add(beach);

  // Roads and pavements.
  const asphalt = colorMaterial('#3b3f46', { roughness: 0.9 });
  const pave = colorMaterial('#cdc7b8', { roughness: 0.95 });
  for (const r of layout.roads) {
    const len = Math.abs(r.x1 - r.x0) + Math.abs(r.z1 - r.z0) + 40; // pad to meet the map edges
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const isX = r.axis === 'x';
    const road = new THREE.Mesh(new THREE.PlaneGeometry(isX ? len : ROAD_HALF_WIDTH * 2, isX ? ROAD_HALF_WIDTH * 2 : len), asphalt);
    road.rotation.x = -Math.PI / 2;
    road.position.set(cx, 0.03, cz);
    road.receiveShadow = true;
    root.add(road);
    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(isX ? len : 4.5, isX ? 4.5 : len), pave);
      walk.rotation.x = -Math.PI / 2;
      const off = side * (ROAD_HALF_WIDTH + 2.25);
      walk.position.set(isX ? cx : cx + off, 0.05, isX ? cz + off : cz);
      walk.receiveShadow = true;
      root.add(walk);
    }
  }

  // Centre lane dashes (instanced).
  const dashCount = layout.roads.reduce((n, r) => n + Math.floor((Math.abs(r.x1 - r.x0) + Math.abs(r.z1 - r.z0)) / 8), 0);
  const dashes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.25, 0.02, 3), colorMaterial('#f1f1ee', { roughness: 0.6 }), dashCount,
  );
  let di = 0;
  for (const r of layout.roads) {
    const isX = r.axis === 'x';
    const len = Math.abs(r.x1 - r.x0) + Math.abs(r.z1 - r.z0);
    const start = isX ? r.x0 : r.z0;
    for (let k = 0; k < len / 8; k++) {
      const p = start + k * 8 + 4;
      dummy.position.set(isX ? p : r.x0, 0.06, isX ? r.z0 : p);
      dummy.rotation.set(0, isX ? 0 : Math.PI / 2, 0);
      dummy.updateMatrix();
      dashes.setMatrixAt(di++, dummy.matrix);
    }
  }
  dashes.count = di;
  root.add(dashes);

  // Buildings with windows; landmarks get their own colour and a sign.
  for (const b of layout.buildings) {
    const w = b.hx * 2, d = b.hz * 2;
    const geo = new THREE.BoxGeometry(w, b.h, d);
    const tex = windows.map.clone();
    tex.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(b.h / 4)));
    tex.needsUpdate = true;
    const emi = windows.emissiveMap.clone();
    emi.repeat.copy(tex.repeat);
    emi.needsUpdate = true;
    const color = b.kind === 'landmark' || b.id.startsWith('poi_') ? KIND_COLOR[poiKind(b.id)] || b.color : b.color;
    const mat = new THREE.MeshStandardMaterial({
      color, map: tex, roughness: 0.8, emissive: 0xffd9a0, emissiveMap: emi, emissiveIntensity: 0,
    });
    buildingMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(b.cx, b.h / 2, b.cz);
    mesh.castShadow = shadowCasters;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Landmark signs (bilingual) on the front of each POI building.
  for (const p of POI_DEFS) {
    if (p.kind === 'park') continue;
    const pos = poiPosition(p.id);
    const b = layout.buildings.find((x) => x.id === `poi_${p.id}`);
    if (!b) continue;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.8),
      new THREE.MeshStandardMaterial({ map: makeSignTexture([p.name.si, p.name.en]), roughness: 0.6 }),
    );
    sign.position.set(b.cx, Math.min(b.h - 2, 6), b.cz + b.hz + 0.06);
    root.add(sign);
    void pos;
  }

  // Park with trees.
  const parkCenter = layout.parks[0];
  const parkTrees = [];
  for (let i = 0; i < 70; i++) {
    parkTrees.push({ x: parkCenter.x + (rand() - 0.5) * 110, z: parkCenter.z + (rand() - 0.5) * 110 });
  }
  // Street trees on the pavements.
  for (const r of layout.roads) {
    const isX = r.axis === 'x';
    const len = Math.abs(r.x1 - r.x0) + Math.abs(r.z1 - r.z0);
    for (let p = 20; p < len - 20; p += 30) {
      const base = isX ? r.x0 + p : r.z0 + p;
      if (rand() < 0.5) parkTrees.push(isX ? { x: base, z: r.z0 + SIDEWALK_OFFSET } : { x: r.x0 + SIDEWALK_OFFSET, z: base });
    }
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 3.5, 6), colorMaterial('#6b4a2e'), parkTrees.length);
  const canopy = new THREE.InstancedMesh(new THREE.SphereGeometry(3.2, 10, 8), colorMaterial('#3f8a3c', { roughness: 0.9 }), parkTrees.length);
  parkTrees.forEach((t, i) => {
    const s = 0.8 + rand() * 0.5;
    dummy.position.set(t.x, 1.75 * s, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, s, s);
    dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, 4.6 * s, t.z); dummy.updateMatrix(); canopy.setMatrixAt(i, dummy.matrix);
  });
  dummy.scale.set(1, 1, 1);
  if (shadowCasters) { canopy.castShadow = true; }
  root.add(trunks, canopy);

  // Street lamps (instanced poles + emissive heads, lit at night).
  const lampPositions = [];
  for (const r of layout.roads) {
    const isX = r.axis === 'x';
    const len = Math.abs(r.x1 - r.x0) + Math.abs(r.z1 - r.z0);
    for (let p = 10; p < len - 10; p += 40) {
      const base = isX ? r.x0 + p : r.z0 + p;
      lampPositions.push(isX ? { x: base, z: r.z0 - SIDEWALK_OFFSET } : { x: r.x0 - SIDEWALK_OFFSET, z: base });
      lampPositions.push(isX ? { x: base, z: r.z0 + SIDEWALK_OFFSET } : { x: r.x0 + SIDEWALK_OFFSET, z: base });
    }
  }
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 7, 6), colorMaterial('#5d6168'), lampPositions.length);
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: 0xffd27a, emissiveIntensity: 0 });
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 8, 6), lampMat, lampPositions.length);
  lampPositions.forEach((p, i) => {
    dummy.position.set(p.x, 3.5, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 7.1, p.z); dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  });
  root.add(poles, heads);

  // Port: container stacks and gantry cranes near the quay.
  const containerColors = ['#c2182b', '#1f5fbf', '#f2c200', '#2a7d4f', '#e8e8ea'];
  const containers = [];
  for (let i = 0; i < 48; i++) {
    const col = i % 12, row = Math.floor(i / 12) % 2, stack = Math.floor(i / 24);
    containers.push({ x: 322 + col * 6, z: 210 + stack * 9, y: 1.3 + row * 2.6, color: containerColors[i % containerColors.length] });
  }
  const contMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(5.8, 2.4, 2.4), colorMaterial('#ffffff'), containers.length);
  containers.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    contMesh.setMatrixAt(i, dummy.matrix);
    contMesh.setColorAt(i, new THREE.Color(c.color));
  });
  contMesh.castShadow = shadowCasters;
  root.add(contMesh);
  for (let i = 0; i < 4; i++) {
    const crane = new THREE.Mesh(new THREE.BoxGeometry(2.5, 34, 2.5), colorMaterial('#e2783a'));
    crane.position.set(330 + i * 18, 17, 170);
    crane.castShadow = shadowCasters;
    root.add(crane);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(26, 1.6, 2), colorMaterial('#e2783a'));
    arm.position.set(330 + i * 18 - 6, 33, 170);
    root.add(arm);
  }

  // Sea with animated waves.
  const seaGeo = new THREE.PlaneGeometry(900, 1200, 60, 80);
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = Float32Array.from(seaGeo.attributes.position.array);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({
    color: '#1b7ba3', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.92,
  }));
  sea.position.set(SEA_X + 450, 0, -20);
  sea.receiveShadow = true;
  root.add(sea);

  // Mountains to the north (decorative backdrop).
  const mountainMat = colorMaterial('#4f7a4a', { roughness: 1 });
  for (let x = BOUNDS.minX - 80; x < BOUNDS.maxX + 120; x += 55) {
    const h = 110 + rand() * 120;
    const m = new THREE.Mesh(new THREE.ConeGeometry(70 + rand() * 50, h, 7), mountainMat);
    m.position.set(x, h / 2 - 10, MOUNTAIN_Z - rand() * 40);
    root.add(m);
  }

  const seaUpdate = (t) => {
    const pos = seaGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
      pos.setY(i, Math.sin(x * 0.03 + t * 1.2) * 0.45 + Math.cos(z * 0.05 + t * 0.9) * 0.3);
    }
    pos.needsUpdate = true;
    if (quality !== 'low' || Math.floor(t * 4) % 2 === 0) seaGeo.computeVertexNormals();
  };

  return {
    root,
    buildingMats,
    lampMat,
    seaUpdate,
    setNight(f) {
      for (const m of buildingMats) m.emissiveIntensity = f * 0.9;
      lampMat.emissiveIntensity = f * 2.5;
    },
  };
}

function poiKind(id) {
  const poi = POI_DEFS.find((p) => id === `poi_${p.id}`);
  return poi ? poi.kind : 'landmark';
}
