// Shared materials and procedural textures (no external image assets needed).
import * as THREE from 'three';

const cache = new Map();

/** One material per colour: keeps draw state changes low. */
export function colorMaterial(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...opts }));
  }
  return cache.get(key);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** Window grid for facades: map = daylight, emissiveMap = lit windows at night. */
export function makeWindowTextures() {
  const s = 64;
  const day = canvas(s, s);
  const g = day.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#2c3d52';
  for (const x of [6, 38]) for (const y of [8, 40]) g.fillRect(x, y, 20, 16);
  const night = canvas(s, s);
  const n = night.getContext('2d');
  n.fillStyle = '#000000'; n.fillRect(0, 0, s, s);
  n.fillStyle = '#ffd27a';
  for (const x of [6, 38]) for (const y of [8, 40]) if (Math.random() < 0.6) n.fillRect(x, y, 20, 16);
  const map = new THREE.CanvasTexture(day);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(night);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, emissiveMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }
  return { map, emissiveMap };
}

/** Green Sri Lankan-style road/landmark sign with bilingual text. */
export function makeSignTexture(lines) {
  const c = canvas(512, 160);
  const g = c.getContext('2d');
  g.fillStyle = '#1d6b3a';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = '"Noto Sans Sinhala", "Noto Sans", "Segoe UI", sans-serif';
  if (lines.length === 1) {
    g.font = `bold 58px ${font}`;
    g.fillText(lines[0], 256, 80);
  } else {
    g.font = `bold 46px ${font}`;
    g.fillText(lines[0], 256, 58);
    g.font = `bold 38px ${font}`;
    g.fillText(lines[1], 256, 112);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Yellow Sri Lankan-style plate (black text). */
export function makePlateTexture(text) {
  const c = canvas(256, 96);
  const g = c.getContext('2d');
  g.fillStyle = '#f2c200';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 88);
  g.fillStyle = '#111';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 56px "Arial", sans-serif';
  g.fillText(text, 128, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
