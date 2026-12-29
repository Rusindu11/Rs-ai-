import * as THREE from 'three';

/* ============================================================
   GRAND CITY VI — Leonida Mod (fan-made, browser open-world)
   Drive / walk / missions / police / mod menu — all in one file.
   ============================================================ */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const choice = arr => arr[Math.floor(Math.random() * arr.length)];
function angDiff(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
function angLerp(a, b, t) { return a + angDiff(b, a) * t; }
const fmt$ = n => '$' + Math.round(n).toLocaleString('en-US');

const ROADS = [-150, -100, -50, 0, 50, 100, 150];
const WORLD = 215;

/* ---------------- State ---------------- */
const G = {
  started: false, paused: false, ended: false,
  god: false, fastTime: false, rain: false, neon: false, bigHead: false,
  timeScale: 1, trafficDensity: 0.55,
  money: 2500, health: 100, armor: 40, wanted: 0,
  sinceCrime: 99, bust: 0, hour: 17.66,
  missionIdx: 0, freeTarget: null, raceIdx: -1, raceTime: 0, talked: false,
  freeReward: 500, damageCooldown: 0, fireTimer: null,
};
const player = { group: null, parts: null, velY: 0, grounded: true, phase: 0, yaw: Math.PI, speedSmooth: 0 };
const drive = { car: null, prevX: 0, prevZ: 0 };
const cam = { yaw: Math.PI / 2 + 0.45, pitch: 0.34, dist: 11, fov: 62 };
const keys = {};
const joy = { x: 0, y: 0, active: false };
let missionTarget = { x: 148, z: -34 };
let stolenCar = null;

/* ---------------- Renderer / Scene ---------------- */
$('loading').classList.remove('hidden');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
$('canvas-wrap').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xff9e5e);
scene.fog = new THREE.Fog(0xff9e5e, 130, 460);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 900);

const hemi = new THREE.HemisphereLight(0xffd9a0, 0x33415e, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffb36b, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -110; sun.shadow.camera.right = 110;
sun.shadow.camera.top = 110; sun.shadow.camera.bottom = -110;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 420;
sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);
const headSpot = new THREE.SpotLight(0xfff2c4, 0, 55, 0.55, 0.45, 1.2);
scene.add(headSpot); scene.add(headSpot.target);

/* ---------------- Procedural textures ---------------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function buildingTexture(base, win) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(255,255,255,.16)'); grd.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) {
      g.fillStyle = Math.random() < 0.28 ? '#ffd76a' : win;
      g.globalAlpha = rand(0.55, 1);
      g.fillRect(14 + x * 48, 14 + y * 30, 30, 18);
    }
    g.globalAlpha = 1;
  });
}
const buildingMats = [
  ['#f7c8d8', '#375a78'], ['#a8e6e0', '#2c4a63'], ['#ffe3a3', '#5d4a2f'], ['#f5f0e6', '#41627d'],
  ['#ffb59e', '#51406b'], ['#b8d8ff', '#27435f'], ['#e6d7ff', '#463a6b'],
].map(([b, w]) => new THREE.MeshStandardMaterial({ map: buildingTexture(b, w), roughness: 0.85, metalness: 0.05 }));
const roadTexV = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#2e323b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(rand(0, w), rand(0, h), 2, 2); }
  g.fillStyle = '#e8e8e8'; g.fillRect(5, 0, 4, h); g.fillRect(w - 9, 0, 4, h);
  g.fillStyle = '#ffd54f'; g.fillRect(w / 2 - 3, 10, 6, 62); g.fillRect(w / 2 - 3, 138, 6, 62);
});
roadTexV.wrapS = roadTexV.wrapT = THREE.RepeatWrapping; roadTexV.repeat.set(1, 26);
const roadTexH = roadTexV.clone(); roadTexH.center.set(.5, .5); roadTexH.rotation = Math.PI / 2; roadTexH.needsUpdate = true;
const waterTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#1b7fb8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { g.beginPath(); const y = rand(0, h); g.moveTo(rand(0, 90), y); g.lineTo(rand(90, w), y + rand(-4, 4)); g.stroke(); }
});
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(10, 18);
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); return this; };
}
function textSprite(text, { size = 44, fg = '#ffffff', bg = 'rgba(20,8,40,.72)', scale = [22, 5.5] } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(8, 30, 1008, 132, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.stroke();
  g.font = `900 ${size * 2}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = fg; g.fillText(text.toUpperCase(), 512, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  m.scale.set(scale[0], scale[1], 1);
  return m;
}

/* ---------------- World building ---------------- */
const colliders = []; // {x,z,hw,hd,h}
const neonMats = [];
const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff6c9, emissive: 0xffd76a, emissiveIntensity: 0.4 });
const std = (color, rough = .85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

{ // ground base
  const g = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std(0x4a7d5a, 1));
  g.rotation.x = -Math.PI / 2; g.position.y = -0.05; g.receiveShadow = true; scene.add(g);
}
// roads
{
  const matV = new THREE.MeshStandardMaterial({ map: roadTexV, roughness: .95 });
  const matH = new THREE.MeshStandardMaterial({ map: roadTexH, roughness: .95 });
  for (const r of ROADS) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(13, 396), matV);
    v.rotation.x = -Math.PI / 2; v.position.set(r, 0.02, 0); v.receiveShadow = true; scene.add(v);
    const hz = new THREE.Mesh(new THREE.PlaneGeometry(396, 13), matH);
    hz.rotation.x = -Math.PI / 2; hz.position.set(0, 0.021, r); hz.receiveShadow = true; scene.add(hz);
  }
}
// sidewalks + buildings per block
const BLOCK_CENTERS = [-175, -125, -75, -25, 25, 75, 125, 175];
const concreteMat = std(0xb9b3a4, 1);
const roofMat = std(0x3a3348, .95);
function addBuilding(cx, cz, w, h, d) {
  const mat = choice(buildingMats);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  b.position.set(cx, h / 2, cz); b.castShadow = true; b.receiveShadow = true; scene.add(b);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * .9, .6, d * .9), roofMat);
  roof.position.set(cx, h + .3, cz); roof.castShadow = true; scene.add(roof);
  if (Math.random() < .42) { // neon sign
    const col = choice([0xff2e88, 0x00e5ff, 0xffeb3b, 0x69f0ae, 0xff8a00]);
    const nm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2 });
    neonMats.push(nm);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(w * .65, 1.3, .25), nm);
    const side = choice([1, -1]);
    sign.position.set(cx + rand(-w / 5, w / 5), h * rand(.55, .8), cz + side * (d / 2 + .15));
    scene.add(sign);
  }
  if (Math.random() < .3) { // water tower / AC box on roof
    const ac = new THREE.Mesh(new THREE.BoxGeometry(rand(2, 3.5), 1.4, rand(2, 3)), std(0x8d99ae, .7, .3));
    ac.position.set(cx + rand(-w / 4, w / 4), h + 1.1, cz + rand(-d / 4, d / 4)); ac.castShadow = true; scene.add(ac);
  }
  colliders.push({ x: cx, z: cz, hw: w / 2, hd: d / 2, h });
}
function makeTree(x, z, s = 1) {
  const grp = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22 * s, .34 * s, 2.6 * s, 7), std(0x6d4c2f, 1));
  trunk.position.y = 1.3 * s; trunk.castShadow = true; grp.add(trunk);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.9 * s, 10, 8), std(choice([0x2e9e5b, 0x38b26a, 0x1f7a45]), 1));
  leaf.position.y = 3.6 * s; leaf.scale.y = .82; leaf.castShadow = true; grp.add(leaf);
  grp.position.set(x, 0, z); scene.add(grp);
}
function makePalm(x, z, s = 1) {
  const grp = new THREE.Group();
  const lean = rand(-.14, .14);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16 * s, .3 * s, 7 * s, 7), std(0x9a7b52, 1));
  trunk.position.y = 3.4 * s; trunk.rotation.z = lean; trunk.castShadow = true; grp.add(trunk);
  const top = new THREE.Group(); top.position.set(Math.sin(lean) * -6 * s, 6.8 * s, 0); grp.add(top);
  const leafMat = std(choice([0x2fae5f, 0x37c978, 0x1e8a4c]), 1);
  for (let i = 0; i < 8; i++) {
    const pivot = new THREE.Group(); pivot.rotation.y = (i / 8) * Math.PI * 2 + rand(-.2, .2);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(3.6 * s, .07, .6 * s), leafMat);
    leaf.position.x = 1.7 * s; leaf.rotation.z = -.5; leaf.castShadow = true;
    pivot.add(leaf); top.add(pivot);
  }
  for (let i = 0; i < 3; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(.28 * s, 8, 6), std(0x7a5a33, 1));
    nut.position.set(rand(-.4, .4), -.3, rand(-.4, .4)); top.add(nut);
  }
  grp.position.set(x, 0, z); scene.add(grp);
  colliders.push({ x, z, hw: .35, hd: .35, h: 7 });
}
function makeLamp(x, z) {
  const grp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 5.2, 8), std(0x37474f, .6, .4));
  pole.position.y = 2.6; pole.castShadow = true; grp.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), lampMat);
  bulb.position.y = 5.35; grp.add(bulb);
  grp.position.set(x, 0, z); scene.add(grp);
}
for (const cx of BLOCK_CENTERS) for (const cz of BLOCK_CENTERS) {
  const isPark = (cx === 25 && cz === -125);
  const isGarage = (cx === -175 && cz === 125);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(37, .3, 37), isPark ? std(0x3da35d, 1) : concreteMat);
  slab.position.set(cx, .13, cz); slab.receiveShadow = true; scene.add(slab);
  if (cx === 175) continue;              // beach strip — no buildings
  if (isGarage) continue;                // Pay'n Spray lot handled below
  if (isPark) {
    makeTree(cx - 10, cz - 10, 1.3); makeTree(cx + 11, cz + 6, 1.1); makeTree(cx - 4, cz + 12, 1.4); makeTree(cx + 8, cz - 13, 1);
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1, 18), std(0x90a4ae, .6, .2));
    fountain.position.set(cx, .7, cz); fountain.castShadow = true; scene.add(fountain);
    const fwater = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, .3, 18), new THREE.MeshStandardMaterial({ color: 0x29b6f6, roughness: .2, metalness: .1, transparent: true, opacity: .85 }));
    fwater.position.set(cx, 1.15, cz); scene.add(fwater);
    continue;
  }
  const downtownBoost = (Math.abs(cx) + Math.abs(cz)) < 90 ? 16 : 0;
  const cells = [[-9, -9], [9, -9], [-9, 9], [9, 9]];
  for (const [ox, oz] of cells) {
    if (Math.random() < .22) { makeTree(cx + ox, cz + oz, rand(.8, 1.2)); continue; }
    addBuilding(cx + ox + rand(-1.5, 1.5), cz + oz + rand(-1.5, 1.5), rand(11, 17), rand(10, 30) + downtownBoost, rand(11, 17));
  }
}
// lamps at intersections
for (const rx of ROADS) for (const rz of ROADS) { makeLamp(rx + 8.5, rz + 8.5); if (Math.random() < .5) makeLamp(rx - 8.5, rz - 8.5); }
// beach + palms + umbrellas
{
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(70, 400), std(0xf2d38b, 1));
  sand.rotation.x = -Math.PI / 2; sand.position.set(192, .03, 0); sand.receiveShadow = true; scene.add(sand);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 400), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(219, .32, 0); scene.add(foam);
  for (let z = -185; z <= 185; z += rand(11, 20)) makePalm(162 + rand(-2, 3), z + rand(-3, 3), rand(.9, 1.25));
  for (let i = 0; i < 16; i++) {
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 6), std(0xffffff, .5));
    pole.position.y = 1.2; pole.rotation.z = .25; grp.add(pole);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.9, .9, 10), std(choice([0xff2e88, 0x00bcd4, 0xffeb3b, 0xff8a00]), .8));
    umb.position.set(-.3, 2.4, 0); umb.castShadow = true; grp.add(umb);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, .25, .9), std(0xffffff, .8));
    bed.position.set(.6, .3, 1.2); bed.rotation.y = rand(-.5, .5); grp.add(bed);
    grp.position.set(rand(176, 200), 0, rand(-180, 180)); grp.rotation.y = rand(0, 6.28); scene.add(grp);
  }
}
const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x7fd4ff, transparent: true, opacity: .82, roughness: .25, metalness: .1 });
{
  const water = new THREE.Mesh(new THREE.PlaneGeometry(190, 420), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(312, .28, 0); scene.add(water);
}
// Pay'n Spray garage (west)
const GARAGE = { x: -168, z: 118 };
{
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, .25, 24), std(0xffd54f, .8));
  pad.position.set(GARAGE.x, .18, GARAGE.z); pad.receiveShadow = true; scene.add(pad);
  const b = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 10), std(0xffb300, .6, .3));
  b.position.set(-186, 3.5, GARAGE.z); b.castShadow = true; b.receiveShadow = true; scene.add(b);
  colliders.push({ x: -186, z: GARAGE.z, hw: 8, hd: 5, h: 7 });
  const sign = textSprite("Pay 'n Spray — $400", { fg: '#ffd54f', scale: [20, 4] });
  sign.position.set(GARAGE.x, 9.5, GARAGE.z); scene.add(sign);
}
// stunt ramp on beach
const RAMP = { x: 186, z: 70 };
{
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(7, .5, 13), std(0xff7043, .7));
  ramp.position.set(RAMP.x, 1.1, RAMP.z); ramp.rotation.x = .38; ramp.castShadow = true; ramp.receiveShadow = true; scene.add(ramp);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.2, .2, 1.4), std(0xffeb3b, .7));
  stripe.position.set(RAMP.x, 2.35, RAMP.z - 4.6); stripe.rotation.x = .38; scene.add(stripe);
  const sign = textSprite('STUNT JUMP!', { fg: '#ffab40', scale: [15, 3.2] });
  sign.position.set(RAMP.x, 8, RAMP.z); scene.add(sign);
}
// floating district signs + clouds
{
  const s1 = textSprite('DOWNTOWN', { scale: [26, 5] }); s1.position.set(0, 34, -25); scene.add(s1);
  const s2 = textSprite('🏖 OCEAN BEACH', { fg: '#7CFCFF', scale: [26, 5] }); s2.position.set(178, 26, -40); scene.add(s2);
  const s3 = textSprite('PORT LEONIDA', { fg: '#ffab91', scale: [26, 5] }); s3.position.set(-160, 28, -160); scene.add(s3);
}
const clouds = [];
{
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: 1 });
  for (let i = 0; i < 14; i++) {
    const grp = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(rand(4, 9), 8, 6), cm);
      s.position.set(j * rand(4, 7) - 8, rand(-1, 1), rand(-3, 3)); s.scale.y = .45; grp.add(s);
    }
    grp.position.set(rand(-260, 260), rand(65, 95), rand(-260, 260)); scene.add(grp); clouds.push(grp);
  }
}
// rain particles
const RAIN_N = 900;
const rainGeo = new THREE.BufferGeometry();
{
  const pos = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < RAIN_N; i++) { pos[i * 3] = rand(-45, 45); pos[i * 3 + 1] = rand(0, 45); pos[i * 3 + 2] = rand(-45, 45); }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
}
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xaad4ff, size: .22, transparent: true, opacity: .75 }));
rain.visible = false; scene.add(rain);

/* ---------------- People ---------------- */
function buildPerson({ skin = 0xc68642, shirt = 0x00bfa5, pants = 0x263238, hair = 0x1a1a1a, female = false, cap = null } = {}) {
  const grp = new THREE.Group();
  const skinM = std(skin, .7), shirtM = std(shirt, .85), pantsM = std(pants, .9), hairM = std(hair, .95);
  const mkLimb = (x, y, w, len, mat) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
    mesh.position.y = -len / 2 + .04; mesh.castShadow = true; pivot.add(mesh); grp.add(pivot); return pivot;
  };
  const legL = mkLimb(-.16, .94, .2, .88, pantsM), legR = mkLimb(.16, .94, .2, .88, pantsM);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.56, .68, .32), shirtM);
  torso.position.y = 1.28; torso.castShadow = true; grp.add(torso);
  const armL = mkLimb(-.38, 1.52, .17, .64, shirtM), armR = mkLimb(.38, 1.52, .17, .64, shirtM);
  // hands
  for (const a of [armL, armR]) { const hd = new THREE.Mesh(new THREE.BoxGeometry(.16, .18, .16), skinM); hd.position.y = -.68; a.add(hd); }
  const headG = new THREE.Group(); headG.position.y = 1.66; grp.add(headG);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.44, .48, .42), skinM);
  head.position.y = .24; head.castShadow = true; headG.add(head);
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(.5, .18, .48), hairM); hairTop.position.y = .5; headG.add(hairTop);
  if (female) { const back = new THREE.Mesh(new THREE.BoxGeometry(.48, .62, .14), hairM); back.position.set(0, .18, -.24); headG.add(back); }
  if (cap) {
    const cm = new THREE.Mesh(new THREE.BoxGeometry(.52, .14, .52), std(cap, .8)); cm.position.y = .56; headG.add(cm);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(.44, .06, .3), std(cap, .8)); brim.position.set(0, .5, .36); headG.add(brim);
  }
  // pistol in right hand (player only toggled visible handling)
  const gun = new THREE.Mesh(new THREE.BoxGeometry(.09, .14, .42), std(0x212121, .4, .5));
  gun.position.set(0, -.72, .16); gun.visible = false; armR.add(gun);
  grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: grp, armL, armR, legL, legR, headG, gun };
}
function animatePerson(parts, phase, amount) {
  const s = Math.sin(phase) * amount;
  parts.legL.rotation.x = s; parts.legR.rotation.x = -s;
  parts.armL.rotation.x = -s * .85; parts.armR.rotation.x = s * .85;
}
{ // player character — Lucia-inspired heroine of Vila do Sol
  const p = buildPerson({ skin: 0xb87333, shirt: 0x00bfa5, pants: 0x1c2e4a, hair: 0x12060a, female: true, cap: 0xff2e88 });
  p.gun.visible = true;
  player.parts = p; player.group = p.group;
  player.group.position.set(144, 0, 10); player.yaw = Math.PI;
  scene.add(player.group);
}
const playerPos = () => drive.car ? drive.car.group.position : player.group.position;

/* ---------------- Cars ---------------- */
const CAR_SPECS = {
  comet:  { name: 'Comet RS', len: 4.7, wid: 2.0, h: .62, top: 52, accel: 30, grip: 2.6 },
  banshee:{ name: 'Banshee Venom', len: 4.8, wid: 2.05, h: .62, top: 49, accel: 27, grip: 2.4 },
  sedan:  { name: 'Surano Sedan', len: 4.9, wid: 1.95, h: .66, top: 38, accel: 20, grip: 2.2 },
  suv:    { name: 'Patriot SUV', len: 5.1, wid: 2.15, h: .95, top: 36, accel: 18, grip: 1.9 },
  taxi:   { name: 'Taxi Cab', len: 4.9, wid: 1.95, h: .66, top: 36, accel: 19, grip: 2.2 },
  police: { name: 'LSPD Cruiser', len: 5.0, wid: 2.05, h: .72, top: 45, accel: 26, grip: 2.4 },
  muscle: { name: 'Sabre Muscle', len: 5.2, wid: 2.1, h: .68, top: 42, accel: 24, grip: 2.0 },
};
const NEON_COLORS = [0xff2e88, 0x00e5ff, 0x69f0ae, 0xffeb3b, 0xb388ff, 0xff8a00];
const allCars = [];
function buildCar(type, colorHex) {
  const spec = CAR_SPECS[type];
  const grp = new THREE.Group();
  const isPolice = type === 'police';
  const bodyMat = new THREE.MeshStandardMaterial({ color: isPolice ? 0xf5f5f5 : colorHex, roughness: .32, metalness: .55 });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.wid, spec.h, spec.len), bodyMat);
  lower.position.y = .38 + spec.h / 2; lower.castShadow = true; grp.add(lower);
  const cabinH = type === 'suv' ? .72 : .52;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.wid * .84, cabinH, spec.len * .44),
    new THREE.MeshStandardMaterial({ color: isPolice ? 0xf5f5f5 : 0x16283c, roughness: .12, metalness: .7 }));
  cabin.position.set(0, .38 + spec.h + cabinH / 2 - .06, -spec.len * .04); cabin.castShadow = true; grp.add(cabin);
  if (isPolice) { // black doors stripe + lightbar
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(spec.wid + .04, .4, spec.len * .5), std(0x111111, .4, .4));
    stripe.position.y = .75; grp.add(stripe);
  }
  if (type === 'comet' || type === 'banshee') { // spoiler
    const sp = new THREE.Mesh(new THREE.BoxGeometry(spec.wid * .95, .1, .5), std(0x212121, .4, .5));
    sp.position.set(0, 1.28, -spec.len / 2 + .25); sp.castShadow = true; grp.add(sp);
    for (const sx of [-.6, .6]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.12, .4, .12), std(0x212121, .4, .5)); st.position.set(sx, 1.05, -spec.len / 2 + .3); grp.add(st); }
  }
  if (type === 'taxi') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.7, .3, .3), new THREE.MeshStandardMaterial({ color: 0xffeb3b, emissive: 0xffeb3b, emissiveIntensity: .7 }));
    sign.position.set(0, 1.62, 0); grp.add(sign);
  }
  // lights
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff9c4, emissive: 0xffee9e, emissiveIntensity: 1.4 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xff1744, emissiveIntensity: 1.2 });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(.42, .16, .1), hlMat); hl.position.set(sx * spec.wid * .3, .78, spec.len / 2 + .02); grp.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(.46, .15, .1), tlMat); tl.position.set(sx * spec.wid * .3, .82, -spec.len / 2 - .02); grp.add(tl);
  }
  let barRed = null, barBlue = null;
  if (isPolice) {
    barRed = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xff1744, emissiveIntensity: 2 });
    barBlue = new THREE.MeshStandardMaterial({ color: 0x2979ff, emissive: 0x2979ff, emissiveIntensity: 2 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(.55, .22, .4), barRed); b1.position.set(-.32, 1.62, 0); grp.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(.55, .22, .4), barBlue); b2.position.set(.32, 1.62, 0); grp.add(b2);
  }
  // wheels (pivot groups for rolling + steering)
  const wheelMat = std(0x141414, .9), hubMat = std(0xb0bec5, .3, .7);
  const wheelPivots = [], frontPivots = [];
  const wr = type === 'suv' ? .42 : .36;
  for (const [wx, wz, front] of [[-1, 1, 1], [1, 1, 1], [-1, -1, 0], [1, -1, 0]]) {
    const pivot = new THREE.Group(); pivot.position.set(wx * (spec.wid / 2 - .08), wr, wz * spec.len * .32);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, .3, 16), wheelMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; pivot.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wr * .45, wr * .45, .34, 10), hubMat);
    hub.rotation.z = Math.PI / 2; pivot.add(hub);
    grp.add(pivot); wheelPivots.push(pivot); if (front) frontPivots.push(pivot);
  }
  // underglow plane
  const glowMat = new THREE.MeshBasicMaterial({ color: choice(NEON_COLORS), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(spec.wid + 1.1, spec.len + 1.1), glowMat);
  glow.rotation.x = -Math.PI / 2; glow.position.y = .07; grp.add(glow);
  // damage smoke
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x616161, transparent: true, opacity: 0 });
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), smokeMat);
  smoke.position.set(0, 1.15, spec.len * .32); smoke.scale.y = 1.4; grp.add(smoke);
  const car = {
    group: grp, spec, type, wheels: wheelPivots, frontWheels: frontPivots,
    speed: 0, yaw: 0, state: 'parked', health: 100, barRed, barBlue, glowMat, smokeMat,
    aiTarget: null, loop: null, loopIdx: 0, name: spec.name,
    vy: 0, airborne: false, fireT: 0,
  };
  grp.traverse(o => { if (o.isMesh) o.userData.car = car; });
  allCars.push(car);
  return car;
}
function placeCar(car, x, z, yaw) { car.group.position.set(x, 0, z); car.yaw = yaw; car.group.rotation.y = yaw; }
function addCar(type, color, x, z, yaw, state = 'parked') {
  const c = buildCar(type, color); placeCar(c, x, z, yaw); c.state = state; scene.add(c.group); return c;
}
// parked cars around the city
{
  const parkedDefs = [
    ['comet', 0xff2e88, 146, 2, 0], ['comet', 0x00e5ff, -47, -60, Math.PI / 2], ['banshee', 0xffeb3b, -98, -146, Math.PI / 2],
    ['muscle', 0xff8a00, 52, 88, 0], ['sedan', 0x69f0ae, -146, 30, Math.PI], ['suv', 0xffffff, 96, -52, -Math.PI / 2],
    ['sedan', 0x2979ff, -52, 140, 0], ['muscle', 0x7c4dff, 140, -96, Math.PI], ['suv', 0x37474f, 4, 96, Math.PI / 2],
    ['comet', 0x00e676, -140, -52, 0], ['taxi', 0xffd600, 148, 60, 0], ['sedan', 0xff5252, -96, 148, Math.PI / 2],
  ];
  for (const [t, c, x, z, y] of parkedDefs) addCar(t, c, x, z, y);
  stolenCar = allCars.find(c => Math.abs(c.group.position.x + 98) < 1 && Math.abs(c.group.position.z + 146) < 1);
}
// traffic that loops around city blocks
function blockLoop(cx, cz) {
  const x1 = cx - 25 + 3.4, x2 = cx + 25 - 3.4, z1 = cz - 25 + 3.4, z2 = cz + 25 - 3.4;
  return [{ x: x1, z: z1 }, { x: x1, z: z2 }, { x: x2, z: z2 }, { x: x2, z: z1 }];
}
function rebuildTraffic() {
  for (let i = allCars.length - 1; i >= 0; i--) {
    const c = allCars[i];
    if (c.state === 'traffic') { scene.remove(c.group); allCars.splice(i, 1); }
  }
  const count = Math.round(G.trafficDensity * 34);
  const types = ['sedan', 'sedan', 'taxi', 'suv', 'muscle', 'comet'];
  const colors = [0xffffff, 0xb0bec5, 0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28, 0xab47bc, 0xff7043, 0x26a69a];
  for (let i = 0; i < count; i++) {
    const cx = choice(BLOCK_CENTERS.slice(0, 7)), cz = choice(BLOCK_CENTERS);
    const c = addCar(choice(types), choice(colors), 0, 0, 0, 'traffic');
    c.loop = blockLoop(cx, cz); c.loopIdx = randi(0, 3);
    const t = c.loop[c.loopIdx], prev = c.loop[(c.loopIdx + 3) % 4];
    const f = rand(0, .85);
    placeCar(c, lerp(prev.x, t.x, f), lerp(prev.z, t.z, f), Math.atan2(t.x - prev.x, t.z - prev.z));
    c.speed = rand(8, 13); c.aiSpeed = rand(8.5, 13);
  }
}
rebuildTraffic();

/* ---------------- Pedestrians ---------------- */
const peds = [];
{
  const shirts = [0xff2e88, 0x00bcd4, 0xffeb3b, 0xff8a00, 0x69f0ae, 0xb388ff, 0xffffff, 0xff5252];
  const skins = [0xffdbac, 0xc68642, 0x8d5524, 0xf1c27d, 0xe0ac69];
  for (let i = 0; i < 34; i++) {
    const cx = choice(BLOCK_CENTERS), cz = choice(BLOCK_CENTERS);
    const p = buildPerson({
      skin: choice(skins), shirt: choice(shirts), pants: choice([0x263238, 0x1c2e4a, 0x4e342e, 0x9e9e9e]),
      hair: choice([0x111111, 0x3e2723, 0xbf8f4d, 0x212121]), female: Math.random() < .45,
      cap: Math.random() < .3 ? choice([0xff2e88, 0x2196f3, 0xffeb3b]) : null,
    });
    p.group.position.set(cx + rand(-18, 18), .3, cz + rand(-18, 18));
    p.group.scale.setScalar(rand(.94, 1.05));
    scene.add(p.group);
    const loopPts = [
      { x: cx - 19, z: cz - 19 }, { x: cx + 19, z: cz - 19 }, { x: cx + 19, z: cz + 19 }, { x: cx - 19, z: cz + 19 },
    ].map(pt => ({ x: pt.x + rand(-2, 2), z: pt.z + rand(-2, 2) }));
    peds.push({ parts: p, group: p.group, loop: loopPts, idx: randi(0, 3), speed: rand(.9, 1.7), phase: rand(0, 6), fallen: 0, flee: 0, yaw: 0 });
  }
}
// Malik — mission contact at Ocean Beach
const malik = buildPerson({ skin: 0x8d5524, shirt: 0xff2e88, pants: 0xffffff, hair: 0x111111, cap: 0x111111 });
malik.group.position.set(150, .1, -34); malik.group.rotation.y = Math.PI; scene.add(malik.group);

/* ---------------- Mission beacon & pickups ---------------- */
const beacon = new THREE.Group();
const beaconColMat = new THREE.MeshBasicMaterial({ color: 0xff2e88, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
{
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 34, 20, 1, true), beaconColMat); col.position.y = 17; beacon.add(col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.3, 32), new THREE.MeshBasicMaterial({ color: 0xff2e88, transparent: true, opacity: .9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15; ring.name = 'ring'; beacon.add(ring);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.8, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  dot.position.y = 2.2; dot.name = 'dot'; beacon.add(dot);
  scene.add(beacon);
}
function setBeacon(x, z, color) {
  beacon.position.set(x, 0, z);
  beaconColMat.color.set(color);
  beacon.getObjectByName('ring').material.color.set(color);
}
const pickups = [];
function makePickup(type, x, z) {
  const grp = new THREE.Group();
  if (type === 'money') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, .7), std(0x2e7d32, .6)); m.position.y = .6; grp.add(m);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, .52, .2), std(0xffeb3b, .6)); band.position.y = .6; grp.add(band);
  } else if (type === 'health') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), std(0xffffff, .5)); m.position.y = .8; grp.add(m);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .94), std(0xff1744, .5)); c1.position.y = .8; grp.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(.2, .62, .94), std(0xff1744, .5)); c2.position.y = .8; grp.add(c2);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.95, 1.1, .55), std(0x1565c0, .6)); m.position.y = .8; grp.add(m);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.97, .22, .57), std(0x7CFCFF, .5)); stripe.position.y = .95; grp.add(stripe);
  }
  grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  grp.position.set(x, 0, z); scene.add(grp);
  pickups.push({ grp, type, x, z, active: true, timer: 0, phase: rand(0, 6) });
}
{
  const spots = [
    ['money', 146, -14], ['health', -44, 44], ['armor', 44, -44], ['money', -140, 140],
    ['money', 90, 146], ['health', 146, 90], ['armor', -90, -140], ['money', 10, -140],
    ['health', -140, -60], ['armor', 150, -120], ['money', -24, 120], ['health', 120, 24],
  ];
  for (const [t, x, z] of spots) makePickup(t, x, z);
}

/* ---------------- Audio (synthesized, no files) ---------------- */
let AC = null, engineOsc = null, engineGain = null, sirenOsc = null, sirenGain = null;
const RADIOS = ['Leonida FM 📻', 'Beach 98.5 🌴', 'Rock 103.9 🤘', 'Radio Off 🔇'];
let radioIdx = 0, musicTimer = 0, musicStep = 0, nearestCopDist = 999;
function initAudio() {
  if (AC) { AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const filt = AC.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    engineGain = AC.createGain(); engineGain.gain.value = 0;
    engineOsc = AC.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 50;
    engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(AC.destination); engineOsc.start();
    sirenGain = AC.createGain(); sirenGain.gain.value = 0;
    sirenOsc = AC.createOscillator(); sirenOsc.type = 'triangle'; sirenOsc.frequency.value = 800;
    sirenOsc.connect(sirenGain); sirenGain.connect(AC.destination); sirenOsc.start();
  } catch (e) { AC = null; }
}
function beep(freq, dur = .15, type = 'sine', vol = .12, delay = 0) {
  if (!AC) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
}
function noiseBurst(dur = .12, vol = .25, freq = 1800) {
  if (!AC) return;
  const len = Math.floor(AC.sampleRate * dur);
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = AC.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
}
const sfxCash = () => { beep(880, .09, 'square', .08); beep(1320, .16, 'square', .08, .07); };
const sfxHorn = () => { beep(370, .32, 'sawtooth', .14); beep(466, .32, 'sawtooth', .12); };
const sfxCrash = () => { noiseBurst(.22, .3, 300); beep(70, .25, 'sine', .3); };
const sfxJingle = () => { [523, 659, 784, 1046].forEach((f, i) => beep(f, .22, 'triangle', .14, i * .11)); };
const sfxShoot = () => { noiseBurst(.1, .3, 2600); beep(160, .08, 'square', .18); };
function updateRadio(dt) {
  if (!AC || radioIdx >= 3) return;
  musicTimer -= dt;
  const interval = radioIdx === 2 ? .19 : .24;
  if (musicTimer > 0) return;
  musicTimer = interval; musicStep++;
  if (radioIdx === 0) { // synthwave Leonida FM
    const bass = [110, 110, 164.8, 98][musicStep % 4];
    beep(bass, .2, 'triangle', .09);
    if (musicStep % 2 === 0) beep([440, 523, 659, 587, 523, 440, 392, 440][musicStep % 8], .18, 'sine', .045);
    if (musicStep % 4 === 2) noiseBurst(.05, .05, 6000);
  } else if (radioIdx === 1) { // beach chill
    if (musicStep % 4 === 0) beep(choice([261.6, 329.6, 392, 523.3]), .5, 'sine', .05);
    if (musicStep % 2 === 1) beep(196, .14, 'triangle', .06);
  } else { // rock
    beep([82.4, 82.4, 98, 73.4][musicStep % 4], .16, 'square', .08);
    if (musicStep % 2 === 0) noiseBurst(.06, .09, 900);
    if (musicStep % 4 === 0) beep(440, .12, 'sawtooth', .03);
  }
}

/* ---------------- UI helpers ---------------- */
function toast(msg, cls = '') {
  const box = $('toasts');
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 420); }, 3400);
  while (box.children.length > 4) box.firstChild.remove();
}
let subtitleTimer = null;
function say(text, dur = 4200) {
  const el = $('subtitle'); el.textContent = text; el.classList.remove('hidden');
  clearTimeout(subtitleTimer);
  subtitleTimer = setTimeout(() => el.classList.add('hidden'), dur);
}
let bannerTimer = null;
function banner(text, color = '#ffeb3b') {
  const el = $('center-banner'); el.textContent = text; el.style.color = color;
  el.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}
function addMoney(n, label) {
  G.money += n; sfxCash();
  if (label) toast(`${label}  ${fmt$(n)}`, n >= 0 ? '' : 'warn');
}
function setMission(title, text) {
  $('mission-title').textContent = title;
  $('mission-text').textContent = text;
}

/* ---------------- Wanted / police ---------------- */
function addCrime(stars, msg) {
  if (G.god || G.ended) return;
  const before = G.wanted;
  G.wanted = clamp(G.wanted + stars, 0, 5);
  G.sinceCrime = 0;
  if (msg && G.wanted > before) toast(`⭐ ${msg}`, 'warn');
}
function spawnPolice() {
  const p = playerPos();
  let best = null, bestD = 1e9;
  for (const rx of ROADS) for (const rz of ROADS) {
    const d = Math.hypot(rx - p.x, rz - p.z);
    if (d > 55 && d < 110 && d < bestD) { bestD = d; best = { x: rx + rand(-4, 4), z: rz + rand(-4, 4) }; }
  }
  if (!best) best = { x: clamp(p.x + rand(-80, 80), -185, 185), z: clamp(p.z + rand(-80, 80), -185, 185) };
  const c = addCar('police', 0xffffff, best.x, best.z, Math.atan2(p.x - best.x, p.z - best.z), 'police');
  c.speed = 14;
  return c;
}
function clearPoliceCars() {
  for (let i = allCars.length - 1; i >= 0; i--) if (allCars[i].state === 'police') { scene.remove(allCars[i].group); allCars.splice(i, 1); }
}
let policeTimer = 0, decayTimer = 0;
function updatePolice(dt) {
  policeTimer -= dt;
  if (policeTimer <= 0) {
    policeTimer = .6;
    const cops = allCars.filter(c => c.state === 'police');
    const want = G.wanted > 0 && !G.god ? Math.min(G.wanted * 2, 8) : 0;
    if (cops.length < want) for (let i = cops.length; i < want; i++) spawnPolice();
  }
  const p = playerPos();
  let nearest = 999;
  for (const c of allCars) {
    if (c.state !== 'police') continue;
    const cp = c.group.position;
    const d = Math.hypot(cp.x - p.x, cp.z - p.z);
    if (G.wanted === 0) {
      if (d > 70) { scene.remove(c.group); c.state = 'dead'; continue; }
    }
    nearest = Math.min(nearest, d);
    const tx = G.wanted > 0 ? p.x : cp.x + (cp.x - p.x) * 2;
    const tz = G.wanted > 0 ? p.z : cp.z + (cp.z - p.z) * 2;
    const desired = Math.atan2(tx - cp.x, tz - cp.z);
    c.yaw = angLerp(c.yaw, desired, clamp(dt * 2.6, 0, 1));
    const maxSp = 24 + G.wanted * 2.2;
    const targetSpeed = G.wanted > 0 ? (Math.abs(angDiff(desired, c.yaw)) > 1 ? 6 : maxSp) : 12;
    c.speed = lerp(c.speed, targetSpeed, clamp(dt * 1.6, 0, 1));
    moveCar(c, dt, true);
    // siren lightbar flash
    const ph = Math.sin(performance.now() * .012 + cp.x) > 0 ? 1 : 0;
    if (c.barRed) c.barRed.emissiveIntensity = ph ? 3.2 : .25;
    if (c.barBlue) c.barBlue.emissiveIntensity = ph ? .25 : 3.2;
    if (d < 80) c.glowMat.opacity = G.neon ? .55 : 0;
  }
  // remove despawned
  for (let i = allCars.length - 1; i >= 0; i--) if (allCars[i].state === 'dead') allCars.splice(i, 1);
  nearestCopDist = nearest;
  // wanted decay when hidden
  G.sinceCrime += dt;
  if (G.wanted > 0 && G.sinceCrime > 16 && nearest > 28) {
    decayTimer += dt;
    if (decayTimer > 7) { decayTimer = 0; G.wanted--; G.sinceCrime = 8; if (G.wanted === 0) { toast('⭐ You lost the cops. Stay cool 😎'); sfxJingle(); } }
  } else decayTimer = 0;
  // busted meter
  const pSpeed = drive.car ? Math.abs(drive.car.speed) : 0;
  const close = nearest < 6.5 && G.wanted > 0 && !G.god;
  if (close && (!drive.car || pSpeed < 4)) G.bust += dt * (drive.car ? .45 : .85);
  else G.bust -= dt * .8;
  G.bust = clamp(G.bust, 0, 1);
  if (G.bust >= 1 && !G.ended) endGame('busted');
}

/* ---------------- Physics helpers ---------------- */
function collideCircleBuildings(pos, radius) {
  let hit = false;
  for (const b of colliders) {
    const dx = pos.x - b.x, dz = pos.z - b.z;
    const ox = b.hw + radius - Math.abs(dx), oz = b.hd + radius - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      hit = true;
      if (ox < oz) pos.x = b.x + Math.sign(dx || 1) * (b.hw + radius);
      else pos.z = b.z + Math.sign(dz || 1) * (b.hd + radius);
    }
  }
  return hit;
}
function damageCar(c, amt) {
  c.health = clamp(c.health - amt, 0, 100);
  c.smokeMat.opacity = c.health < 55 ? clamp((55 - c.health) / 55, 0, 1) * .75 : 0;
  if (c === drive.car && c.health <= 0 && !G.fireTimer) {
    G.fireTimer = 2.5;
    toast('🔥 Your ride is burning — GET OUT!', 'bad');
  }
}
function damagePlayer(amt) {
  if (G.god || G.ended) return;
  const absorbed = Math.min(G.armor, amt * .7);
  G.armor -= absorbed; G.health -= (amt - absorbed);
  G.damageCooldown = 4;
  if (G.health <= 0) { G.health = 0; endGame('wasted'); }
}
function moveCar(c, dt, isPolice = false) {
  const pos = c.group.position;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  pos.x += fx * c.speed * dt;
  pos.z += fz * c.speed * dt;
  pos.x = clamp(pos.x, -212, 222); pos.z = clamp(pos.z, -200, 200);
  // beach water slows you down
  if (pos.x > 205) c.speed *= (1 - dt * 1.2);
  // building collision (two-point: front & rear)
  const r = 1.45;
  let hit = false;
  for (const s of [1, -1]) {
    const px = pos.x + fx * s * c.spec.len * .3, pz = pos.z + fz * s * c.spec.len * .3;
    const tmp = { x: px, z: pz };
    if (collideCircleBuildings(tmp, r)) { pos.x += tmp.x - px; pos.z += tmp.z - pz; hit = true; }
  }
  if (hit) {
    if (Math.abs(c.speed) > 9) {
      const dmg = (Math.abs(c.speed) - 8) * .55;
      damageCar(c, dmg);
      if (c === drive.car) { sfxCrash(); damagePlayer(dmg * .12); camShake = Math.min(camShake + dmg * .02, .5); }
      else if (isPolice) noiseBurst(.12, .12, 400);
    }
    c.speed *= -.25;
  }
  c.group.rotation.y = c.yaw;
  // wheels
  const roll = c.speed * dt / .36;
  for (const w of c.wheels) w.rotation.x += roll;
  for (const w of c.frontWheels) w.rotation.y = c.steerVis || 0;
  // airborne
  if (c.airborne) {
    c.vy -= 22 * dt;
    pos.y += c.vy * dt;
    c.group.rotation.x = clamp(-c.vy * .022, -.5, .6) * (Math.sign(c.speed) || 1);
    if (pos.y <= 0) {
      pos.y = 0; c.airborne = false; c.vy = 0; c.group.rotation.x = 0;
      if (c === drive.car) { toast('🛬 Smooth landing! +$100 stunt bonus'); addMoney(100); sfxCrash(); }
      damageCar(c, 6);
    }
  } else pos.y = 0;
  return hit;
}
let camShake = 0;

/* ---------------- Enter / exit vehicles ---------------- */
function nearestCar(maxD = 4.2) {
  const p = player.group.position;
  let best = null, bd = maxD;
  for (const c of allCars) {
    if (c === drive.car) continue;
    const d = Math.hypot(c.group.position.x - p.x, c.group.position.z - p.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function enterCar(c) {
  if (!c) return;
  const wasTraffic = c.state === 'traffic';
  const wasPolice = c.state === 'police';
  drive.car = c;
  if (wasTraffic) { c.state = 'player'; addCrime(1, 'Grand Theft Auto! 🚗'); say('You carjacked a ride. The Leonida PD noticed…', 3500); }
  else if (wasPolice) { c.state = 'player'; addCrime(2, 'You stole a POLICE CRUISER! 🚓'); banner('POLICE CRUISER!', '#64b5f6'); }
  else c.state = 'player';
  c.glowMat.opacity = G.neon ? .85 : 0;
  player.group.visible = false;
  sfxHorn();
  toast(`🚗 Driving: ${c.name}${keys['ShiftLeft'] ? '' : ' — Shift = boost'}`);
  if (c === stolenCar && G.missionIdx === 3) {
    addCrime(2, 'That Comet is HOT property! 🔥');
    say("That's Ricky's yellow Comet! Deliver it to Pay 'n Spray, west side.", 5000);
  }
}
function exitCar() {
  const c = drive.car; if (!c) return;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  player.group.position.set(c.group.position.x - fz * 2.6, 0, c.group.position.z + fx * 2.6);
  player.yaw = c.yaw;
  player.group.visible = true;
  player.group.rotation.set(0, player.yaw, 0);
  c.speed = 0; c.state = 'parked';
  c.glowMat.opacity = G.neon ? .3 : 0;
  drive.car = null;
  $('speedo').classList.add('hidden');
}
const curPos = () => playerPos();

/* ---------------- Player update ---------------- */
function updatePlayer(dt) {
  if (drive.car) { updateDrive(dt); return; }
  const grp = player.group;
  let mx = 0, mz = 0;
  const fwd = { x: -Math.sin(cam.yaw), z: -Math.cos(cam.yaw) };
  const right = { x: Math.cos(cam.yaw), z: -Math.sin(cam.yaw) };
  if (keys['KeyW'] || keys['ArrowUp']) { mx += fwd.x; mz += fwd.z; }
  if (keys['KeyS'] || keys['ArrowDown']) { mx -= fwd.x; mz -= fwd.z; }
  if (keys['KeyA'] || keys['ArrowLeft']) { mx -= right.x; mz -= right.z; }
  if (keys['KeyD'] || keys['ArrowRight']) { mx += right.x; mz += right.z; }
  if (joy.active && (Math.abs(joy.x) > .12 || Math.abs(joy.y) > .12)) {
    mx += right.x * joy.x - fwd.x * joy.y;
    mz += right.z * joy.x - fwd.z * joy.y;
  }
  const mag = Math.hypot(mx, mz);
  const sprint = keys['ShiftLeft'] || keys['ShiftRight'];
  const speed = sprint ? 9.5 : 4.8;
  if (mag > .01) {
    mx = mx / Math.max(mag, 1) * Math.min(mag, 1); mz = mz / Math.max(mag, 1) * Math.min(mag, 1);
    grp.position.x += mx * speed * dt;
    grp.position.z += mz * speed * dt;
    player.yaw = angLerp(player.yaw, Math.atan2(mx, mz), clamp(dt * 12, 0, 1));
    player.phase += dt * (sprint ? 13 : 8.5);
    player.speedSmooth = lerp(player.speedSmooth, 1, dt * 8);
  } else {
    player.speedSmooth = lerp(player.speedSmooth, 0, dt * 8);
    player.phase += dt * 2;
  }
  grp.position.x = clamp(grp.position.x, -210, 220);
  grp.position.z = clamp(grp.position.z, -198, 198);
  collideCircleBuildings(grp.position, .75);
  // jump / gravity
  if (!player.grounded) {
    player.velY -= 24 * dt;
    grp.position.y += player.velY * dt;
    if (grp.position.y <= 0) { grp.position.y = 0; player.grounded = true; player.velY = 0; }
  }
  grp.rotation.y = player.yaw;
  animatePerson(player.parts, player.phase, player.speedSmooth * (player.grounded ? .75 : .15));
  if (!player.grounded) { player.parts.legL.rotation.x = .5; player.parts.legR.rotation.x = -.3; }
  player.parts.armR.rotation.x = -1.25; // pistol raised GTA-style
  // walk into traffic = danger
  for (const c of allCars) {
    if (c.state !== 'traffic' && c.state !== 'police') continue;
    const d = Math.hypot(c.group.position.x - grp.position.x, c.group.position.z - grp.position.z);
    if (d < 2.4 && Math.abs(c.speed) > 5 && player.grounded) {
      damagePlayer(18); addCrime(1, 'You got run over! 💥');
      grp.position.x -= Math.sin(c.yaw) * 4; grp.position.z -= Math.cos(c.yaw) * 4;
      player.velY = 7; player.grounded = false;
      toast('💥 Hit by traffic! Watch the roads!', 'bad');
    }
  }
}
/* ---------------- Driving update ---------------- */
function updateDrive(dt) {
  const c = drive.car;
  const spec = c.spec;
  const boost = (keys['ShiftLeft'] || keys['ShiftRight']) && c.health > 0;
  const topSpeed = spec.top * (boost ? 1.35 : 1) * (c.health <= 0 ? 0 : (c.health < 30 ? .55 : 1));
  let throttle = 0;
  if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
  if (keys['KeyS'] || keys['ArrowDown']) throttle = keys['Space'] ? 0 : -1;
  if (joy.active && Math.abs(joy.y) > .15) throttle = -joy.y;
  const handbrake = keys['Space'];
  if (throttle > 0) c.speed += spec.accel * (boost ? 1.5 : 1) * dt;
  else if (throttle < 0) c.speed -= (c.speed > 1 ? 34 : 15) * dt;
  else c.speed -= c.speed * dt * .55;
  if (handbrake) c.speed -= c.speed * dt * 3.2;
  c.speed = clamp(c.speed, -spec.top * .45, topSpeed);
  // steering
  let steerIn = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) steerIn = 1;
  if (keys['KeyD'] || keys['ArrowRight']) steerIn = -1;
  if (joy.active && Math.abs(joy.x) > .15) steerIn = -joy.x;
  const steerFactor = clamp(Math.abs(c.speed) / 9, 0, 1) * (handbrake ? 1.7 : 1);
  c.yaw += steerIn * spec.grip * steerFactor * dt * (c.speed < 0 ? -1 : 1);
  c.steerVis = lerp(c.steerVis || 0, steerIn * .42, clamp(dt * 8, 0, 1));
  const prevSpeed = c.speed;
  moveCar(c, dt);
  // ramp launch
  const pos = c.group.position;
  if (!c.airborne && Math.abs(pos.x - RAMP.x) < 3.2 && Math.abs(pos.z - RAMP.z) < 5 && c.speed > 13) {
    c.airborne = true; c.vy = 6 + Math.abs(c.speed) * .3;
    say('STUNT JUMP! 🚀', 1800);
  }
  // car-vs-car collisions
  for (const o of allCars) {
    if (o === c) continue;
    const op = o.group.position;
    const d = Math.hypot(op.x - pos.x, op.z - pos.z);
    if (d < 3.4 && d > .01) {
      const push = (3.4 - d) * .5;
      const nx = (op.x - pos.x) / d, nz = (op.z - pos.z) / d;
      pos.x -= nx * push * .6; pos.z -= nz * push * .6;
      op.x += nx * push * .4; op.z += nz * push * .4;
      if (Math.abs(prevSpeed) > 8) {
        damageCar(c, Math.abs(prevSpeed) * .25); damageCar(o, Math.abs(prevSpeed) * .3);
        if (o.state === 'traffic' || o.state === 'police') addCrime(1, 'Hit and run! 💥');
        sfxCrash(); camShake = Math.min(camShake + .25, .55);
        c.speed *= .45; o.speed *= .3;
        damagePlayer(4);
      }
    }
    // running over pedestrians with player car checked in ped update
  }
  // burning car timer
  if (c.health <= 0 && G.fireTimer !== null) {
    G.fireTimer -= dt;
    c.smokeMat.opacity = 1;
    if (Math.random() < .3) { const fl = new THREE.Mesh(new THREE.SphereGeometry(rand(.3, .6), 6, 5), new THREE.MeshBasicMaterial({ color: 0xff6d00 })); fl.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0)); scene.add(fl); effects.push({ obj: fl, life: .35, grav: -2 }); }
    if (G.fireTimer <= 0) { G.fireTimer = null; endGame('wasted'); }
  }
  drive.prevX = pos.x; drive.prevZ = pos.z;
  // camera auto-align behind car while driving fast
  if (Math.abs(c.speed) > 4 && !camDragging) {
    const targetYaw = c.yaw + Math.PI;
    cam.yaw = angLerp(cam.yaw, targetYaw, clamp(dt * 1.4, 0, 1));
  }
  cam.dist = lerp(cam.dist, boost ? 15 : 12.5, dt * 2);
  cam.fov = lerp(cam.fov, boost ? 72 : 62, dt * 3);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  $('speedo').classList.remove('hidden');
  $('speed-num').textContent = Math.round(Math.abs(c.speed) * 3.6);
  // headlight spot
  updateHeadlight(c);
}
function updateHeadlight(c) {
  const pos = c.group.position;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  headSpot.position.set(pos.x + fx * 2, 1.2, pos.z + fz * 2);
  headSpot.target.position.set(pos.x + fx * 22, .4, pos.z + fz * 22);
  const night = (G.hour > 18.4 || G.hour < 6.2);
  headSpot.intensity = night && drive.car ? 160 : 0;
}

/* ---------------- Traffic & peds update ---------------- */
function updateTraffic(dt) {
  const pp = playerPos();
  for (const c of allCars) {
    if (c.state !== 'traffic') continue;
    const pos = c.group.position;
    const t = c.loop[c.loopIdx];
    const dx = t.x - pos.x, dz = t.z - pos.z;
    const distT = Math.hypot(dx, dz);
    if (distT < 3.2) c.loopIdx = (c.loopIdx + 1) % 4;
    const desired = Math.atan2(dx, dz);
    c.yaw = angLerp(c.yaw, desired, clamp(dt * 2.4, 0, 1));
    let sp = c.aiSpeed || 10;
    if (Math.abs(angDiff(desired, c.yaw)) > .7) sp = 4;
    // obstacle ahead?
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    for (const o of allCars) {
      if (o === c) continue;
      const ox = o.group.position.x - pos.x, oz = o.group.position.z - pos.z;
      const ahead = ox * fx + oz * fz, side = Math.abs(ox * fz - oz * fx);
      if (ahead > 0 && ahead < 7 && side < 2.6) { sp = Math.min(sp, Math.max(0, Math.abs(o.speed) - 1)); break; }
    }
    const pd = Math.hypot(pp.x - pos.x, pp.z - pos.z);
    if (pd < 7 && !drive.car) sp = Math.min(sp, 3);
    c.speed = lerp(c.speed, sp, clamp(dt * 2, 0, 1));
    moveCar(c, dt);
    c.glowMat.opacity = G.neon ? .3 : 0;
  }
}
function updatePeds(dt) {
  const pp = playerPos();
  const playerCarSpeed = drive.car ? Math.abs(drive.car.speed) : 0;
  for (const ped of peds) {
    const grp = ped.group, pos = grp.position;
    if (ped.fallen > 0) {
      ped.fallen -= dt;
      grp.rotation.x = lerp(grp.rotation.x, -Math.PI / 2, dt * 6);
      if (ped.fallen <= 0) {
        grp.rotation.set(0, ped.yaw, 0);
        const t = ped.loop[ped.idx];
        pos.set(t.x, .3, t.z);
      }
      continue;
    }
    let tx, tz, spd = ped.speed;
    const dToPlayer = Math.hypot(pp.x - pos.x, pp.z - pos.z);
    if (ped.flee > 0) {
      ped.flee -= dt;
      tx = pos.x + (pos.x - pp.x); tz = pos.z + (pos.z - pp.z); spd = 4.2;
    } else {
      // flee cars approaching fast
      if (drive.car && playerCarSpeed > 7 && dToPlayer < 9) ped.flee = 1.4;
      const t = ped.loop[ped.idx];
      tx = t.x; tz = t.z;
      if (Math.hypot(tx - pos.x, tz - pos.z) < 1.2) ped.idx = (ped.idx + 1) % 4;
    }
    const desired = Math.atan2(tx - pos.x, tz - pos.z);
    ped.yaw = angLerp(ped.yaw, desired, clamp(dt * 8, 0, 1));
    pos.x += Math.sin(ped.yaw) * spd * dt;
    pos.z += Math.cos(ped.yaw) * spd * dt;
    collideCircleBuildings(pos, .8);
    pos.y = .3;
    grp.rotation.y = ped.yaw;
    ped.phase += dt * spd * 3.4;
    animatePerson(ped.parts, ped.phase, spd > 2 ? 1 : .55);
    // player car hits ped
    if (drive.car && playerCarSpeed > 4) {
      const d = Math.hypot(pos.x - pp.x, pos.z - pp.z);
      if (d < 2.1) {
        ped.fallen = 5; ped.flee = 0;
        addCrime(1, 'You hit a pedestrian! 😱');
        toast('💥 Pedestrian down! LSPD is coming…', 'bad');
        noiseBurst(.15, .2, 500);
        // drop cash
        const dp = makePickup('money', pos.x, pos.z);
      }
    }
  }
  // Malik idle wave
  malik.group.rotation.y = angLerp(malik.group.rotation.y, Math.atan2(pp.x - malik.group.position.x, pp.z - malik.group.position.z), dt * 2);
  malik.armR.rotation.x = -2.4 + Math.sin(performance.now() * .006) * .4;
}

/* ---------------- Shooting ---------------- */
const effects = [];
function shoot() {
  if (drive.car || G.ended || G.paused) return;
  sfxShoot();
  G.sinceCrime = 0;
  player.parts.armR.rotation.x = -1.5;
  const p = player.group.position;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  const from = new THREE.Vector3(p.x + fx * .5, 1.45, p.z + fz * .5);
  let hitPoint = new THREE.Vector3(p.x + fx * 26, 1.3, p.z + fz * 26);
  let bestD = 26, hitPed = null, hitCar = null;
  for (const ped of peds) {
    if (ped.fallen > 0) continue;
    const dx = ped.group.position.x - p.x, dz = ped.group.position.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < bestD && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < .18) { bestD = d; hitPed = ped; hitCar = null; hitPoint = new THREE.Vector3(ped.group.position.x, 1.2, ped.group.position.z); }
  }
  for (const c of allCars) {
    const dx = c.group.position.x - p.x, dz = c.group.position.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < bestD && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < .22) { bestD = d; hitCar = c; hitPed = null; hitPoint = new THREE.Vector3(c.group.position.x, .9, c.group.position.z); }
  }
  const geo = new THREE.BufferGeometry().setFromPoints([from, hitPoint]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe082, transparent: true, opacity: .95 }));
  scene.add(line); effects.push({ obj: line, life: .09 });
  const flash = new THREE.PointLight(0xffc400, 8, 9); flash.position.copy(from); scene.add(flash);
  effects.push({ obj: flash, life: .07 });
  if (hitPed) {
    hitPed.fallen = 6;
    addCrime(2, 'Shots fired! 🔫');
    for (const ped of peds) ped.flee = 2.5;
    toast('🚨 You shot a pedestrian!', 'bad');
  } else if (hitCar) {
    damageCar(hitCar, 12);
    noiseBurst(.12, .2, 1200);
    if (hitCar.state === 'traffic') addCrime(1, 'Shooting up the street! 🔫');
    else addCrime(1, 'Gunfire reported! 🔫');
    for (const ped of peds) if (Math.hypot(ped.group.position.x - p.x, ped.group.position.z - p.z) < 20) ped.flee = 2.5;
  } else {
    addCrime(1, 'Shots fired! 🔫');
    for (const ped of peds) if (Math.hypot(ped.group.position.x - p.x, ped.group.position.z - p.z) < 18) ped.flee = 2;
  }
}

/* ---------------- Pickups ---------------- */
function updatePickups(dt) {
  const pp = playerPos();
  for (const pk of pickups) {
    if (!pk.active) {
      pk.timer -= dt;
      if (pk.timer <= 0) { pk.active = true; pk.grp.visible = true; }
      continue;
    }
    pk.grp.rotation.y += dt * 2;
    pk.grp.position.y = .25 + Math.sin(performance.now() * .003 + pk.phase) * .18;
    const d = Math.hypot(pp.x - pk.x, pp.z - pk.z);
    if (d < (drive.car ? 2.6 : 1.5)) {
      pk.active = false; pk.grp.visible = false; pk.timer = 18;
      if (pk.type === 'money') addMoney(randi(50, 180), '💰 Found cash');
      else if (pk.type === 'health') { G.health = clamp(G.health + 45, 0, 100); toast('❤️ Health restored'); beep(660, .15, 'sine', .12); }
      else { G.armor = clamp(G.armor + 50, 0, 100); toast('🛡️ Armor up!'); beep(520, .15, 'triangle', .12); }
    }
  }
}

/* ---------------- Missions ---------------- */
const LOC = {
  meet: { x: 150, z: -34 },
  delivery: { x: -50, z: 50 },
  raceStart: { x: 50, z: 148 },
  garage: GARAGE,
  safe: { x: 150, z: -96 },
};
const RACE_PTS = [
  { x: 150, z: 100 }, { x: 150, z: -100 }, { x: -50, z: -150 },
  { x: -150, z: -50 }, { x: -150, z: 100 }, { x: 50, z: 150 },
];
function randomRoadPoint() {
  return { x: choice(ROADS) + rand(-3, 3), z: choice(ROADS) + rand(-3, 3) };
}
function setStageReward(n) { addMoney(n, '🏆 Mission complete!'); sfxJingle(); }
function updateMissions(dt) {
  const pp = playerPos();
  let tx = missionTarget.x, tz = missionTarget.z;
  const d = Math.hypot(pp.x - tx, pp.z - tz);
  switch (G.missionIdx) {
    case 0: // meet Malik
      setBeacon(LOC.meet.x, LOC.meet.z, 0xff2e88);
      setMission('📍 Meet Malik', 'Malik is waiting at Ocean Beach. Drive or walk to the pink marker.');
      if (d < 4 && !G.talked) {
        G.talked = true;
        say('🤙 MALIK: "Yo! Welcome back to Vila do Sol, partner. I got work — easy money."', 4800);
        setTimeout(() => { if (G.missionIdx === 0) say('MALIK: "Take this package downtown to my cousin. Don\'t scratch my ride… or do. 🏎️"', 4800); }, 4900);
        setTimeout(() => {
          if (G.missionIdx !== 0) return;
          G.missionIdx = 1; missionTarget = { ...LOC.delivery };
          setMission('📦 Package Delivery', 'Deliver the package downtown (pink marker).');
          banner('NEW MISSION 📦');
        }, 9800);
      }
      break;
    case 1:
      setBeacon(LOC.delivery.x, LOC.delivery.z, 0xff2e88);
      if (d < 4.5) {
        G.missionIdx = 2; missionTarget = { ...LOC.raceStart }; G.raceIdx = -1;
        setStageReward(300);
        say('📦 Cousin: "Thanks! Oh — street racers meet south beach. 900 bucks if you win."', 4600);
        banner('DELIVERED! 📦', '#69f0ae');
      }
      break;
    case 2:
      if (G.raceIdx < 0) {
        setBeacon(LOC.raceStart.x, LOC.raceStart.z, 0x00e5ff);
        setMission('🏁 Street Race', 'Get to the cyan marker at South Beach race start (need wheels!).');
        if (d < 5) {
          if (!drive.car) { toast('🏎️ You need a car for the race!', 'warn'); break; }
          G.raceIdx = 0; G.raceTime = 85;
          missionTarget = { ...RACE_PTS[0] };
          banner('RACE START! 🏁', '#00e5ff'); sfxJingle();
          say('Hit every cyan checkpoint before time runs out!', 3500);
        }
      } else {
        const cp = RACE_PTS[G.raceIdx];
        setBeacon(cp.x, cp.z, 0x00e5ff);
        missionTarget = cp;
        G.raceTime -= dt;
        setMission(`🏁 Checkpoint ${G.raceIdx + 1}/${RACE_PTS.length}`, `Time left: ${Math.max(0, G.raceTime).toFixed(0)}s — follow the cyan beam!`);
        if (G.raceTime <= 0) {
          G.raceIdx = -1; missionTarget = { ...LOC.raceStart };
          banner('TIME UP! ⏱️', '#ff5252'); toast('Race failed — head back to the start marker.', 'bad');
          beep(220, .4, 'sawtooth', .15);
          break;
        }
        if (d < 5.5) {
          beep(990, .15, 'square', .12); beep(1320, .2, 'square', .1, .08);
          G.raceIdx++;
          if (G.raceIdx >= RACE_PTS.length) {
            G.missionIdx = 3; G.raceIdx = -1;
            missionTarget = stolenCar ? { x: stolenCar.group.position.x, z: stolenCar.group.position.z } : { x: -98, z: -146 };
            setStageReward(900);
            banner('YOU WIN! 🏆', '#69f0ae');
            say("🏁 You smoked 'em! New work: Ricky's yellow Comet is parked up north. 'Borrow' it.", 5000);
          } else {
            missionTarget = { ...RACE_PTS[G.raceIdx] };
          }
        }
      }
      break;
    case 3: {
      const inStolen = drive.car && drive.car === stolenCar;
      if (inStolen) {
        setBeacon(LOC.garage.x, LOC.garage.z, 0xffeb3b);
        setMission("🚗 Chop Shop Run", "Deliver Ricky's Comet to Pay 'n Spray (west, gold marker).");
        missionTarget = { ...LOC.garage };
        if (d < 6) {
          G.missionIdx = 4; missionTarget = { ...LOC.safe };
          setStageReward(1500);
          banner('DELIVERED! 🚗', '#ffd54f');
          say("💰 Ricky paid up — clean cash! Now lay low at the beach safehouse up north.", 4800);
          exitCarSilent();
          if (stolenCar) { stolenCar.state = 'parked'; }
        }
      } else {
        const sx = stolenCar ? stolenCar.group.position.x : -98;
        const sz = stolenCar ? stolenCar.group.position.z : -146;
        setBeacon(sx, sz, 0xffeb3b);
        setMission("🚗 Grand Theft Auto", "Steal the YELLOW Comet RS parked on the north road. Press F to jack it.");
        missionTarget = { x: sx, z: sz };
      }
      break;
    }
    case 4:
      setBeacon(LOC.safe.x, LOC.safe.z, 0xff2e88);
      setMission('🏠 Lay Low', 'Reach the beach safehouse (pink marker, north Ocean Beach).');
      if (d < 4.5) {
        G.missionIdx = 5;
        G.freeTarget = randomRoadPoint(); G.freeReward = randi(350, 900);
        missionTarget = { ...G.freeTarget };
        setStageReward(2000);
        banner('FREE ROAM! 🌴', '#ff8ac2');
        say("🌴 That's Leonida, baby! Freelance runs keep coming — pink markers = easy cash. Cause chaos or cruise the sunset. Your city now.", 6000);
      }
      break;
    default: // free roam deliveries forever
      setBeacon(missionTarget.x, missionTarget.z, 0xba68c8);
      setMission('💼 Freelance Delivery', `Earn ${fmt$(G.freeReward)} — deliver to the purple marker.`);
      if (d < 4.5) {
        setStageReward(G.freeReward);
        G.freeTarget = randomRoadPoint(); G.freeReward = randi(350, 1000);
        missionTarget = { ...G.freeTarget };
      }
      break;
  }
  // distance readout
  const dist = Math.round(Math.hypot(pp.x - missionTarget.x, pp.z - missionTarget.z) * 2);
  $('mission-dist').textContent = `${dist} m  ${G.raceIdx >= 0 ? '• ⏱ ' + Math.max(0, G.raceTime).toFixed(0) + 's' : ''}`;
  // beacon pulse
  const t = performance.now() * .003;
  const ring = beacon.getObjectByName('ring');
  ring.scale.setScalar(1 + Math.sin(t) * .18);
  ring.material.opacity = .65 + Math.sin(t) * .3;
  beacon.getObjectByName('dot').position.y = 2.2 + Math.sin(t * 1.3) * .5;
}
function exitCarSilent() {
  if (!drive.car) return;
  const c = drive.car;
  player.group.position.set(c.group.position.x + 3.4, 0, c.group.position.z);
  player.group.visible = true;
  c.speed = 0; c.state = 'parked'; c.glowMat.opacity = G.neon ? .3 : 0;
  drive.car = null;
  $('speedo').classList.add('hidden');
}

/* ---------------- Pay'n Spray ---------------- */
let sprayCooldown = 0;
function updateGarage(dt) {
  sprayCooldown -= dt;
  if (!drive.car || sprayCooldown > 0) return;
  const p = drive.car.group.position;
  if (Math.hypot(p.x - GARAGE.x, p.z - GARAGE.z) < 5.5) {
    sprayCooldown = 4;
    if (G.wanted > 0) {
      if (G.money >= 400) {
        G.money -= 400; G.wanted = 0; G.sinceCrime = 0; G.bust = 0;
        damageCar(drive.car, -100); drive.car.health = 100; drive.car.smokeMat.opacity = 0;
        toast("🎨 Pay 'n Spray: fresh paint, clean record! -$400", 'pink');
        say("✨ Respect. The LSPD never saw this masterpiece.", 3000);
        sfxJingle(); beep(1200, .3, 'sine', .1, .2);
      } else toast("🎨 Pay 'n Spray needs $400 — you're broke!", 'bad');
    } else if (drive.car.health < 100) {
      drive.car.health = 100; drive.car.smokeMat.opacity = 0;
      toast("🎨 Free touch-up at Pay 'n Spray!");
    }
  }
}

/* ---------------- Day / night / weather ---------------- */
const SKY_STOPS = [
  [0, 0x050816], [5, 0x0a1030], [6.2, 0xff7e5f], [7.5, 0xffd29d], [11, 0x79c7ff],
  [16, 0x8ec9ff], [17.7, 0xff9e5e], [18.7, 0x8e5aa8], [19.8, 0x23235e], [21, 0x070b24], [24, 0x050816],
].map(([h, c]) => [h, new THREE.Color(c)]);
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function skyColorAt(hour) {
  let a = SKY_STOPS[0], b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hour >= SKY_STOPS[i][0] && hour <= SKY_STOPS[i + 1][0]) { a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break; }
  }
  const t = clamp((hour - a[0]) / Math.max(b[0] - a[0], .001), 0, 1);
  return _c1.copy(a[1]).lerp(b[1], t);
}
function updateSky(dt) {
  G.hour = (G.hour + dt * (1 / 60) * (G.fastTime ? 12 : 1)) % 24; // 1 real sec = 1 game min
  const col = skyColorAt(G.hour);
  scene.background.copy(col);
  scene.fog.color.copy(col);
  scene.fog.near = G.rain ? 40 : 130;
  scene.fog.far = G.rain ? 210 : 460;
  const phi = ((G.hour - 6) / 12) * Math.PI;
  const elev = Math.sin(phi);
  const pp = playerPos();
  const night = elev < 0.05;
  let sunOff;
  if (night) sunOff = new THREE.Vector3(70, 130, -50);
  else sunOff = new THREE.Vector3(Math.cos(phi) * 130, Math.max(elev * 150, 14), 45);
  sun.position.copy(pp).add(sunOff);
  sun.target.position.copy(pp); sun.target.updateMatrixWorld();
  sun.intensity = G.rain ? Math.max(elev, 0) * .7 : (night ? .35 : clamp(elev * 2.6, .15, 2.6));
  sun.color.set(night ? 0x8fb4ff : (elev < .35 ? 0xff9e57 : 0xfff2d8));
  hemi.intensity = night ? .32 : clamp(.45 + elev * .65, .4, 1.05);
  hemi.color.copy(col).lerp(new THREE.Color(0xffffff), .45);
  const dark = clamp(1 - elev * 2.2, 0, 1);
  lampMat.emissiveIntensity = .3 + dark * 2.4;
  for (const m of neonMats) m.emissiveIntensity = .8 + dark * 2.2;
  waterMat.color.set(night ? 0x2a5f8f : 0x7fd4ff);
  waterTex.offset.y -= dt * .012; waterTex.offset.x += dt * .004;
  // clouds drift
  for (const cl of clouds) { cl.position.x += dt * 1.1; if (cl.position.x > 290) cl.position.x = -290; }
  // rain follows player
  if (G.rain) {
    rain.position.set(pp.x, 0, pp.z);
    const pos = rainGeo.attributes.position;
    for (let i = 0; i < RAIN_N; i++) {
      let y = pos.getY(i) - dt * 42;
      if (y < 0) y = 45;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
  // clock HUD
  const hh = Math.floor(G.hour), mm = Math.floor((G.hour - hh) * 60);
  $('game-clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/* ---------------- Camera ---------------- */
let camDragging = false;
const _camTarget = new THREE.Vector3(), _camPos = new THREE.Vector3();
function updateCamera(dt) {
  const pp = playerPos();
  _camTarget.set(pp.x, pp.y + 1.6, pp.z);
  const dist = drive.car ? cam.dist : 10.5;
  const horiz = Math.cos(cam.pitch) * dist;
  _camPos.set(
    pp.x + Math.sin(cam.yaw) * horiz,
    pp.y + 1.6 + Math.sin(cam.pitch) * dist,
    pp.z + Math.cos(cam.yaw) * horiz
  );
  // keep camera out of buildings / above ground
  _camPos.y = Math.max(_camPos.y, 1.2);
  for (const b of colliders) {
    if (Math.abs(_camPos.x - b.x) < b.hw + .4 && Math.abs(_camPos.z - b.z) < b.hd + .4 && _camPos.y < b.h + 1) {
      _camPos.y = b.h + 1.6;
    }
  }
  camera.position.lerp(_camPos, clamp(dt * 14, 0, 1));
  const look = _camTarget.clone();
  if (camShake > .01) {
    look.x += rand(-camShake, camShake); look.y += rand(-camShake, camShake) * .6;
    camShake = Math.max(0, camShake - dt * 1.6);
  }
  camera.lookAt(look);
}

/* ---------------- Minimap ---------------- */
const mmCtx = $('minimap').getContext('2d');
function drawMinimap() {
  const S = 340, c = S / 2, view = 105; // world units across
  const scale = S / view;
  const pp = playerPos();
  const X = wx => c + (wx - pp.x) * scale;
  const Y = wz => c + (wz - pp.z) * scale;
  mmCtx.clearRect(0, 0, S, S);
  // sea / sand / land
  mmCtx.fillStyle = '#14532d'; mmCtx.fillRect(0, 0, S, S);
  mmCtx.fillStyle = '#e8cf8f'; mmCtx.fillRect(X(158), 0, X(222) - X(158), S);
  mmCtx.fillStyle = '#1976b8'; mmCtx.fillRect(X(222), 0, X(500) - X(222), S);
  // blocks
  mmCtx.fillStyle = 'rgba(255,255,255,.20)';
  for (const bx of BLOCK_CENTERS) for (const bz of BLOCK_CENTERS) {
    mmCtx.fillRect(X(bx - 19), Y(bz - 19), 38 * scale, 38 * scale);
  }
  // roads
  mmCtx.strokeStyle = '#546e7a'; mmCtx.lineWidth = 13 * scale; mmCtx.lineCap = 'square';
  for (const r of ROADS) {
    mmCtx.beginPath(); mmCtx.moveTo(X(r), Y(-210)); mmCtx.lineTo(X(r), Y(210)); mmCtx.stroke();
    mmCtx.beginPath(); mmCtx.moveTo(X(-210), Y(r)); mmCtx.lineTo(X(210), Y(r)); mmCtx.stroke();
  }
  mmCtx.strokeStyle = 'rgba(255,235,59,.5)'; mmCtx.lineWidth = 1.4;
  for (const r of ROADS) { mmCtx.beginPath(); mmCtx.moveTo(X(r), Y(-210)); mmCtx.lineTo(X(r), Y(210)); mmCtx.stroke(); }
  // garage
  mmCtx.fillStyle = '#ffd54f';
  mmCtx.beginPath(); mmCtx.arc(X(GARAGE.x), Y(GARAGE.z), 6, 0, 7); mmCtx.fill();
  mmCtx.fillStyle = '#000'; mmCtx.font = '900 9px Arial'; mmCtx.textAlign = 'center';
  mmCtx.fillText('$', X(GARAGE.x), Y(GARAGE.z) + 3);
  // pickups
  mmCtx.fillStyle = '#69f0ae';
  for (const pk of pickups) if (pk.active) { mmCtx.beginPath(); mmCtx.arc(X(pk.x), Y(pk.z), 3.5, 0, 7); mmCtx.fill(); }
  // traffic
  mmCtx.fillStyle = 'rgba(255,255,255,.75)';
  for (const car of allCars) {
    if (car.state !== 'traffic') continue;
    mmCtx.fillRect(X(car.group.position.x) - 2, Y(car.group.position.z) - 2, 4, 4);
  }
  // police flashing
  const flash = Math.sin(performance.now() * .01) > 0;
  for (const car of allCars) {
    if (car.state !== 'police') continue;
    mmCtx.fillStyle = flash ? '#ff1744' : '#2979ff';
    mmCtx.beginPath(); mmCtx.arc(X(car.group.position.x), Y(car.group.position.z), 5.5, 0, 7); mmCtx.fill();
    mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 1.5; mmCtx.stroke();
  }
  // mission target (pulsing pink)
  const pulse = 7 + Math.sin(performance.now() * .008) * 2.5;
  const mx = X(missionTarget.x), my = Y(missionTarget.z);
  if (mx > -20 && mx < S + 20 && my > -20 && my < S + 20) {
    mmCtx.fillStyle = '#ff2e88';
    mmCtx.beginPath(); mmCtx.arc(mx, my, pulse, 0, 7); mmCtx.fill();
    mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 2.5;
    mmCtx.beginPath(); mmCtx.arc(mx, my, pulse, 0, 7); mmCtx.stroke();
  } else { // off-map arrow at edge
    const dx = missionTarget.x - pp.x, dz = missionTarget.z - pp.z;
    const ang = Math.atan2(dz, dx);
    const ex = c + Math.cos(ang) * (c - 16), ey = c + Math.sin(ang) * (c - 16);
    mmCtx.fillStyle = '#ff2e88';
    mmCtx.save(); mmCtx.translate(ex, ey); mmCtx.rotate(ang);
    mmCtx.beginPath(); mmCtx.moveTo(11, 0); mmCtx.lineTo(-7, -7); mmCtx.lineTo(-7, 7); mmCtx.closePath(); mmCtx.fill();
    mmCtx.restore();
  }
  // player arrow (pointing world direction, north up)
  const pyaw = drive.car ? drive.car.yaw : player.yaw;
  mmCtx.save(); mmCtx.translate(c, c);
  // arrow drawn pointing "up" (-z = north); rotate so it matches world heading
  mmCtx.rotate(Math.PI - pyaw);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath(); mmCtx.moveTo(0, -11); mmCtx.lineTo(-7, 8); mmCtx.lineTo(0, 4); mmCtx.lineTo(7, 8); mmCtx.closePath(); mmCtx.fill();
  mmCtx.strokeStyle = '#ff2e88'; mmCtx.lineWidth = 2; mmCtx.stroke();
  mmCtx.restore();
}

/* ---------------- HUD ---------------- */
function updateHUD() {
  $('money').textContent = fmt$(G.money);
  $('health-fill').style.width = clamp(G.health, 0, 100) + '%';
  $('armor-fill').style.width = clamp(G.armor, 0, 100) + '%';
  const stars = $('wanted-stars').children;
  for (let i = 0; i < 5; i++) stars[i].classList.toggle('off', i >= G.wanted);
  const bustWrap = $('bust-wrap');
  if (G.bust > .03) { bustWrap.classList.remove('hidden'); $('bust-bar').style.width = G.bust * 100 + '%'; }
  else bustWrap.classList.add('hidden');
  $('crosshair').classList.toggle('hidden', !!drive.car);
  // interact prompt
  const prompt = $('interact-prompt');
  if (!drive.car && G.started && !G.ended) {
    const c = nearestCar(4.4);
    if (c) {
      prompt.textContent = `🚗 F — Drive the ${c.name}${c.state === 'traffic' ? ' (carjack!)' : ''}`;
      prompt.classList.remove('hidden');
    } else prompt.classList.add('hidden');
  } else if (drive.car) {
    const p = drive.car.group.position;
    if (Math.hypot(p.x - GARAGE.x, p.z - GARAGE.z) < 7) {
      prompt.textContent = G.wanted > 0 ? "🎨 Pay 'n Spray — $400 cleans your record!" : "🎨 Pay 'n Spray — free repairs here";
      prompt.classList.remove('hidden');
    } else prompt.classList.add('hidden');
  } else prompt.classList.add('hidden');
  $('radio-name').textContent = RADIOS[radioIdx];
}

/* ---------------- End game / respawn ---------------- */
function endGame(type) {
  if (G.ended) return;
  G.ended = true;
  const t = $('end-title'), s = $('end-sub');
  if (type === 'busted') {
    t.textContent = 'BUSTED'; t.classList.add('busted');
    s.textContent = 'The LSPD booked you. Bail costs $500…';
  } else {
    t.textContent = 'WASTED'; t.classList.remove('busted');
    s.textContent = 'Vila do Sol General Hospital sends its regards. -$200…';
  }
  $('end-screen').classList.remove('hidden');
  if (engineGain && AC) engineGain.gain.value = 0;
  beep(180, .7, 'sawtooth', .15); beep(120, .9, 'sine', .18, .15);
}
$('respawn-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  G.ended = false; G.bust = 0; G.wanted = 0; G.sinceCrime = 99;
  G.health = 100; G.armor = 25; G.fireTimer = null;
  G.money = Math.max(0, G.money - ($('end-title').textContent === 'BUSTED' ? 500 : 200));
  if (drive.car) exitCarSilent();
  clearPoliceCars();
  player.group.position.set(144, 0, 10);
  player.yaw = Math.PI; player.group.visible = true;
  player.group.rotation.set(0, player.yaw, 0);
  player.grounded = true; player.velY = 0;
  if (G.raceIdx >= 0) { G.raceIdx = -1; G.missionIdx = 2; missionTarget = { ...LOC.raceStart }; }
  cam.yaw = Math.PI / 2 + .45;
  toast('🏥 Discharged. Stay out of trouble… or don\'t 😎');
});

/* ---------------- Input ---------------- */
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (!G.started) return;
  if (e.code === 'KeyM') toggleMod();
  if (e.code === 'Escape') { if ($('mod-menu').classList.contains('open')) toggleMod(false); else togglePause(); }
  if (e.code === 'KeyF' && !G.paused && !G.ended) { drive.car ? exitCar() : enterCar(nearestCar(4.4)); }
  if (e.code === 'KeyH' && drive.car) sfxHorn();
  if (e.code === 'KeyR') cycleRadio();
  if (e.code === 'Space' && !drive.car && player.grounded && !G.paused && !G.ended) {
    player.velY = 8.5; player.grounded = false; beep(300, .08, 'sine', .06);
  }
});
addEventListener('keyup', e => { keys[e.code] = false; });
function cycleRadio() {
  radioIdx = (radioIdx + 1) % 4;
  toast(`📻 ${RADIOS[radioIdx]}`);
  beep(700, .08, 'square', .08);
}
function togglePause(force) {
  if (!G.started || G.ended) return;
  G.paused = force !== undefined ? force : !G.paused;
  $('pause-screen').classList.toggle('hidden', !G.paused);
  if (engineGain && AC) engineGain.gain.value = G.paused ? 0 : engineGain.gain.value;
}
$('pause-btn').addEventListener('click', () => togglePause());
$('resume-btn').addEventListener('click', () => togglePause(false));
$('restart-btn').addEventListener('click', () => location.reload());
// camera drag + shooting
let dragStart = null, downTime = 0, downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  camDragging = true; dragStart = { x: e.clientX, y: e.clientY };
  downTime = performance.now(); downX = e.clientX; downY = e.clientY;
});
addEventListener('pointermove', e => {
  if (!camDragging || !dragStart) return;
  const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
  if (Math.abs(dx) + Math.abs(dy) > 2) {
    cam.yaw -= dx * .0042;
    cam.pitch = clamp(cam.pitch + dy * .003, -.08, 1.1);
    dragStart = { x: e.clientX, y: e.clientY };
  }
});
addEventListener('pointerup', e => {
  if (camDragging && e.target === renderer.domElement) {
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 7 && performance.now() - downTime < 350 && G.started && !G.paused) shoot();
  }
  camDragging = false; dragStart = null;
});
addEventListener('wheel', e => {
  if (!G.started) return;
  cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 1.6, 5.5, 24);
}, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------------- Mobile controls ---------------- */
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
{
  const joyEl = $('joystick'), knob = $('joystick-knob');
  let joyId = null;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };
  joyEl.addEventListener('touchstart', e => {
    const t = e.changedTouches[0]; joyId = t.identifier; joy.active = true; e.preventDefault();
  }, { passive: false });
  joyEl.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier !== joyId) continue;
      const r = joyEl.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
      const m = Math.hypot(dx, dy), max = 42;
      if (m > max) { dx = dx / m * max; dy = dy / m * max; }
      joy.x = dx / max; joy.y = dy / max;
      setKnob(dx, dy);
    }
    e.preventDefault();
  }, { passive: false });
  const joyEnd = e => {
    for (const t of e.changedTouches) if (t.identifier === joyId) { joyId = null; joy.active = false; joy.x = joy.y = 0; setKnob(0, 0); }
  };
  joyEl.addEventListener('touchend', joyEnd); joyEl.addEventListener('touchcancel', joyEnd);
  $('btn-enter').addEventListener('touchstart', e => { e.preventDefault(); if (!G.paused && !G.ended) drive.car ? exitCar() : enterCar(nearestCar(4.6)); }, { passive: false });
  $('btn-jump').addEventListener('touchstart', e => {
    e.preventDefault();
    if (drive.car) keys['Space'] = true;
    else if (player.grounded) { player.velY = 8.5; player.grounded = false; }
  }, { passive: false });
  $('btn-jump').addEventListener('touchend', () => { keys['Space'] = false; });
  $('btn-horn').addEventListener('touchstart', e => { e.preventDefault(); if (drive.car) sfxHorn(); }, { passive: false });
}

/* ---------------- Mod menu ---------------- */
function toggleMod(force) {
  const m = $('mod-menu');
  const open = force !== undefined ? force : !m.classList.contains('open');
  m.classList.toggle('open', open);
  beep(open ? 900 : 500, .07, 'square', .07);
}
$('mod-open-btn').addEventListener('click', () => toggleMod());
$('mod-close').addEventListener('click', () => toggleMod(false));
function bindToggle(id, fn) {
  $(id).addEventListener('click', () => { const on = $(id).classList.toggle('active'); fn(on); beep(on ? 990 : 440, .08, 'square', .08); });
}
bindToggle('mod-god', on => { G.god = on; if (on) { G.health = 100; G.bust = 0; toast('😇 GOD MODE ON — untouchable!'); } else toast('God mode off. Mortals suffer again.'); });
bindToggle('mod-neon', on => {
  G.neon = on;
  for (const c of allCars) c.glowMat.opacity = on ? (c === drive.car ? .9 : .4) : 0;
  toast(on ? '✨ Neon underglow engaged!' : 'Neon off.');
});
bindToggle('mod-bighead', on => {
  G.bigHead = on;
  player.parts.headG.scale.setScalar(on ? 1.85 : 1);
  toast(on ? '🤪 BIG HEAD MODE!' : 'Head back to normal-ish.');
});
bindToggle('mod-rain', on => { G.rain = on; rain.visible = on; toast(on ? '🌧️ Leonida rain — careful, slippery!' : '☀️ Rain cleared.'); });
bindToggle('mod-fasttime', on => { G.fastTime = on; toast(on ? '⏩ Fast time — watch the sunset cycle!' : 'Time flow normal.'); });
$('mod-money').addEventListener('click', () => { addMoney(10000, '🛠 Modded cash'); toast('💵 +$10,000 hax money!'); });
$('mod-heal').addEventListener('click', () => { G.health = 100; G.armor = 100; toast('❤️ Fully healed + armor!'); beep(660, .2, 'sine', .12); });
$('mod-clear').addEventListener('click', () => { G.wanted = 0; G.bust = 0; G.sinceCrime = 99; toast('⭐ Wanted cleared. The LSPD forgot everything.'); sfxJingle(); });
$('mod-spawn-car').addEventListener('click', () => {
  const pp = playerPos();
  const fx = Math.sin(cam.yaw) * -1, fz = Math.cos(cam.yaw) * -1;
  const c = addCar('comet', choice([0xff2e88, 0x00e5ff, 0xffeb3b, 0x69f0ae]), pp.x + fx * 7, pp.z + fz * 7, Math.atan2(fx, fz));
  c.glowMat.opacity = G.neon ? .85 : 0;
  toast('🏎️ Spawned a Comet RS right in front of you!');
  beep(880, .15, 'square', .1);
});
$('mod-repair').addEventListener('click', () => {
  if (drive.car) { drive.car.health = 100; drive.car.smokeMat.opacity = 0; G.fireTimer = null; toast('🔧 Vehicle fully repaired!'); }
  else toast('🚗 Get in a car first!', 'warn');
});
document.querySelectorAll('[data-time]').forEach(btn => btn.addEventListener('click', () => {
  G.hour = parseFloat(btn.dataset.time);
  toast(`🕐 Time set to ${btn.dataset.time}:00 — Leonida vibes shifted.`);
}));
$('mod-tele-beach').addEventListener('click', () => teleport(148, 30, 'Ocean Beach 🏖️'));
$('mod-tele-downtown').addEventListener('click', () => teleport(-48, -48, 'Downtown 🏙️'));
function teleport(x, z, label) {
  const target = drive.car ? drive.car.group.position : player.group.position;
  target.set(x, 0, z);
  if (drive.car) drive.car.speed = 0;
  collideCircleBuildings(target, 1.2);
  toast(`📍 Teleported: ${label}`);
  beep(1200, .12, 'sine', .1);
}
$('traffic-slider').addEventListener('input', e => {
  const v = +e.target.value;
  G.trafficDensity = v / 100;
  $('traffic-val').textContent = v < 15 ? 'Empty streets' : v < 45 ? 'Quiet' : v < 75 ? 'Normal' : v < 95 ? 'Busy' : 'Rush hour!!';
});
$('traffic-slider').addEventListener('change', () => { rebuildTraffic(); toast('🚦 Traffic rebuilt!'); });
$('gamespeed-slider').addEventListener('input', e => {
  G.timeScale = +e.target.value / 100;
  $('speed-val').textContent = G.timeScale.toFixed(1) + '×';
});

/* ---------------- Start ---------------- */
$('play-btn').addEventListener('click', () => {
  initAudio();
  $('start-screen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  if (isTouch) $('mobile-controls').classList.remove('hidden');
  G.started = true;
  banner('WELCOME TO LEONIDA 🌴');
  say('🌅 Welcome to Vila do Sol. Malik is waiting at Ocean Beach — follow the pink marker!', 6000);
  toast('🎮 WASD move • F enter car • M mod menu');
  toast('💡 Click = pistol (careful: wanted stars!)', 'warn');
  beep(523, .15, 'triangle', .12); beep(784, .25, 'triangle', .12, .12);
});

/* ---------------- Main loop ---------------- */
const clock = new THREE.Clock();
let minimapTimer = 0, audioTimer = 0;
function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), .05);
  const dt = (G.paused || G.ended || !G.started) ? 0 : rawDt * G.timeScale;
  if (dt > 0) {
    G.damageCooldown -= dt;
    if (G.damageCooldown <= 0 && G.health < 80 && !drive.car) G.health = Math.min(80, G.health + dt * 1.5); // slow regen on foot
    updatePlayer(dt);
    updateTraffic(dt);
    updatePeds(dt);
    updatePolice(dt);
    updateMissions(dt);
    updateGarage(dt);
    updatePickups(dt);
    updateSky(dt);
    // effects decay
    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i]; ef.life -= dt;
      if (ef.obj.material && ef.obj.material.transparent) ef.obj.material.opacity = Math.max(ef.life * 8, 0);
      if (ef.obj.isLight) ef.obj.intensity = Math.max(ef.life * 100, 0);
      if (ef.life <= 0) { scene.remove(ef.obj); effects.splice(i, 1); }
    }
    // engine sound
    if (AC && engineOsc) {
      const c = drive.car;
      const targetF = c ? 42 + Math.abs(c.speed) * 3.4 + (keys['ShiftLeft'] ? 22 : 0) : 0;
      const targetG = c ? clamp(.035 + Math.abs(c.speed) / c.spec.top * .09, 0, .13) : (player.speedSmooth > .3 ? .012 : 0);
      engineOsc.frequency.setTargetAtTime(Math.max(targetF, 30), AC.currentTime, .08);
      engineGain.gain.setTargetAtTime(targetG, AC.currentTime, .1);
      const sirenOn = G.wanted > 0 && nearestCopDist < 50 && !G.god;
      sirenOsc.frequency.setTargetAtTime(Math.floor(performance.now() / 380) % 2 ? 660 : 950, AC.currentTime, .05);
      sirenGain.gain.setTargetAtTime(sirenOn ? clamp(.05 - nearestCopDist * .0008, .008, .05) : 0, AC.currentTime, .15);
    }
    updateRadio(dt);
    minimapTimer -= dt;
    if (minimapTimer <= 0) { minimapTimer = .05; drawMinimap(); }
    updateHUD();
  } else {
    // still render sky gently before start (attract mode behind splash is hidden, but keep clock sane)
    if (G.started) updateSky(rawDt * .2);
  }
  updateCamera(G.started ? Math.max(rawDt, .001) : rawDt);
  renderer.render(scene, camera);
}
camera.position.set(160, 8, 24);
animate();
window.__gameReady = true;
setTimeout(() => $('loading').classList.add('hidden'), 150);
