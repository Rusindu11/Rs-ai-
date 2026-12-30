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
  // --- v2 additions ---
  modalOpen: false, photoMode: false, weaponIdx: 1,
  weaponsOwned: { pistol: true }, ammo: { pistol: 180, smg: 0, shotgun: 0, sniper: 0 },
  stats: { packages: 0, robberies: 0, racesWon: 0, stunts: 0, carjacks: 0 },
  achievements: [], ownedProperties: {}, pendingIncome: 0,
  collectedPackages: [], activity: null, robbery: null, swimming: false,
  // --- v3 additions ---
  score: 0, bestScore: 0, nitro: 50, garage: [], mapZoom: false, v3Story: true,
  missionTimer: 0, bizStops: null, rivalIdx: 0, hotStage: 0,
};
const CLOUD = { url: '', anonKey: '' }; // set to enable Supabase leaderboard (see supabase/gc6_leaderboard.sql)
function addScore(n) {
  G.score += n;
  if (G.score > G.bestScore) G.bestScore = G.score;
}
function localScores() { try { return JSON.parse(localStorage.getItem('gc6_scores_local') || '[]'); } catch (e) { return []; } }
function pushLocalScore() {
  try {
    const arr = localScores();
    arr.push({ score: G.score, money: G.money, packages: G.stats.packages, date: new Date().toISOString().slice(0, 10) });
    arr.sort((a, b) => b.score - a.score);
    localStorage.setItem('gc6_scores_local', JSON.stringify(arr.slice(0, 5)));
  } catch (e) {}
}
function cloudSubmitScore() {
  pushLocalScore();
  if (!CLOUD.url || !CLOUD.anonKey) return;
  fetch(CLOUD.url.replace(/\/$/, '') + '/rest/v1/gc6_scores', {
    method: 'POST',
    headers: { apikey: CLOUD.anonKey, Authorization: 'Bearer ' + CLOUD.anonKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ player_name: 'Leonida Legend', score: G.score, money: G.money, packages: G.stats.packages }),
  }).catch(() => {});
}
const player = { group: null, parts: null, velY: 0, grounded: true, phase: 0, yaw: Math.PI, speedSmooth: 0, activeKey: 'lucia', swimToastAt: 0 };
const drive = { car: null, prevX: 0, prevZ: 0 };
const cam = { yaw: Math.PI / 2 + 0.45, pitch: 0.34, dist: 11, fov: 62 };
const keys = {};
const joy = { x: 0, y: 0, active: false };
let missionTarget = { x: 148, z: -34 };
let stolenCar = null;
let missionVan = null, rivalCar = null;

/* ---------------- Renderer / Scene ---------------- */
$('loading').classList.remove('hidden');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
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
  const isAirport = (cx === 125 && cz === -175);
  const isPort = (cx === -175 && cz === -175);
  const isStadium = (cx === 75 && cz === 175);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(37, .3, 37), isPark ? std(0x3da35d, 1) : concreteMat);
  slab.position.set(cx, .13, cz); slab.receiveShadow = true; scene.add(slab);
  if (cx === 175) continue;              // beach strip — no buildings
  if (isGarage) continue;                // Pay'n Spray lot handled below
  if (isAirport) {
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(35, 20), std(0x272c34, .95));
    runway.rotation.x = -Math.PI / 2; runway.position.set(cx, .34, cz); runway.receiveShadow = true; scene.add(runway);
    for (let i = -3; i <= 3; i++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.6, .06, .5), std(0xffffff, .8));
      dash.position.set(cx + i * 4.6, .4, cz); scene.add(dash);
    }
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, .16, 24), std(0x37474f, .85));
    pad.position.set(cx - 11, .38, cz + 11); pad.receiveShadow = true; scene.add(pad);
    const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, 11, 10), std(0xb0bec5, .8));
    towerBase.position.set(cx + 13, 5.5, cz - 12); towerBase.castShadow = true; scene.add(towerBase);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2, 4.6), std(0x16283c, .25, .6));
    cab.position.set(cx + 13, 12, cz - 12); cab.castShadow = true; scene.add(cab);
    colliders.push({ x: cx + 13, z: cz - 12, hw: 2, hd: 2, h: 13 });
    const plane = new THREE.Group();
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 13, 14), std(0xf5f5f5, .35, .4));
    fus.rotation.x = Math.PI / 2; fus.position.y = 1.8; fus.castShadow = true; plane.add(fus);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(13, .22, 2.1), std(0xff2e88, .4, .4));
    wing.position.set(0, 1.5, .5); wing.castShadow = true; plane.add(wing);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(.25, 2.6, 1.8), std(0xff2e88, .4, .4));
    tailFin.position.set(0, 3.4, -6); plane.add(tailFin);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), std(0x16283c, .15, .6));
    nose.position.set(0, 1.8, 6.2); plane.add(nose);
    plane.position.set(cx + 3, .3, cz - 6); plane.rotation.y = .5; scene.add(plane);
    colliders.push({ x: cx + 3, z: cz - 6, hw: 4, hd: 5, h: 4 });
    const sgn = textSprite('✈️ Vila do Sol Intl Airport', { scale: [24, 4.4] }); sgn.position.set(cx, 16, cz); scene.add(sgn);
    continue;
  }
  if (isPort) {
    const contCols = [0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28, 0xab47bc, 0xff7043];
    const spots = [[-12, -12], [-12, -4], [-12, 4], [-3, -12], [-3, 10], [7, -10], [8, 2], [12, 11], [-4, -3]];
    for (const [ox, oz] of spots) {
      const levels = randi(1, 3);
      for (let lv = 0; lv < levels; lv++) {
        const cont = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.8, 3), std(choice(contCols), .65, .35));
        cont.position.set(cx + ox + rand(-.4, .4), 1.7 + lv * 2.85, cz + oz);
        cont.castShadow = true; cont.receiveShadow = true; scene.add(cont);
      }
      colliders.push({ x: cx + ox, z: cz + oz, hw: 4, hd: 1.8, h: 2 + levels * 2.8 });
    }
    // dock crane
    const craneMat = std(0xffb300, .5, .5);
    for (const [lx, lz] of [[-164, -190], [-164, -178], [-152, -190], [-152, -178]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 15, 8), craneMat);
      leg.position.set(lx, 7.5, lz); leg.castShadow = true; scene.add(leg);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 26), craneMat);
    beam.position.set(-158, 15.5, -184); beam.castShadow = true; scene.add(beam);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 8, 6), std(0x212121, .6));
    cable.position.set(-158, 11, -178); scene.add(cable);
    const load = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.8), std(0x26a69a, .65, .3));
    load.position.set(-158, 6.4, -178); load.castShadow = true; scene.add(load);
    const sgn = textSprite('⚓ Port Leonida', { fg: '#ffab91', scale: [22, 4.2] }); sgn.position.set(cx, 19, cz); scene.add(sgn);
    continue;
  }
  if (isStadium) {
    const field = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 13.5, .4, 28), std(0x2e9e5b, 1));
    field.position.set(cx, .45, cz); field.receiveShadow = true; scene.add(field);
    const track = new THREE.Mesh(new THREE.TorusGeometry(15.6, 1.15, 10, 40), std(0xc62828, .9));
    track.rotation.x = Math.PI / 2; track.position.set(cx, .6, cz); track.receiveShadow = true; scene.add(track);
    const stands = new THREE.Mesh(new THREE.TorusGeometry(18.4, 2.9, 10, 40), std(0x5e35b1, .85));
    stands.rotation.x = Math.PI / 2; stands.position.set(cx, 2.4, cz); stands.castShadow = true; scene.add(stands);
    for (const [ox, oz] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.18, .28, 11, 8), std(0x37474f, .6, .4));
      pole.position.set(cx + ox, 5.5, oz); pole.castShadow = true; scene.add(pole);
      const flood = new THREE.Mesh(new THREE.SphereGeometry(.8, 10, 8), lampMat);
      flood.position.set(cx + ox, 11.4, oz); scene.add(flood);
    }
    const sgn = textSprite('🏟️ Leonida Stadium', { fg: '#b39ddb', scale: [23, 4.3] }); sgn.position.set(cx, 15, cz); scene.add(sgn);
    continue;
  }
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
// offshore islands (boat / swim destinations)
const ISLANDS = [
  { x: 318, z: -108, r: 34, name: 'Isla Seca' },
  { x: 368, z: 128, r: 27, name: 'Cayo Perla' },
];
function islandAt(x, z) { return ISLANDS.find(i => Math.hypot(x - i.x, z - i.z) < i.r) || null; }
function isOcean(x, z) { return x > 212 && !islandAt(x, z); }
{
  for (const isl of ISLANDS) {
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(isl.r, isl.r * 1.12, 1.4, 28), std(0xf2d38b, 1));
    sand.position.set(isl.x, -.1, isl.z); sand.receiveShadow = true; scene.add(sand);
    const foamRing = new THREE.Mesh(new THREE.TorusGeometry(isl.r + .6, .55, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 }));
    foamRing.rotation.x = Math.PI / 2; foamRing.position.set(isl.x, .42, isl.z); scene.add(foamRing);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rand(-.2, .2), rr = isl.r * rand(.45, .82);
      makePalm(isl.x + Math.cos(a) * rr, isl.z + Math.sin(a) * rr, rand(.95, 1.3));
    }
    for (let i = 0; i < 4; i++) {
      const rock = new THREE.Mesh(new THREE.SphereGeometry(rand(1.2, 2.6), 8, 6), std(0x78909c, 1));
      rock.position.set(isl.x + rand(-isl.r * .6, isl.r * .6), .8, isl.z + rand(-isl.r * .6, isl.r * .6));
      rock.scale.y = .6; rock.castShadow = true; scene.add(rock);
    }
    const sgn = textSprite('🏝️ ' + isl.name, { fg: '#a5d6a7', scale: [19, 3.8] });
    sgn.position.set(isl.x, 13, isl.z); scene.add(sgn);
  }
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
  let capMat = null;
  if (cap) {
    capMat = std(cap, .8);
    const cm = new THREE.Mesh(new THREE.BoxGeometry(.52, .14, .52), capMat); cm.position.y = .56; headG.add(cm);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(.44, .06, .3), capMat); brim.position.set(0, .5, .36); headG.add(brim);
  }
  // pistol in right hand (player only toggled visible handling)
  const gun = new THREE.Mesh(new THREE.BoxGeometry(.09, .14, .42), std(0x212121, .4, .5));
  gun.position.set(0, -.72, .16); gun.visible = false; armR.add(gun);
  grp.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: grp, armL, armR, legL, legR, headG, gun, shirtMat, pantsMat, skinMat, hairMat, capMat };
}
function animatePerson(parts, phase, amount) {
  const s = Math.sin(phase) * amount;
  parts.legL.rotation.x = s; parts.legR.rotation.x = -s;
  parts.armL.rotation.x = -s * .85; parts.armR.rotation.x = s * .85;
}
// dual protagonists — Lucia & Jason (TAB to switch, like GTA VI)
const chars = {};
function initHero(key, name, opts, x, z, yaw) {
  const p = buildPerson(opts);
  p.group.position.set(x, 0, z); p.group.rotation.y = yaw;
  scene.add(p.group);
  chars[key] = { key, name, parts: p, group: p.group, yaw, phase: Math.random() * 6 };
  return chars[key];
}
initHero('lucia', 'Lucia', { skin: 0xb87333, shirt: 0x00bfa5, pants: 0x1c2e4a, hair: 0x12060a, female: true, cap: 0xff2e88 }, 144, 10, Math.PI);
initHero('jason', 'Jason', { skin: 0x9c6642, shirt: 0xf5f5f5, pants: 0x263238, hair: 0x1a120b, female: false, cap: 0x1565c0 }, 140.5, 16.5, Math.PI);
player.parts = chars.lucia.parts; player.group = chars.lucia.group;
chars.lucia.parts.gun.visible = true;
function getActiveChar() { return chars[player.activeKey]; }
function getInactiveChar() { return chars[player.activeKey === 'lucia' ? 'jason' : 'lucia']; }
function switchCharacter() {
  if (drive.car) { toast('👥 Switch characters on foot (TAB)!', 'warn'); return; }
  const inc = getInactiveChar();
  const cur = getActiveChar();
  cur.yaw = player.yaw;
  player.activeKey = inc.key;
  player.group = inc.group; player.parts = inc.parts;
  player.yaw = inc.yaw !== undefined ? inc.yaw : Math.PI;
  const wcur = currentWeapon();
  inc.parts.gun.visible = wcur.id !== 'fist';
  inc.parts.gun.scale.set(wcur.gunScale[0], wcur.gunScale[1], wcur.gunScale[2]);
  cur.parts.gun.visible = false;
  inc.group.visible = true;
  if (G.bigHead) inc.parts.headG.scale.setScalar(1.85);
  banner(`NOW PLAYING: ${inc.name.toUpperCase()}`, inc.key === 'lucia' ? '#ff8ac2' : '#64b5f6');
  say(inc.key === 'jason' ? '💙 Jason: "Let us ride, partner. Leancha is right behind you."' : '💖 Lucia: "My turn. Watch and learn."', 3200);
  beep(880, .12, 'sine', .12);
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
  van:    { name: 'Rumpo Van', len: 5.6, wid: 2.15, h: 1.05, top: 32, accel: 16, grip: 1.8 },
  truck:  { name: 'Phantom Truck', len: 7.2, wid: 2.35, h: 1.15, top: 30, accel: 14, grip: 1.5 },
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
    speed: 0, yaw: 0, state: 'parked', health: 100, barRed, barBlue, glowMat, smokeMat, bodyMat,
    aiTarget: null, loop: null, loopIdx: 0, name: spec.name,
    vy: 0, airborne: false, fireT: 0, airTime: 0, upgrade: 0, kind: 'car', steerVis: 0,
  };
  grp.traverse(o => { if (o.isMesh) o.userData.car = car; });
  allCars.push(car);
  return car;
}
function placeCar(car, x, z, yaw) { car.group.position.set(x, 0, z); car.yaw = yaw; car.group.rotation.y = yaw; }
function addCar(type, color, x, z, yaw, state = 'parked') {
  const c = buildCar(type, color); placeCar(c, x, z, yaw); c.state = state; scene.add(c.group); return c;
}

/* ---------------- Boats & helicopters (v2 vehicles) ---------------- */
function makeGlowSmoke(grp, w, l, y = .08) {
  const glowMat = new THREE.MeshBasicMaterial({ color: choice(NEON_COLORS), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, l), glowMat);
  glow.rotation.x = -Math.PI / 2; glow.position.y = y; grp.add(glow);
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x616161, transparent: true, opacity: 0 });
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), smokeMat);
  smoke.position.set(0, 1.8, -1); smoke.scale.y = 1.4; grp.add(smoke);
  return { glowMat, smokeMat };
}
function buildBoat(colorHex) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: .3, metalness: .45 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 8.6), bodyMat);
  hull.position.y = .7; hull.castShadow = true; grp.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.2, 4), bodyMat);
  bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, .62);
  bow.position.set(0, .7, 5.6); bow.castShadow = true; grp.add(bow);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, .25, 6.4), std(0xf5f5f5, .6));
  deck.position.set(0, 1.32, -.4); grp.add(deck);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(2.1, .85, .18), std(0x16283c, .12, .7));
  shield.position.set(0, 1.85, 1.5); shield.rotation.x = -.28; grp.add(shield);
  for (const sx of [-.65, .65]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.8, .7, .8), std(0x263238, .7));
    seat.position.set(sx, 1.55, .4); grp.add(seat);
  }
  const motor = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, .7), std(0x212121, .4, .5));
  motor.position.set(0, 1, -4.7); motor.castShadow = true; grp.add(motor);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 4.4, 6), std(0x8d99ae, .4, .6));
  mast.position.set(0, 3.2, -2.6); grp.add(mast);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, .55, .05), new THREE.MeshStandardMaterial({ color: 0xff2e88, emissive: 0xff2e88, emissiveIntensity: .5 }));
  flag.position.set(.55, 5.1, -2.6); grp.add(flag);
  const { glowMat, smokeMat } = makeGlowSmoke(grp, 5.2, 12);
  const spec = { name: 'Speeder Boat', len: 9.5, wid: 3, h: 1.2, top: 26, accel: 15, grip: 1.5 };
  const car = {
    group: grp, spec, type: 'boat', wheels: [], frontWheels: [],
    speed: 0, yaw: 0, state: 'parked', health: 100, barRed: null, barBlue: null, glowMat, smokeMat, bodyMat,
    aiTarget: null, loop: null, loopIdx: 0, name: spec.name,
    vy: 0, airborne: false, fireT: 0, airTime: 0, upgrade: 0, kind: 'boat', steerVis: 0,
  };
  grp.traverse(o => { if (o.isMesh) o.userData.car = car; });
  allCars.push(car);
  return car;
}
function buildHeli(colorHex, isPoliceHeli = false) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: .32, metalness: .5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), bodyMat);
  body.scale.set(1.55, 1.25, 3.1); body.position.y = 1.55; body.castShadow = true; grp.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), std(0x16283c, .1, .7));
  glass.scale.set(1.3, .95, 1.5); glass.position.set(0, 1.75, 2.1); grp.add(glass);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.32, .62, 5.2, 10), bodyMat);
  tail.rotation.x = Math.PI / 2; tail.position.set(0, 1.85, -4.9); tail.castShadow = true; grp.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(.18, 1.9, 1.3), bodyMat);
  fin.position.set(0, 2.7, -7.3); grp.add(fin);
  const tailRotor = new THREE.Group(); tailRotor.position.set(.5, 2.6, -7.3);
  const tr1 = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.9, .3), std(0x212121, .4, .5)); tailRotor.add(tr1);
  grp.add(tailRotor);
  const rotor = new THREE.Group(); rotor.position.y = 3.05;
  const rb1 = new THREE.Mesh(new THREE.BoxGeometry(11.5, .09, .5), std(0x212121, .4, .5)); rb1.castShadow = true; rotor.add(rb1);
  const rb2 = new THREE.Mesh(new THREE.BoxGeometry(.5, .09, 11.5), std(0x212121, .4, .5)); rotor.add(rb2);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .5, 10), std(0x37474f, .4, .6)); rotor.add(hub);
  grp.add(rotor);
  for (const sx of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 4.4, 8), std(0x455a64, .4, .6));
    skid.rotation.x = Math.PI / 2; skid.position.set(sx * 1.05, .22, .2); grp.add(skid);
    for (const sz of [-1.3, 1.6]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 6), std(0x455a64, .4, .6));
      strut.position.set(sx * .95, .75, sz); strut.rotation.z = sx * .35; grp.add(strut);
    }
  }
  let barRed = null, barBlue = null, searchCone = null;
  if (isPoliceHeli) {
    barRed = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0xff1744, emissiveIntensity: 2 });
    barBlue = new THREE.MeshStandardMaterial({ color: 0x2979ff, emissive: 0x2979ff, emissiveIntensity: 2 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(.6, .25, .45), barRed); b1.position.set(-.35, 2.95, 1.6); grp.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(.6, .25, .45), barBlue); b2.position.set(.35, 2.95, 1.6); grp.add(b2);
    searchCone = new THREE.Mesh(new THREE.ConeGeometry(6, 26, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff9c4, transparent: true, opacity: .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    searchCone.position.set(0, -11, 2.5); searchCone.visible = false; grp.add(searchCone);
  }
  const { glowMat, smokeMat } = makeGlowSmoke(grp, 5, 13);
  const spec = { name: isPoliceHeli ? 'LSPD Maverick' : 'Maverick Heli', len: 9, wid: 2.6, h: 1.6, top: 34, accel: 18, grip: 2.2 };
  const car = {
    group: grp, spec, type: isPoliceHeli ? 'policeHeli' : 'heli', wheels: [], frontWheels: [],
    speed: 0, yaw: 0, state: isPoliceHeli ? 'inactive' : 'parked', health: 100, barRed, barBlue, glowMat, smokeMat, bodyMat,
    aiTarget: null, loop: null, loopIdx: 0, name: spec.name,
    vy: 0, airborne: false, fireT: 0, airTime: 0, upgrade: 0, kind: 'heli', steerVis: 0,
    rotor, tailRotor, searchCone, vertSpeed: 0,
  };
  grp.traverse(o => { if (o.isMesh) o.userData.car = car; });
  allCars.push(car);
  return car;
}
function addBoat(color, x, z, yaw) {
  const b = buildBoat(color); placeCar(b, x, z, yaw); b.group.position.y = .12; scene.add(b.group); return b;
}
function addHeli(color, x, z, yaw, y = .15) {
  const h = buildHeli(color, false); placeCar(h, x, z, yaw); h.group.position.y = y; scene.add(h.group); return h;
}
function spawnHeliNear(x, z, yaw, label) {
  const h = addHeli(choice([0xffffff, 0xff2e88, 0x00bcd4, 0xffb300]), x, z, yaw, .15);
  h.glowMat.opacity = G.neon ? .7 : 0;
  if (label) toast(label);
  return h;
}
// the one and only police helicopter (managed by the wanted system)
const policeHeli = buildHeli(0x10243e, true);
policeHeli.group.visible = false;
policeHeli.group.position.set(0, 90, -640);
scene.add(policeHeli.group);
const heliSpot = new THREE.SpotLight(0xfff6c9, 0, 70, .38, .5, 1);
heliSpot.position.set(0, -1, 2.5);
const heliSpotTarget = new THREE.Object3D(); heliSpotTarget.position.set(0, -30, 2.5);
policeHeli.group.add(heliSpotTarget); heliSpot.target = heliSpotTarget;
policeHeli.group.add(heliSpot);

// parked cars around the city
{
  const parkedDefs = [
    ['comet', 0xff2e88, 146, 2, 0], ['comet', 0x00e5ff, -47, -60, Math.PI / 2], ['banshee', 0xffeb3b, -98, -146, Math.PI / 2],
    ['muscle', 0xff8a00, 52, 88, 0], ['sedan', 0x69f0ae, -146, 30, Math.PI], ['suv', 0xffffff, 96, -52, -Math.PI / 2],
    ['sedan', 0x2979ff, -52, 140, 0], ['muscle', 0x7c4dff, 140, -96, Math.PI], ['suv', 0x37474f, 4, 96, Math.PI / 2],
    ['comet', 0x00e676, -140, -52, 0], ['taxi', 0xffd600, 148, 60, 0], ['sedan', 0xff5252, -96, 148, Math.PI / 2],
    // v3.1 Day 1: more street life
    ['sedan', 0x8e24aa, 54, -20, 0], ['suv', 0x00695c, -96, 24, Math.PI / 2], ['muscle', 0xad1457, 96, 44, 0],
    ['taxi', 0xffd600, -54, -120, Math.PI], ['comet', 0x00bfa5, 4, 120, Math.PI], ['van', 0xb0bec5, 146, -158, 0],
    ['sedan', 0xff7043, -146, -84, Math.PI], ['suv', 0x5d4037, 54, 124, 0],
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
  const types = ['sedan', 'sedan', 'taxi', 'suv', 'muscle', 'comet', 'van'];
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
// moored boats + the airport helicopter
const homeBoat = addBoat(0xff2e88, 221, 34, Math.PI / 2);
addBoat(0x00bcd4, 223, -118, Math.PI / 2);
const airportHeli = addHeli(0xffffff, 114, -164, .7, .2);

/* ---------------- v3.1 Day 1: city life props + airport airliner ---------------- */
function makeBench(x, z, yaw) {
  const g = new THREE.Group();
  const wood = std(0x8d6e63, .8), iron = std(0x263238, .5, .5);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, .12, .6), wood); seat.position.y = .62; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, .55, .1), wood); back.position.set(0, 1.02, -.3); back.rotation.x = -.18; back.castShadow = true; g.add(back);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.14, .62, .55), iron); leg.position.set(sx * 1.05, .31, 0); g.add(leg); }
  g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
}
function makeHydrant(x, z) {
  const g = new THREE.Group();
  const red = std(0xd32f2f, .5, .3);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.28, .34, .85, 10), red); body.position.y = .42; body.castShadow = true; g.add(body);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.26, 10, 8), red); top.position.y = .88; g.add(top);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .2, 8), std(0xffeb3b, .5)); cap.position.y = 1.05; g.add(cap);
  g.position.set(x, 0, z); scene.add(g);
}
function makeBin(x, z) {
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(.45, .4, 1, 12), std(0x2e7d32, .6, .2));
  bin.position.set(x, .5, z); bin.castShadow = true; scene.add(bin);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .12, 12), std(0x1b5e20, .6, .2));
  lid.position.set(x, 1.05, z); scene.add(lid);
}
function makeUmbrella(x, z, color) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.5, 8), std(0xf5f5f5, .4, .4));
  pole.position.y = 1.25; pole.rotation.z = rand(-.12, .12); g.add(pole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.8, .8, 10), std(color, .7));
  canopy.position.y = 2.45; canopy.castShadow = true; g.add(canopy);
  const towel = new THREE.Mesh(new THREE.BoxGeometry(1, .06, 1.9), std(color, .9));
  towel.position.set(rand(-1.6, 1.6), .08, rand(-1.2, 1.2)); towel.rotation.y = rand(0, 3); towel.receiveShadow = true; g.add(towel);
  g.position.set(x, .25, z); scene.add(g);
}
for (const bz of [-140, -90, -40, 10, 60, 110, 160]) makeBench(156, bz, Math.PI / 2); // beach promenade, facing the ocean
for (const [hx, hz] of [[54, 54], [-46, 54], [54, -46], [-46, -96], [104, 54], [-96, -46], [104, -146], [-146, 104]]) makeHydrant(hx, hz);
for (const [bx, bz] of [[61, -138], [147, 60], [-139, 60], [154, -92], [-151, 124], [104, 104]]) makeBin(bx, bz);
for (const [ux, uz, uc] of [[172, -120, 0xff2e88], [180, -60, 0x00b0ff], [175, 0, 0xffeb3b], [188, 40, 0x69f0ae], [170, 90, 0xff7043], [195, -20, 0xba68c8], [182, 140, 0x00e5ff], [190, -150, 0xff5252], [168, 150, 0x7c4dff], [196, 80, 0x26a69a]]) makeUmbrella(ux, uz, uc);
{ // parked airliner at the airport
  const plane = new THREE.Group();
  const white = std(0xf5f7fa, .35, .3), accent = std(0xff2e88, .4, .3);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 24, 18), white);
  fus.rotation.x = Math.PI / 2; fus.position.y = 3.4; fus.castShadow = true; plane.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), white);
  nose.position.set(0, 3.4, 12); nose.castShadow = true; plane.add(nose);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(2.1, .8, 5, 18), white);
  tailCone.rotation.x = Math.PI / 2; tailCone.position.set(0, 3.9, -14); tailCone.castShadow = true; plane.add(tailCone);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(26, .45, 3.4), white);
  wing.position.set(0, 3.1, 1.5); wing.castShadow = true; plane.add(wing);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.35, .8, 20), accent);
  stripe.position.set(0, 3.3, 0); plane.add(stripe);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(.4, 4.6, 3.2), accent);
  fin.position.set(0, 7.2, -15.5); fin.castShadow = true; plane.add(fin);
  const hstab = new THREE.Mesh(new THREE.BoxGeometry(9, .35, 2.2), white);
  hstab.position.set(0, 5.2, -16); plane.add(hstab);
  for (const sx of [-6.5, 6.5]) {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 3.4, 12), std(0x37474f, .4, .5));
    eng.rotation.x = Math.PI / 2; eng.position.set(sx, 2.6, 2.6); eng.castShadow = true; plane.add(eng);
  }
  for (const [wx, wz] of [[0, 9], [-1.6, -1], [1.6, -1]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .5, 12), std(0x141414, .9));
    wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, .8, wz); plane.add(wheel);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 2.2, 8), std(0x90a4ae, .4, .6));
    leg.position.set(wx, 2, wz); plane.add(leg);
  }
  plane.position.set(142, 0, -180);
  plane.rotation.y = .45;
  scene.add(plane);
  colliders.push({ x: 142, z: -180, hw: 6, hd: 13, h: 6 });
}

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
  } else if (type === 'nitro') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.1, 12), std(0x00b0ff, .35, .3)); m.position.y = .85; grp.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .3, 10), std(0xffeb3b, .4)); cap.position.y = 1.55; grp.add(cap);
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
  for (const [x, z] of [[50, 50], [-50, -50], [146, -100], [-146, 100], [100, 146]]) makePickup('nitro', x, z); // v3 nitro canisters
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
  if (n > 0 && player.activeKey === 'lucia') n = Math.round(n * 1.1); // Lucia perk: +10% cash
  G.money += n; sfxCash();
  if (G.money >= 10000) unlock('rich');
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
    if (decayTimer > 7) { decayTimer = 0; const wasWanted = G.wanted; G.wanted--; G.sinceCrime = 8; if (G.wanted === 0) { if (wasWanted >= 3) unlock('escape'); toast('⭐ You lost the cops. Stay cool 😎'); sfxJingle(); } }
  } else decayTimer = 0;
  // busted meter
  const pSpeed = drive.car ? Math.abs(drive.car.speed) : 0;
  const close = nearest < 6.5 && G.wanted > 0 && !G.god;
  if (close && (!drive.car || pSpeed < 4)) G.bust += dt * (drive.car ? .45 : .85);
  else G.bust -= dt * .8;
  G.bust = clamp(G.bust, 0, 1);
  if (G.bust >= 1 && !G.ended) endGame('busted');
}


/* ---------------- Police helicopter ---------------- */
const _heliTarget = new THREE.Vector3();
function updatePoliceHeli(dt) {
  const active = G.wanted >= 4 && !G.god && !G.ended;
  const pp = playerPos();
  if (active && policeHeli.state === 'inactive') {
    policeHeli.state = 'policeHeli';
    policeHeli.group.visible = true;
    policeHeli.group.position.set(pp.x + 75, 44, pp.z + 75);
    toast('🚁 LSPD chopper is tracking you! Lose the stars or out-fly it!', 'bad');
    beep(660, .3, 'sawtooth', .12); beep(660, .3, 'sawtooth', .12, .35);
  }
  if (policeHeli.state !== 'policeHeli') { heliSpot.intensity = 0; return; }
  const pos = policeHeli.group.position;
  if (policeHeli.rotor) policeHeli.rotor.rotation.y += dt * 26;
  if (policeHeli.tailRotor) policeHeli.tailRotor.rotation.x += dt * 28;
  const flashPh = Math.sin(performance.now() * .012) > 0;
  if (policeHeli.barRed) policeHeli.barRed.emissiveIntensity = flashPh ? 3.4 : .2;
  if (policeHeli.barBlue) policeHeli.barBlue.emissiveIntensity = flashPh ? .2 : 3.4;
  if (!active) { // peel away and despawn
    pos.x += dt * 26; pos.y += dt * 7;
    policeHeli.yaw = Math.PI / 2;
    policeHeli.group.rotation.y = policeHeli.yaw;
    if (pos.x > pp.x + 140 || pos.y > 110) {
      policeHeli.state = 'inactive'; policeHeli.group.visible = false;
      policeHeli.searchCone.visible = false; heliSpot.intensity = 0;
    }
    return;
  }
  const t = performance.now() * .001;
  const ty = pp.y > 24 ? pp.y + 7 : Math.max(pp.y, 0) + 19;
  _heliTarget.set(pp.x + Math.sin(t * .65) * 8, ty, pp.z + Math.cos(t * .55) * 8);
  pos.lerp(_heliTarget, clamp(dt * 1.25, 0, 1));
  const desired = Math.atan2(pp.x - pos.x, pp.z - pos.z);
  policeHeli.yaw = angLerp(policeHeli.yaw, desired, clamp(dt * 2, 0, 1));
  policeHeli.group.rotation.y = policeHeli.yaw;
  policeHeli.group.rotation.x = .12;
  if (policeHeli.searchCone) {
    policeHeli.searchCone.visible = true;
    policeHeli.searchCone.material.opacity = .1 + (G.hour > 18 || G.hour < 6 ? .1 : 0);
  }
  heliSpot.intensity = (G.hour > 18 || G.hour < 6 || G.rain) ? 320 : 130;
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
  if (player.activeKey === 'jason') amt *= .85; // Jason perk: -15% damage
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
  if (c.kind === 'boat') {
    pos.x = clamp(pos.x, -240, 400); pos.z = clamp(pos.z, -215, 215);
    if (!isOcean(pos.x, pos.z) && pos.x > 205 && pos.x < 230) c.speed *= (1 - dt * .6); // beaching drag
  } else {
    pos.x = clamp(pos.x, -212, 222); pos.z = clamp(pos.z, -200, 200);
  }
  // beach water slows cars down
  if (c.kind !== 'boat' && pos.x > 205) c.speed *= (1 - dt * 1.2);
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
    c.airTime = (c.airTime || 0) + dt;
    c.vy -= 22 * dt;
    pos.y += c.vy * dt;
    c.group.rotation.x = clamp(-c.vy * .022, -.5, .6) * (Math.sign(c.speed) || 1);
    if (pos.y <= 0) {
      pos.y = 0; c.airborne = false; c.vy = 0; c.group.rotation.x = 0;
      if (c === drive.car && c.airTime > .8) {
        G.stats.stunts++; unlock('stunt');
        toast('🛬 STUNT LANDING! +$250'); addMoney(250); sfxCrash();
      } else if (c === drive.car) { toast('🛬 Smooth landing! +$50'); addMoney(50); }
      c.airTime = 0;
      damageCar(c, 6);
    }
  } else { c.airTime = 0; pos.y = c.kind === 'boat' ? .12 : 0; }
  return hit;
}
let camShake = 0;

/* ---------------- Enter / exit vehicles ---------------- */
function nearestCar(maxD = 4.2) {
  const p = player.group.position;
  let best = null, bd = maxD;
  for (const c of allCars) {
    if (c === drive.car || c.state === 'inactive' || c.state === 'rival' || c.type === 'policeHeli') continue;
    if (Math.abs(c.group.position.y - p.y) > 4.5) continue;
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
  if (wasTraffic) { c.state = 'player'; G.stats.carjacks++; unlock('carjack'); addCrime(1, 'Grand Theft Auto! 🚗'); say('You carjacked a ride. The Leonida PD noticed…', 3500); }
  else if (wasPolice) { c.state = 'player'; addCrime(2, 'You stole a POLICE CRUISER! 🚓'); banner('POLICE CRUISER!', '#64b5f6'); }
  else c.state = 'player';
  c.glowMat.opacity = G.neon ? .85 : 0;
  player.group.visible = false;
  sfxHorn();
  if (c.kind === 'boat') say('🚤 Boat controls: W/S throttle • A/D steer • explore the islands east!', 4200);
  else if (c.kind === 'heli') { say('🚁 Maverick controls: W climb+forward • S descend • A/D yaw • SPACE brake • land gently!', 5200); unlock('heli'); }
  else toast(`🚗 Driving: ${c.name}${keys['ShiftLeft'] ? '' : ' — Shift = boost'}`);
  if (c === stolenCar && G.missionIdx === 3) {
    addCrime(2, 'That Comet is HOT property! 🔥');
    say("That's Ricky's yellow Comet! Deliver it to Pay 'n Spray, west side.", 5000);
  }
}
function placeCompanionBeside(c) {
  const inc = getInactiveChar(); if (!inc) return;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  inc.group.position.set(c.group.position.x + fz * 2.8, Math.max(c.group.position.y - .4, 0), c.group.position.z - fx * 2.8);
  inc.group.rotation.set(0, c.yaw, 0); inc.yaw = c.yaw; inc.group.visible = true;
}
function exitCar() {
  const c = drive.car; if (!c) return;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const fromHeliAir = c.kind === 'heli' && c.group.position.y > 1.6;
  player.group.position.set(c.group.position.x - fz * 2.6, c.kind === 'heli' ? Math.max(c.group.position.y - .5, 0) : 0, c.group.position.z + fx * 2.6);
  player.yaw = c.yaw;
  player.velY = 0;
  player.grounded = !fromHeliAir;
  player.group.visible = true;
  player.group.rotation.set(0, player.yaw, 0);
  if (fromHeliAir) toast('🪂 You jumped out mid-air — MIND THE LANDING!', 'warn');
  c.speed = 0; c.vertSpeed = 0; c.state = 'parked';
  c.glowMat.opacity = G.neon ? .3 : 0;
  drive.car = null;
  $('speedo').classList.add('hidden');
  placeCompanionBeside(c);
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
  const waterNow = isOcean(grp.position.x, grp.position.z);
  const speed = (sprint ? 9.5 : 4.8) * (waterNow ? .5 : 1);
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
  grp.position.x = clamp(grp.position.x, -210, 398);
  grp.position.z = clamp(grp.position.z, -205, 205);
  collideCircleBuildings(grp.position, .75);
  // swimming in the ocean (island sand counts as land)
  player.swimming = isOcean(grp.position.x, grp.position.z);
  if (player.swimming && performance.now() - player.swimToastAt > 9000) {
    player.swimToastAt = performance.now();
    toast('🏊 Swimming! Boats & islands are east — watch for sharks (kidding).'); unlock('swim');
  }
  const groundY = islandAt(grp.position.x, grp.position.z) ? .55 : 0;
  if (player.swimming) {
    grp.position.y = -1.02 + Math.sin(performance.now() * .004) * .09;
    player.velY = 0; player.grounded = false;
  } else if (!player.grounded) {
    const fallV = player.velY;
    player.velY -= 24 * dt;
    grp.position.y += player.velY * dt;
    if (grp.position.y <= groundY) {
      grp.position.y = groundY; player.grounded = true; player.velY = 0;
      if (fallV < -19) { damagePlayer((-fallV - 15) * 1.3); toast('💥 Ouch! That landing hurt!', 'bad'); noiseBurst(.15, .25, 300); }
    }
  }
  grp.rotation.y = player.yaw;
  animatePerson(player.parts, player.phase, player.speedSmooth * (player.grounded ? .75 : .15));
  if (!player.grounded) { player.parts.legL.rotation.x = .5; player.parts.legR.rotation.x = -.3; }
  player.parts.armR.rotation.x = -1.25; // pistol raised GTA-style
  if (player.swimming) { // freestyle paddle
    const p = Math.sin(performance.now() * .006);
    player.parts.armL.rotation.x = p * 1.6 - .6;
    player.parts.armR.rotation.x = -p * 1.6 - .6;
    player.parts.legL.rotation.x = Math.sin(performance.now() * .012) * .5;
    player.parts.legR.rotation.x = -Math.sin(performance.now() * .012) * .5;
  }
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
/* ---------------- v3 driving feel: skids, tire smoke, nitro flames ---------------- */
const skidGeo = new THREE.PlaneGeometry(.38, 1.15);
const skids = [];
let skidTimer = 0;
function spawnSkid(c, dt) {
  skidTimer -= dt;
  if (skidTimer > 0) return;
  skidTimer = .03;
  const pos = c.group.position;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: .62, depthWrite: false }));
    m.rotation.order = 'YXZ';
    m.rotation.y = c.yaw;
    m.rotation.x = -Math.PI / 2;
    const wx = pos.x + rx * s * (c.spec.wid / 2 - .1) - fx * c.spec.len * .32;
    const wz = pos.z + rz * s * (c.spec.wid / 2 - .1) - fz * c.spec.len * .32;
    m.position.set(wx, islandAt(wx, wz) ? .62 : .04, wz);
    scene.add(m);
    skids.push({ mesh: m, life: 5 });
    if (skids.length > 160) { const old = skids.shift(); scene.remove(old.mesh); old.mesh.material.dispose(); }
  }
}
function spawnTireSmoke(c) {
  const pos = c.group.position;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  const s = Math.random() < .5 ? -1 : 1;
  const sm = new THREE.Mesh(new THREE.SphereGeometry(rand(.35, .6), 7, 5),
    new THREE.MeshBasicMaterial({ color: 0xdfe5ea, transparent: true, opacity: .5, depthWrite: false }));
  sm.position.set(pos.x + rx * s * (c.spec.wid / 2) - fx * c.spec.len * .32, .55, pos.z + rz * s * (c.spec.wid / 2) - fz * c.spec.len * .32);
  sm.scale.y = .7;
  scene.add(sm);
  effects.push({ obj: sm, life: .7 });
}
function updateSkids(dt) {
  for (let i = skids.length - 1; i >= 0; i--) {
    const sk = skids[i];
    sk.life -= dt;
    if (sk.life < 1.2) sk.mesh.material.opacity = Math.max(0, sk.life / 1.2) * .62;
    if (sk.life <= 0) { scene.remove(sk.mesh); sk.mesh.material.dispose(); skids.splice(i, 1); }
  }
}
const nitroFlames = new THREE.Group();
{
  const fm = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.22, 1.6, 8), fm);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(s * .45, .45, -2.6);
    nitroFlames.add(cone);
  }
  nitroFlames.visible = false;
  scene.add(nitroFlames);
}
function updateNitroFlames(c, on) {
  nitroFlames.visible = !!on && c.kind === 'car';
  if (!nitroFlames.visible) return;
  const pos = c.group.position;
  nitroFlames.position.set(pos.x, pos.y, pos.z);
  nitroFlames.rotation.y = c.yaw;
  nitroFlames.scale.set(1, 1, .8 + Math.random() * .5);
}
function updateDrive(dt) {
  const c = drive.car;
  if (c.kind === 'heli') return updateHeliDrive(dt, c);
  const spec = c.spec;
  const upMul = 1 + (c.upgrade || 0) * .15;
  const wantBoost = (keys['ShiftLeft'] || keys['ShiftRight']) && c.health > 0;
  const boost = wantBoost && (c.kind !== 'car' || G.nitro > 0); // cars burn nitro; boats boost free
  const topSpeed = spec.top * upMul * (boost ? 1.35 : 1) * (c.health <= 0 ? 0 : (c.health < 30 ? .55 : 1));
  let throttle = 0;
  if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
  if (keys['KeyS'] || keys['ArrowDown']) throttle = keys['Space'] ? 0 : -1;
  if (joy.active && Math.abs(joy.y) > .15) throttle = -joy.y;
  const handbrake = keys['Space'];
  if (boost && c.kind === 'car' && throttle > 0) G.nitro = Math.max(0, G.nitro - 26 * dt);
  if (throttle > 0) c.speed += spec.accel * upMul * (boost ? 1.5 : 1) * dt;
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
  // boat wake foam
  if (c.kind === 'boat' && Math.abs(c.speed) > 4 && Math.random() < .35) {
    const wake = new THREE.Mesh(new THREE.SphereGeometry(rand(.5, 1.1), 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }));
    wake.scale.y = .25;
    wake.position.set(pos.x - Math.sin(c.yaw) * 5, .35, pos.z - Math.cos(c.yaw) * 5);
    scene.add(wake); effects.push({ obj: wake, life: .8 });
  }
  // car-vs-car collisions
  for (const o of allCars) {
    if (o === c) continue;
    const op = o.group.position;
    if (Math.abs(op.y - pos.y) > 4.5) continue;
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
  $('speed-num').textContent = Math.round(Math.abs(c.speed) * 3.6) + (c.kind === 'car' ? ` •⚡${Math.floor(G.nitro)}%` : '');
  // --- v3: nitro flames + drift scoring ---
  updateNitroFlames(c, boost && throttle > 0);
  if (c.kind === 'car') {
    const drifting = handbrake && Math.abs(c.speed) > 9 && steerIn !== 0 && !c.airborne;
    if (drifting) {
      c._drift = (c._drift || 0) + Math.abs(c.speed) * dt * 2.2;
      c._driftShown = c._driftShown || 0;
      if (c._drift - c._driftShown >= 250) { c._driftShown = c._drift; toast(`🌀 Drift +${Math.floor(c._drift)} pts`); }
      spawnSkid(c, dt);
      if (Math.random() < .5) spawnTireSmoke(c);
    } else if (c._drift && c._drift >= 60) {
      const pts = Math.floor(c._drift);
      addMoney(Math.min(400, Math.floor(pts / 3)), `🌀 Drift bonus! +${pts} pts`);
      addScore(pts);
      G.nitro = clamp(G.nitro + 15, 0, 100);
      if (pts >= 600) unlock('drift');
      c._drift = 0; c._driftShown = 0;
    } else { c._drift = 0; c._driftShown = 0; }
  } else { c._drift = 0; }
  // headlight spot
  updateHeadlight(c);
}

function updateHeliDrive(dt, c) {
  const pos = c.group.position;
  const prevX = pos.x, prevZ = pos.z, prevY = pos.y;
  const up = keys['KeyW'] || keys['ArrowUp'];
  const down = keys['KeyS'] || keys['ArrowDown'];
  const brake = keys['Space'];
  const boost = keys['ShiftLeft'] || keys['ShiftRight'];
  c.vertSpeed = lerp(c.vertSpeed || 0, up ? 11 : (down ? -8.5 : (brake ? -2.5 : 0)), clamp(dt * 3, 0, 1));
  if (up) c.speed = lerp(c.speed, (boost ? 34 : 24) * (1 + (c.upgrade || 0) * .1), clamp(dt * 1.2, 0, 1));
  else if (down) c.speed = lerp(c.speed, -7, clamp(dt * 1.5, 0, 1));
  else if (brake) c.speed = lerp(c.speed, 0, clamp(dt * 3, 0, 1));
  else c.speed = lerp(c.speed, 0, clamp(dt * .5, 0, 1));
  let steerIn = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) steerIn = 1;
  if (keys['KeyD'] || keys['ArrowRight']) steerIn = -1;
  if (joy.active && Math.abs(joy.x) > .15) steerIn = -joy.x;
  c.yaw += steerIn * 1.5 * dt;
  c.steerVis = lerp(c.steerVis || 0, steerIn * .4, clamp(dt * 8, 0, 1));
  pos.x = clamp(pos.x + Math.sin(c.yaw) * c.speed * dt, -240, 380);
  pos.z = clamp(pos.z + Math.cos(c.yaw) * c.speed * dt, -230, 230);
  pos.y = clamp(pos.y + c.vertSpeed * dt, .18, 105);
  // building collision while low (height-aware: fly over low buildings)
  {
    let struck = false;
    for (const b of colliders) {
      if (pos.y > b.h + 2.2) continue;
      if (Math.abs(pos.x - b.x) < b.hw + 1.8 && Math.abs(pos.z - b.z) < b.hd + 1.8) { struck = true; break; }
    }
    if (struck) {
      pos.x = prevX; pos.z = prevZ;
      if (Math.abs(c.speed) > 6 || c.vertSpeed < -3) {
        damageCar(c, 12); c.speed *= .3; c.vertSpeed = Math.abs(c.vertSpeed) * .4 + 2;
        sfxCrash(); camShake = Math.min(camShake + .3, .55); damagePlayer(6);
        toast('💥 Rotor strike! Pull up!', 'bad');
      }
    }
  }
  if (pos.y <= .2) { // touchdown
    if (brake && c.vertSpeed < -4) { damageCar(c, 8); }
    c.vertSpeed = 0;
    if (Math.abs(c.speed) > 10) { damageCar(c, 6); c.speed *= .5; }
  }
  if (prevY > .3 && pos.y <= .35 && Math.abs(c.speed) < 3) { /* landed softly */ }
  c.group.rotation.y = c.yaw;
  c.group.rotation.x = lerp(c.group.rotation.x, clamp(c.speed * .011, -.08, .4), clamp(dt * 3, 0, 1));
  c.group.rotation.z = lerp(c.group.rotation.z, -steerIn * .14, clamp(dt * 3, 0, 1));
  if (c.rotor) c.rotor.rotation.y += dt * 28;
  if (c.tailRotor) c.tailRotor.rotation.x += dt * 30;
  if (Math.abs(c.speed) > 4 && !camDragging) cam.yaw = angLerp(cam.yaw, c.yaw + Math.PI, clamp(dt * 1.3, 0, 1));
  cam.dist = lerp(cam.dist, 16, dt * 2);
  cam.fov = lerp(cam.fov, boost ? 72 : 62, dt * 3);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  $('speedo').classList.remove('hidden');
  $('speed-num').textContent = Math.round(Math.abs(c.speed) * 3.6) + (c.kind === 'car' ? ` •⚡${Math.floor(G.nitro)}%` : '');
  headSpot.intensity = 0;
  if (c.health <= 0 && G.fireTimer !== null) {
    G.fireTimer -= dt;
    if (G.fireTimer <= 0) { G.fireTimer = null; endGame('wasted'); }
  }
  if (c.health <= 0) { // engine failure — autorotate down!
    c.vertSpeed = lerp(c.vertSpeed, -13, dt * 2);
    pos.y += c.vertSpeed * dt * 0; // (vertical already applied above; extra sink feel)
    if (!c.deadToasted) { c.deadToasted = true; toast('🔥 ENGINE FAILURE — autorotate down gently!', 'bad'); }
  }
}
function updateCompanion(dt) {
  const inc = getInactiveChar(); if (!inc || !inc.group) return;
  const grp = inc.group;
  if (drive.car) {
    grp.visible = false;
    const c = drive.car, cp = c.group.position;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    grp.position.set(cp.x + rx * .62 - fx * .3, cp.y, cp.z + rz * .62 - fz * .3);
    grp.rotation.set(0, c.yaw, 0); inc.yaw = c.yaw;
    return;
  }
  grp.visible = true;
  const tp = player.group.position;
  const dx = tp.x - grp.position.x, dz = tp.z - grp.position.z;
  const d = Math.hypot(dx, dz);
  const groundYAt = (x, z) => islandAt(x, z) ? .55 : (isOcean(x, z) ? -1.02 + Math.sin(performance.now() * .004) * .09 : 0);
  if (d > 95) {
    grp.position.set(tp.x - 3, groundYAt(tp.x, tp.z), tp.z + 3);
    grp.rotation.set(0, player.yaw, 0); inc.yaw = player.yaw;
    return;
  }
  if (d > 2.6) {
    const spd = clamp(d * 1.1, 2.2, player.swimming ? 5 : 8.5);
    const desired = Math.atan2(dx, dz);
    inc.yaw = angLerp(inc.yaw, desired, clamp(dt * 8, 0, 1));
    grp.position.x += Math.sin(inc.yaw) * spd * dt;
    grp.position.z += Math.cos(inc.yaw) * spd * dt;
    collideCircleBuildings(grp.position, .75);
    grp.position.y = groundYAt(grp.position.x, grp.position.z);
    grp.rotation.set(0, inc.yaw, 0);
    inc.phase += dt * spd * 2.1;
    animatePerson(inc.parts, inc.phase, .7);
    if (isOcean(grp.position.x, grp.position.z)) {
      const p = Math.sin(performance.now() * .006 + 2);
      inc.parts.armL.rotation.x = p * 1.4 - .5; inc.parts.armR.rotation.x = -p * 1.4 - .5;
    }
  } else {
    grp.position.y = groundYAt(grp.position.x, grp.position.z);
    inc.yaw = angLerp(inc.yaw, player.yaw + Math.PI, clamp(dt * 3, 0, 1));
    grp.rotation.set(0, inc.yaw, 0);
    animatePerson(inc.parts, inc.phase += dt * 2, .04);
  }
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
      if (o === c || o.kind === 'heli') continue;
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
  const nightNow = G.hour >= 21.5 || G.hour < 5; // v3: Leonida sleeps at night
  for (const ped of peds) {
    if (ped.sleepy === undefined) ped.sleepy = Math.random() < .6;
    if (nightNow && ped.sleepy && ped.flee <= 0 && ped.fallen <= 0) continue;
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
    const rush = (G.hour >= 7 && G.hour < 9) || (G.hour >= 17 && G.hour < 19);
    let tx, tz, spd = ped.speed * (rush ? 1.3 : 1); // v3.1 Day 1: rush-hour hustle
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

/* ---------------- Weapons ---------------- */
const WEAPONS = [
  { id: 'fist',    name: 'Fists',         icon: '👊', range: 2.6,  damage: 6,  cone: .65, rate: 300,  gunScale: [0, 0, 0] },
  { id: 'pistol',  name: 'P9 Pistol',     icon: '🔫', range: 26,   damage: 13, cone: .2,  rate: 260,  gunScale: [1, 1, 1] },
  { id: 'smg',     name: 'Micro SMG',     icon: '💥', range: 30,   damage: 7,  cone: .26, rate: 115,  gunScale: [1.2, 1.4, 1.9] },
  { id: 'shotgun', name: 'Pump Shotgun',  icon: '🧨', range: 19,   damage: 34, cone: .34, rate: 720,  gunScale: [1.9, 1.9, 2.5] },
  { id: 'sniper',  name: 'Sniper Rifle',  icon: '🎯', range: 75,   damage: 55, cone: .07, rate: 950,  gunScale: [1, 1, 3.4] },
];
function currentWeapon() { return WEAPONS[G.weaponIdx] || WEAPONS[1]; }
function setWeapon(idx, silent = false) {
  if (idx < 0 || idx >= WEAPONS.length) return;
  const w = WEAPONS[idx];
  if (w.id !== 'fist' && !G.weaponsOwned[w.id]) { toast(`🔒 You don't own the ${w.name} — Ammu-Nation!`, 'warn'); return; }
  G.weaponIdx = idx;
  if (player.parts && player.parts.gun) {
    player.parts.gun.visible = w.id !== 'fist';
    player.parts.gun.scale.set(w.gunScale[0], w.gunScale[1], w.gunScale[2]);
  }
  if (!silent) { toast(`${w.icon} ${w.name}`); beep(760, .07, 'square', .09); }
}
function cycleWeapon(dir = 1) {
  let n = G.weaponIdx;
  for (let i = 0; i < WEAPONS.length; i++) {
    n = (n + dir + WEAPONS.length) % WEAPONS.length;
    const w = WEAPONS[n];
    if (w.id === 'fist' || G.weaponsOwned[w.id]) { setWeapon(n); return; }
  }
}
const effects = [];
function shoot() {
  if (drive.car || G.ended || G.paused || G.modalOpen || G.photoMode || player.swimming) return;
  const now = performance.now();
  if (now < (G.nextShotAt || 0)) return;
  const w = currentWeapon();
  const p = player.group.position;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  player.parts.armR.rotation.x = -1.5;
  // ---- fists: up-close punch ----
  if (w.id === 'fist') {
    G.nextShotAt = now + w.rate;
    noiseBurst(.07, .14, 700);
    let hitSomething = false;
    for (const ped of peds) {
      if (ped.fallen > 0) continue;
      const dx = ped.group.position.x - p.x, dz = ped.group.position.z - p.z;
      if (Math.hypot(dx, dz) < 2.5 && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < .7) {
        ped.fallen = 4; hitSomething = true;
        addCrime(1, 'Assault! 👊'); toast('👊 Knocked out cold!', 'warn');
      }
    }
    for (const c of allCars) {
      const dx = c.group.position.x - p.x, dz = c.group.position.z - p.z;
      if (Math.hypot(dx, dz) < 3.1 && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < .6) {
        damageCar(c, 3); hitSomething = true; beep(240, .12, 'square', .15);
        if (c.state === 'traffic') addCrime(1, 'Vandalism! 👊');
      }
    }
    if (!hitSomething) beep(300, .06, 'sine', .06);
    return;
  }
  // ---- firearms ----
  if ((G.ammo[w.id] || 0) <= 0) {
    G.nextShotAt = now + 300;
    beep(220, .1, 'square', .12);
    toast(`🚫 ${w.name} is OUT OF AMMO — visit Ammu-Nation!`, 'bad');
    return;
  }
  G.ammo[w.id]--;
  G.nextShotAt = now + w.rate;
  G.sinceCrime = 0;
  sfxShoot();
  if (w.id === 'sniper') noiseBurst(.25, .35, 900);
  if (w.id === 'shotgun') noiseBurst(.2, .35, 500);
  const from = new THREE.Vector3(p.x + fx * .5, 1.45, p.z + fz * .5);
  let hitPoint = new THREE.Vector3(p.x + fx * w.range, 1.3, p.z + fz * w.range);
  let bestD = w.range, hitPed = null, hitCar = null;
  for (const ped of peds) {
    if (ped.fallen > 0) continue;
    const dx = ped.group.position.x - p.x, dz = ped.group.position.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < bestD && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < w.cone) { bestD = d; hitPed = ped; hitCar = null; hitPoint = new THREE.Vector3(ped.group.position.x, 1.2, ped.group.position.z); }
  }
  for (const c of allCars) {
    if (c.state === 'inactive' || c.type === 'policeHeli') continue;
    const dx = c.group.position.x - p.x, dz = c.group.position.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < bestD && Math.abs(angDiff(Math.atan2(dx, dz), player.yaw)) < w.cone) { bestD = d; hitCar = c; hitPed = null; hitPoint = new THREE.Vector3(c.group.position.x, Math.max(c.group.position.y + .9, .9), c.group.position.z); }
  }
  const mkTracer = (to, col = 0xffe082) => {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .95 }));
    scene.add(line); effects.push({ obj: line, life: .09 });
  };
  mkTracer(hitPoint, w.id === 'sniper' ? 0x80d8ff : 0xffe082);
  if (w.id === 'shotgun') for (let i = 0; i < 4; i++) {
    const a = player.yaw + rand(-.16, .16);
    mkTracer(new THREE.Vector3(p.x + Math.sin(a) * w.range * rand(.6, 1), 1.2, p.z + Math.cos(a) * w.range * rand(.6, 1)));
  }
  const flash = new THREE.PointLight(0xffc400, w.id === 'sniper' ? 14 : 8, 10);
  flash.position.copy(from); scene.add(flash);
  effects.push({ obj: flash, life: .07 });
  camShake = Math.min(camShake + (w.id === 'shotgun' || w.id === 'sniper' ? .18 : .05), .5);
  if (hitPed) {
    hitPed.fallen = 6;
    addCrime(2, 'Shots fired! 🔫');
    for (const ped of peds) ped.flee = 2.5;
    toast('🚨 You shot a pedestrian!', 'bad');
  } else if (hitCar) {
    damageCar(hitCar, w.damage);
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
      else if (pk.type === 'nitro') { G.nitro = clamp(G.nitro + 60, 0, 100); toast('⚡ Nitro filled! (Shift = boost)'); beep(1040, .15, 'square', .1); }
      else { G.armor = clamp(G.armor + 50, 0, 100); toast('🛡️ Armor up!'); beep(520, .15, 'triangle', .12); }
    }
  }
}


/* ============================================================
   V2 EXPANSION — achievements, hidden packages, shops, phone,
   robberies, taxi fares, photo mode, businesses & save games
   ============================================================ */
const ACH_DEFS = {
  carjack: ['🚗 Grand Theft Auto', 'Carjacked your first ride'],
  stunt: ['🛬 Stunt Legend', 'Landed a big-air stunt jump'],
  race: ['🏆 Street King', 'Won the Leonida street race'],
  escape: ['😎 Clean Getaway', 'Lost a 3+ star police chase'],
  rich: ['💰 Leonida Rich', 'Reached $10,000'],
  packages10: ['📦 Treasure Hunter', 'Found 10 hidden packages'],
  packages30: ['👑 Package King', 'Found all 30 hidden packages'],
  island: ['🏝️ Island Hopper', 'Reached an island treasure package'],
  property: ['🏠 Property Mogul', 'Bought your first business'],
  robbery: ['🏪 Stick-Up Artist', 'Finished a store robbery'],
  heli: ['🚁 Sky King', 'Took flight in a Maverick'],
  swim: ['🏊 Ocean Explorer', 'Went swimming in Leonida Sound'],
  drift: ['🌀 Drift King', 'Banked a 600+ point drift'],
};
const phoneMessages = [
  { from: 'Malik 🤙', text: 'Yo partner — work keeps coming. Check the pink markers. And stay outta trouble… or don\'t.' },
  { from: 'Ricky 🔧', text: 'Pay \'n Spray west side does custom paint + upgrades now. Worth a visit.' },
  { from: 'Leonida PD', text: 'Reminder: the LSPD is hiring helicopter pilots. Apply never. — dispatch' },
];
function pushMessage(from, text) {
  phoneMessages.unshift({ from, text });
  if (phoneMessages.length > 30) phoneMessages.pop();
  if (!$('phone-modal').classList.contains('hidden')) renderPhone();
}
function unlock(id) {
  if (G.achievements.includes(id)) return;
  G.achievements.push(id);
  const d = ACH_DEFS[id]; if (!d) return;
  banner('🏆 ' + d[0], '#ffd54f');
  toast(`${d[0]} — ${d[1]}`, 'pink');
  pushMessage('🏆 Achievements', `${d[0]} unlocked!`);
  beep(880, .15, 'triangle', .13); beep(1174, .25, 'triangle', .12, .1);
}
function spend(n) {
  if (G.money < n) { toast(`💸 Not enough cash — need ${fmt$(n)}`, 'bad'); beep(200, .15, 'square', .12); return false; }
  G.money -= n; return true;
}

/* ----- hidden packages (30) ----- */
let _seed = 987654321;
function srand() { _seed = ((_seed * 1664525) + 1013904223) >>> 0; return _seed / 4294967296; }
const packages = [];
{
  const spots = [];
  for (let i = 0; i < 28; i++) {
    const rx = ROADS[Math.floor(srand() * ROADS.length)];
    const rz = ROADS[Math.floor(srand() * ROADS.length)];
    spots.push({ x: rx + (srand() < .5 ? -4.2 : 4.2), z: rz + (srand() < .5 ? -4.2 : 4.2) });
  }
  spots.push({ x: ISLANDS[0].x + 5, z: ISLANDS[0].z - 7, island: true });
  spots.push({ x: ISLANDS[1].x - 6, z: ISLANDS[1].z + 4, island: true });
  spots.forEach((sp, idx) => {
    const grp = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, .85, .85),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32, emissive: 0x69f0ae, emissiveIntensity: .55, roughness: .5 }));
    box.castShadow = true; grp.add(box);
    const glowdot = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb9ffd9 }));
    glowdot.position.y = .75; grp.add(glowdot);
    const spr = textSprite('📦', { scale: [3.2, 1.3], fg: '#69f0ae', bg: 'rgba(0,45,25,.5)' });
    spr.position.y = 1.9; grp.add(spr);
    grp.position.set(sp.x, sp.island ? 1.3 : .95, sp.z);
    scene.add(grp);
    packages.push({ id: idx, grp, x: sp.x, z: sp.z, island: !!sp.island, active: true, phase: rand(0, 6) });
  });
}
function updatePackages(dt) {
  const pp = playerPos();
  for (const pk of packages) {
    if (!pk.active) continue;
    pk.grp.rotation.y += dt * 1.6;
    pk.grp.position.y = (pk.island ? 1.3 : .95) + Math.sin(performance.now() * .003 + pk.phase) * .16;
    if (Math.hypot(pp.x - pk.x, pp.z - pk.z) < 2.3) {
      pk.active = false; pk.grp.visible = false;
      if (!G.collectedPackages.includes(pk.id)) G.collectedPackages.push(pk.id);
      G.stats.packages++;
      addMoney(100, `📦 Hidden package ${G.stats.packages}/30`);
      if (pk.island) unlock('island');
      if (G.stats.packages === 10) unlock('packages10');
      if (G.stats.packages >= 30) unlock('packages30');
      beep(1180, .18, 'sine', .12);
    }
  }
}

/* ----- interactables: shops, properties, robberies, taxi rank ----- */
const interactables = [
  { id: 'gun', name: 'Ammu-Nation', label: '🔫 Ammu-Nation', type: 'gun', x: 57, z: -141, color: 0x90a4ae },
  { id: 'clothes', name: 'Canvas & Co. Clothing', label: '👗 Canvas & Co.', type: 'clothes', x: -143, z: 57, color: 0xff2e88 },
  { id: 'food', name: 'Burger Shot', label: '🍔 Burger Shot', type: 'food', x: 143, z: 57, color: 0xff7043 },
  { id: 'spray', name: "Pay 'n Spray Customs", label: "🎨 Customs 'n Spray", type: 'customs', x: GARAGE.x, z: GARAGE.z, color: 0xffd54f, veh: true },
  { id: 'prop_motel', name: 'Beach Motel', label: '🏨 Beach Motel $4k', type: 'property', propKey: 'motel', price: 4000, income: .9, x: 151, z: -96, color: 0xffeb3b },
  { id: 'prop_garage', name: 'Downtown Garage', label: '🏢 Downtown Garage $7.5k', type: 'property', propKey: 'garage', price: 7500, income: 1.6, x: -57, z: 57, color: 0x42a5f5 },
  { id: 'prop_wh', name: 'Port Warehouse', label: '🏭 Port Warehouse $12k', type: 'property', propKey: 'warehouse', price: 12000, income: 2.6, x: -151, z: -151, color: 0xffab91 },
  { id: 'rob1', name: '24/7 Store — Ocean Dr', label: '🏪 24/7 Store', type: 'robbery', x: 57, z: 57, color: 0x69f0ae },
  { id: 'rob2', name: '24/7 Store — Downtown', label: '🏪 24/7 Store', type: 'robbery', x: -57, z: -107, color: 0x69f0ae },
  { id: 'rob3', name: '24/7 Store — Portside', label: '🏪 24/7 Store', type: 'robbery', x: -107, z: 57, color: 0x69f0ae },
  { id: 'taxi', name: 'Taxi Rank', label: '🚕 Taxi Rank', type: 'taxi', x: 153, z: 50, color: 0xffd600 },
];
const shopClerks = [];
for (const it of interactables) {
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, .16, 24), std(it.color, .7));
  ring.position.set(it.x, .22, it.z); ring.receiveShadow = true; scene.add(ring);
  const spr = textSprite(it.label, { size: 36, scale: [11.5, 2.3], bg: 'rgba(10,6,26,.66)' });
  spr.position.set(it.x, 6, it.z); scene.add(spr);
  if (it.type === 'robbery') {
    const clerk = buildPerson({ skin: 0xc68642, shirt: 0xffffff, pants: 0x37474f, hair: 0x111111, cap: 0x69f0ae });
    clerk.group.position.set(it.x + 4.2, .1, it.z + 3.4);
    clerk.group.rotation.y = Math.atan2(it.x - (it.x + 4.2), it.z - (it.z + 3.4));
    scene.add(clerk.group);
    shopClerks.push({ parts: clerk, group: clerk.group, itId: it.id });
  }
}
const taxiPassenger = buildPerson({ skin: 0xf1c27d, shirt: 0xffeb3b, pants: 0x6d4c2f, hair: 0x3e2723, female: true });
taxiPassenger.group.visible = false;
scene.add(taxiPassenger.group);

function nearestInteractable() {
  const pp = playerPos();
  if (pp.y > 6) return null;
  let best = null, bd = 6.2;
  for (const it of interactables) {
    if (it.veh && !drive.car) continue;
    if (it.type === 'customs' && !drive.car) continue;
    if (!it.veh && drive.car && it.type !== 'property') continue;
    const d = Math.hypot(pp.x - it.x, pp.z - it.z);
    if (d < bd) { bd = d; best = it; }
  }
  return best;
}

/* ----- generic shop panel ----- */
let currentShopDef = null;
function closeShop() {
  $('shop-modal').classList.add('hidden');
  if (!G.photoMode && $('phone-modal').classList.contains('hidden')) G.modalOpen = false;
  currentShopDef = null;
}
function renderShop() {
  if (!currentShopDef) return;
  $('shop-title').textContent = currentShopDef.title;
  $('shop-sub').textContent = currentShopDef.sub || '';
  $('shop-money').textContent = fmt$(G.money);
  const box = $('shop-items'); box.innerHTML = '';
  for (const item of currentShopDef.build()) {
    const btn = document.createElement('button');
    btn.className = 'shop-item';
    const owned = !!item.owned;
    const afford = !item.owned && item.price > 0 && G.money < item.price;
    btn.disabled = owned || afford || !!item.disabled;
    btn.innerHTML = `<span><span class="si-name">${item.name}</span><div class="si-desc">${item.desc || ''}</div></span>` +
      `<span class="si-price ${owned ? 'owned' : ''}">${owned ? '✓ OWNED' : (item.price ? fmt$(item.price) : 'FREE')}</span>`;
    btn.addEventListener('click', () => {
      if (item.price && item.price > 0 && !spend(item.price)) return;
      if (item.action) item.action();
      renderShop();
    });
    box.appendChild(btn);
  }
}
function openShop(def) {
  closePhone(true);
  currentShopDef = def;
  $('shop-modal').classList.remove('hidden');
  G.modalOpen = true;
  renderShop();
  beep(980, .08, 'square', .08);
}
$('shop-close').addEventListener('click', () => closeShop());

function gunShopDef() {
  return {
    title: '🔫 AMMU-NATION', sub: 'Leonida\'s friendliest gun store. Cash only, no questions. Keys 1–5 / Q switch weapons.',
    build() {
      const items = [];
      const buyW = (wid, price, ammoAmt, blurb) => {
        const w = WEAPONS.find(x => x.id === wid);
        const owned = !!G.weaponsOwned[wid];
        items.push({
          name: `${w.icon} ${w.name}`, desc: owned ? `Ammo: ${G.ammo[wid] || 0} — ${blurb}` : blurb,
          price: owned ? 0 : price, owned,
          action() {
            if (!owned) { G.weaponsOwned[wid] = true; G.ammo[wid] = (G.ammo[wid] || 0) + ammoAmt; setWeapon(WEAPONS.indexOf(w)); toast(`🔫 ${w.name} acquired!`); }
            else { G.ammo[wid] += ammoAmt; toast(`🔫 +${ammoAmt} ${w.name} ammo`); }
            sfxCash();
          },
        });
      };
      buyW('smg', 1200, 240, 'Rapid-fire shredder. $150 refill packs in the shop below.');
      buyW('shotgun', 1800, 48, 'Door-remover. Five pellets of diplomacy.');
      buyW('sniper', 3500, 20, 'One shot, one phone call from God.');
      items.push({
        name: '🪖 Ammo Restock (all)', desc: 'Pistol +120 • SMG +240 • Shotgun +48 • Sniper +20',
        price: 300, action() { G.ammo.pistol += 120; G.ammo.smg += 240; G.ammo.shotgun += 48; G.ammo.sniper += 20; toast('🔫 Ammo topped up!'); },
      });
      items.push({
        name: '🛡️ Body Armor', desc: 'Full armor vest (+100)', price: 500,
        action() { G.armor = 100; toast('🛡️ Armor fitted!'); },
      });
      return items;
    },
  };
}
const OUTFITS = [
  { shirt: 0xff2e88, pants: 0xffffff, cap: 0xffeb3b, label: '🌅 Vice Sunset', price: 250 },
  { shirt: 0x111111, pants: 0x111111, cap: 0xff1744, label: '🕶️ Midnight Leonida', price: 400 },
  { shirt: 0x00c853, pants: 0x1e5631, cap: 0xffffff, label: '🌴 Cayo Green', price: 300 },
  { shirt: 0xffeb3b, pants: 0x1565c0, cap: 0x00bcd4, label: '🏖️ Beach Bum', price: 200 },
];
function applyOutfit(o) {
  for (const k in chars) {
    const pt = chars[k].parts;
    pt.shirtMat.color.setHex(o.shirt); pt.pantsMat.color.setHex(o.pants);
    if (pt.capMat) pt.capMat.color.setHex(o.cap);
  }
}
function clothesShopDef() {
  return {
    title: '👗 CANVAS & CO.', sub: 'Outfits apply to BOTH Lucia & Jason. TAB switches character — dress the whole crew.',
    build() {
      const items = OUTFITS.map(o => ({
        name: o.label, desc: 'Full outfit: top + pants + cap', price: o.price,
        action() { applyOutfit(o); toast(`👗 ${o.label} fitted! Looking sharp.`); beep(990, .15, 'sine', .1); },
      }));
      items.push({
        name: '↺ Classic Looks (FREE)', desc: 'Lucia teal/pink • Jason white/blue',
        price: 0, action() {
          chars.lucia.parts.shirtMat.color.setHex(0x00bfa5); chars.lucia.parts.pantsMat.color.setHex(0x1c2e4a);
          if (chars.lucia.parts.capMat) chars.lucia.parts.capMat.color.setHex(0xff2e88);
          chars.jason.parts.shirtMat.color.setHex(0xf5f5f5); chars.jason.parts.pantsMat.color.setHex(0x263238);
          if (chars.jason.parts.capMat) chars.jason.parts.capMat.color.setHex(0x1565c0);
          toast('👗 Classics restored.');
        },
      });
      return items;
    },
  };
}
function foodShopDef() {
  return {
    title: '🍔 BURGER SHOT', sub: 'Home of the Heart-Stopper Triple. The smell alone heals 20 HP.',
    build() {
      return [
        { name: '🍔 Heart-Stopper Burger', desc: '+40 health', price: 25, action() { G.health = clamp(G.health + 40, 0, 100); toast('🍔 Burp. +40 HP'); beep(660, .12, 'sine', .1); } },
        { name: '🥤 Energy Drink XXL', desc: '+15 health, pure Leonida sugar', price: 15, action() { G.health = clamp(G.health + 15, 0, 100); toast('🥤 ZOOM. +15 HP'); } },
        { name: '🩹 Medkit', desc: 'Full health restore', price: 80, action() { G.health = 100; toast('🩹 Patch-up complete!'); } },
        { name: '🦺 Security Vest', desc: '+60 armor', price: 300, action() { G.armor = clamp(G.armor + 60, 0, 100); toast('🦺 Vest zipped up.'); } },
      ];
    },
  };
}
function customsShopDef() {
  return {
    title: "🎨 PAY 'N SPRAY CUSTOMS", sub: 'Bring the ride. We make it fast, loud and legally ambiguous.',
    build() {
      const c = drive.car;
      if (!c) return [{ name: '🚗 Bring a vehicle first!', desc: 'Customs works on the car you\'re driving.', price: 0, disabled: true }];
      const items = [];
      items.push({
        name: '🔧 Full Repair', desc: `Vehicle health ${Math.round(c.health)}% → 100%`, price: 200,
        action() { c.health = 100; c.smokeMat.opacity = 0; if (G.fireTimer !== null && c === drive.car) G.fireTimer = null; toast('🔧 Good as new!'); },
      });
      const paints = [[0xff2e88, 'Vice Pink'], [0x00e5ff, 'Ocean Cyan'], [0xffeb3b, 'Taxi Yellow'], [0x69f0ae, 'Cayo Green'], [0xb388ff, 'Neon Purple'], [0x111111, 'Midnight Black']];
      for (const [hex, label] of paints) items.push({
        name: `🎨 Respray — ${label}`, desc: 'Full repaint', price: 250,
        action() { if (c.bodyMat) c.bodyMat.color.setHex(hex); toast(`🎨 Resprayed ${label}!`); beep(1200, .15, 'sine', .1); },
      });
      items.push({
        name: '✨ Neon Underglow Kit', desc: c.neonInstalled ? 'Already installed — glow max!' : 'Pink LED underglow, Leonida certified', price: 500,
        owned: !!c.neonInstalled,
        action() { c.neonInstalled = true; c.glowMat.color.setHex(0xff2e88); c.glowMat.opacity = .9; toast('✨ Neon installed!'); },
      });
      const lvl = c.upgrade || 0;
      items.push({
        name: `🏎️ Engine Upgrade Lv.${lvl + 1}`, desc: lvl >= 3 ? 'Maxed out!' : '+15% top speed & acceleration', price: 1000 * (lvl + 1),
        owned: lvl >= 3, disabled: lvl >= 3,
        action() { c.upgrade = lvl + 1; toast(`🏎️ Engine Lv.${c.upgrade} installed!`); },
      });
      // --- v3 garage storage ---
      if (c.kind === 'car') {
        items.push({
          name: '🏠 Store in Garage', desc: `Park this ${c.name} in your Pay 'n Spray garage (${G.garage.length}/4)`,
          price: 0, owned: G.garage.length >= 4, disabled: G.garage.length >= 4,
          action() {
            G.garage.push({ type: c.type, color: c.bodyMat.color.getHex(), upgrade: c.upgrade || 0, neon: !!c.neonInstalled });
            exitCarSilent();
            scene.remove(c.group);
            const idx = allCars.indexOf(c);
            if (idx >= 0) allCars.splice(idx, 1);
            if (c === stolenCar) stolenCar = null;
            if (c === missionVan) missionVan = null;
            toast(`🏠 ${c.name} tucked away in the garage!`);
            closeShop();
          },
        });
      }
      G.garage.forEach((g, gi) => {
        const specName = (CAR_SPECS[g.type] || {}).name || g.type;
        items.push({
          name: `🚙 Retrieve ${specName}`, desc: `Spawn it outside the garage — $100 delivery`, price: 100,
          action() {
            const slots = [[-158, 108], [-158, 128], [-178, 108], [-178, 128]];
            const [sx, sz] = slots[gi % slots.length];
            const nc = addCar(g.type, g.color, sx, sz, rand(-.4, .4));
            nc.upgrade = g.upgrade || 0;
            if (g.neon && nc.glowMat) { nc.neonInstalled = true; nc.glowMat.color.setHex(0xff2e88); nc.glowMat.opacity = .9; }
            G.garage.splice(gi, 1);
            toast(`🚙 ${specName} delivered outside!`);
            sfxJingle();
            renderShop();
          },
        });
      });
      return items;
    },
  };
}
function propertyShopDef(it) {
  const owned = !!G.ownedProperties[it.propKey];
  return {
    title: `🏠 ${it.name.toUpperCase()}`,
    sub: owned ? 'Your business runs itself and earns passive income. Collect cash here or via the phone 📱.'
               : 'Buy this business to earn passive income over time. Leonida real estate, baby!',
    build() {
      if (!owned) return [{
        name: `🔑 Buy ${it.name}`, desc: `Passive income ≈ $${Math.round(it.income * 60)}/min while you play`,
        price: it.price,
        action() {
          G.ownedProperties[it.propKey] = true; unlock('property');
          pushMessage('🏦 Leonida Bank', `Congratulations! ${it.name} is yours. Income is ticking in.`);
          toast(`🏠 ${it.name} purchased!`); sfxJingle();
        },
      }];
      return [
        { name: `💰 Collect Income — $${Math.floor(G.pendingIncome)}`, desc: 'Cash from the register', price: 0, disabled: G.pendingIncome < 1,
          action() { const amt = Math.floor(G.pendingIncome); G.pendingIncome -= amt; addMoney(amt, '🏠 Business income'); } },
        { name: '🛏️ Sleep Until Sunrise', desc: 'Rest at your property: time → 07:00, health full', price: 0,
          action() { G.hour = 7; G.health = 100; toast('🛏️ Rested. A brand-new Leonida morning!'); } },
        { name: '💸 Sell Property (70%)', desc: `Refund ${fmt$(it.price * .7)}`, price: 0,
          action() { delete G.ownedProperties[it.propKey]; addMoney(Math.round(it.price * .7), '🏠 Property sold'); } },
      ];
    },
  };
}
function robberyShopDef(it) {
  return {
    title: `🏪 ${it.name.toUpperCase()}`, sub: 'The clerk has a register full of cash and exactly zero good options. Hold position inside the ring to fill the bag. Cops WILL come.',
    build() {
      return [{
        name: '🔫 Stick Up The Register!', desc: 'Stay in the ring ~8s. Bigger haul = more ⭐', price: 0,
        action() { startRobbery(it); },
      }];
    },
  };
}
function taxiShopDef() {
  return {
    title: '🚕 TAXI RANK', sub: 'Honest work for honest hustlers. Drive a passenger across town before their patience (and the timer) runs out.',
    build() {
      return [{
        name: '🚕 Start Fare Job', desc: 'Pick up the passenger (yellow marker), deliver fast for cash', price: 0,
        action() { startTaxiJob(); },
      }];
    },
  };
}
function openInteractable(it) {
  if (!it) return;
  if (G.robbery && it.type === 'robbery') { toast('🏪 Already robbing a store!', 'warn'); return; }
  switch (it.type) {
    case 'gun': openShop(gunShopDef()); break;
    case 'clothes': openShop(clothesShopDef()); break;
    case 'food': openShop(foodShopDef()); break;
    case 'customs': openShop(customsShopDef()); break;
    case 'property': openShop(propertyShopDef(it)); break;
    case 'robbery': openShop(robberyShopDef(it)); break;
    case 'taxi': openShop(taxiShopDef()); break;
  }
}
function startRobbery(it) {
  closeShop();
  G.robbery = { it, cash: 0, goal: randi(800, 1250), tick: 0 };
  addCrime(1, 'Store robbery in progress! 🏪');
  say('🏪 CLERK: "Okay okay! Take the cash — just don\'t hurt anyone!" Stay in the ring…', 4200);
  beep(220, .4, 'sawtooth', .14);
}
function startTaxiJob() {
  closeShop();
  if (G.activity && G.activity.type === 'taxi') { toast('🚕 Finish the current fare first!', 'warn'); return; }
  const pickup = randomRoadPoint();
  taxiPassenger.group.position.set(pickup.x, .1, pickup.z);
  taxiPassenger.group.rotation.y = rand(0, 6.28);
  taxiPassenger.group.visible = true;
  G.activity = { type: 'taxi', phase: 'pickup', target: pickup };
  say('🚕 A fare is waiting — drive to the orange marker on your minimap and pick them up. Fares love taxis, but any car works.', 5500);
  toast('🚕 Taxi job started!', 'pink');
}

/* ----- phone ----- */
function phoneClockText() {
  const hh = Math.floor(G.hour), mm = Math.floor((G.hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
function renderPhone() {
  const ac = getActiveChar();
  $('phone-name').textContent = ac.name + (ac.key === 'lucia' ? ' Caminos' : ' Duval');
  $('phone-clock').textContent = phoneClockText();
  $('phone-messages').innerHTML = phoneMessages.map(m => `<div class="phone-msg"><b>${m.from}</b><br>${m.text}</div>`).join('');
  const props = Object.keys(G.ownedProperties).length;
  $('phone-stats').innerHTML =
    `📦 Hidden packages <b>${G.stats.packages}/30</b><br>` +
    `🏪 Store robberies <b>${G.stats.robberies}</b><br>` +
    `🏁 Races won <b>${G.stats.racesWon}</b><br>` +
    `🛬 Stunt landings <b>${G.stats.stunts}</b><br>` +
    `🚗 Cars carjacked <b>${G.stats.carjacks}</b><br>` +
    `🏠 Businesses owned <b>${props}</b><br>` +
    `🏆 Achievements <b>${G.achievements.length}/${Object.keys(ACH_DEFS).length}</b><br>` +
    `⭐ Score <b>${G.score}</b> (best ${G.bestScore})<br>` +
    `⚡ Nitro <b>${Math.floor(G.nitro)}%</b> • 🚙 Garage <b>${G.garage.length}/4</b><br>` +
    (ac.key === 'lucia' ? '👩 Active perk: <b>Lucia — +10% cash</b>' : '👨 Active perk: <b>Jason — −15% damage</b>');
  // v3 leaderboard: local top runs + optional Supabase cloud board
  const lb = localScores();
  if (lb.length) {
    let html = '<br>🏆 <b>Top runs (local)</b><br>';
    lb.slice(0, 5).forEach((e, i) => { html += `${i + 1}. ⭐ ${e.score} — ${fmt$(e.money)} • 📦 ${e.packages} <i>(${e.date})</i><br>`; });
    $('phone-stats').innerHTML += html;
  }
  if (CLOUD.url && CLOUD.anonKey) {
    fetch(CLOUD.url.replace(/\/$/, '') + '/rest/v1/gc6_scores?select=player_name,score,money&order=score.desc&limit=5', {
      headers: { apikey: CLOUD.anonKey, Authorization: 'Bearer ' + CLOUD.anonKey },
    }).then(r => r.json()).then(rows => {
      if (!Array.isArray(rows) || $('phone-modal').classList.contains('hidden')) return;
      let html = '<br>☁️ <b>Cloud leaderboard</b><br>';
      rows.forEach((e, i) => { html += `${i + 1}. ${String(e.player_name || '').replace(/[<>&"]/g, '')} — ⭐ ${e.score} • ${fmt$(e.money)}<br>`; });
      $('phone-stats').innerHTML += html;
    }).catch(() => {});
  }
  const bst = $('phone-bribe').querySelector('span');
  bst.textContent = G.wanted > 0 ? `Bribe $${600 * G.wanted} ⭐×${G.wanted}` : 'Bribe cop';
  $('phone-income').querySelector('span').textContent = `Collect $${Math.floor(G.pendingIncome)}`;
}
function closePhone(silent = false) {
  $('phone-modal').classList.add('hidden');
  if (!currentShopDef && !G.photoMode) G.modalOpen = false;
}
function togglePhone(force) {
  const el = $('phone-modal');
  const open = force !== undefined ? force : el.classList.contains('hidden');
  if (open) {
    closeShop();
    $('mod-menu').classList.remove('open');
    el.classList.remove('hidden');
    G.modalOpen = true;
    renderPhone();
    beep(900, .08, 'sine', .1);
  } else closePhone();
}
$('phone-close').addEventListener('click', () => closePhone());
$('phone-open-btn').addEventListener('click', () => togglePhone());
function phoneSpawnPoint() {
  const pp = playerPos();
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  const tst = { x: pp.x + fx * 9, z: pp.z + fz * 9 };
  collideCircleBuildings(tst, 2);
  return { x: tst.x, z: tst.z, fx, fz };
}
$('phone-taxi').addEventListener('click', () => {
  if (!spend(60)) return;
  const sp = phoneSpawnPoint();
  addCar('taxi', 0xffd600, sp.x, sp.z, Math.atan2(sp.fx, sp.fz));
  pushMessage('🚕 Leonida Cabs', 'Your cab is outside. Be quick about it.');
  toast('🚕 Taxi delivered!');
  closePhone(); beep(700, .2, 'square', .1);
});
$('phone-bribe').addEventListener('click', () => {
  if (G.wanted <= 0) { toast('🤝 The cops are already ignoring you.'); return; }
  const cost = 600 * G.wanted;
  if (!spend(cost)) return;
  G.wanted = 0; G.bust = 0; G.sinceCrime = 99;
  pushMessage('🤝 Officer?', 'Pleasure doing business with you. I saw nothing.');
  toast('🤝 Bribe paid. Record… adjusted.');
  renderPhone(); sfxJingle();
});
$('phone-comet').addEventListener('click', () => {
  if (!spend(750)) return;
  const sp = phoneSpawnPoint();
  const c = addCar(choice(['comet', 'banshee']), choice([0xff2e88, 0x00e5ff, 0xffeb3b]), sp.x, sp.z, Math.atan2(sp.fx, sp.fz));
  c.glowMat.opacity = G.neon ? .85 : 0;
  pushMessage('Ricky 🔧', 'Sent you something with an engine. Enjoy, don\'t ask where it came from.');
  toast(`🏎️ ${c.name} delivered!`);
  closePhone();
});
$('phone-heli').addEventListener('click', () => {
  if (!spend(1000)) return;
  const sp = phoneSpawnPoint();
  spawnHeliNear(sp.x, sp.z, Math.atan2(sp.fx, sp.fz), '🚁 Maverick delivered — mind the rotor wash!');
  pushMessage('🚁 Maverick Tours', 'Your helicopter has landed nearby. Fly safe-ish.');
  closePhone();
});
$('phone-income').addEventListener('click', () => {
  const amt = Math.floor(G.pendingIncome);
  if (amt < 1) { toast('🏠 No income yet — buy a business (gold pads) or wait a bit.'); return; }
  G.pendingIncome -= amt;
  addMoney(amt, '🏠 Business income collected');
  renderPhone();
});
$('phone-save').addEventListener('click', () => { saveGame(true); renderPhone(); });

/* ----- photo mode ----- */
function togglePhoto(force) {
  if (!G.started) return;
  const on = force !== undefined ? force : !G.photoMode;
  G.photoMode = on;
  $('hud').classList.toggle('hidden', on);
  $('photo-bar').classList.toggle('hidden', !on);
  if (on) {
    closeShop(); closePhone(true);
    $('mod-menu').classList.remove('open');
    $('mobile-controls').classList.add('hidden');
    toast('📸 Photo mode — drag to orbit, wheel to zoom, C to exit');
  } else {
    if (!currentShopDef && $('phone-modal').classList.contains('hidden')) G.modalOpen = false;
    if (isTouch) $('mobile-controls').classList.remove('hidden');
  }
  beep(on ? 1200 : 700, .08, 'sine', .09);
}
$('photo-exit').addEventListener('click', () => togglePhoto(false));
$('photo-shot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = 'grand-city-vi-photo.png';
  a.href = renderer.domElement.toDataURL('image/png');
  a.click();
  toast('📸 Screenshot saved!');
  beep(1400, .1, 'sine', .12);
});

/* ----- save / load ----- */
const SAVE_KEY = 'grandcityvi_save_v2';
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function saveGame(show = true) {
  if (!G.started) return false;
  const outfits = {};
  for (const k in chars) {
    const pt = chars[k].parts;
    outfits[k] = {
      shirt: pt.shirtMat.color.getHex(), pants: pt.pantsMat.color.getHex(),
      cap: pt.capMat ? pt.capMat.color.getHex() : null,
    };
  }
  const data = {
    v: 2, money: G.money, health: G.health, armor: G.armor, hour: G.hour,
    missionIdx: G.missionIdx, freeReward: G.freeReward, freeTarget: G.freeTarget, talked: G.talked,
    weaponIdx: G.weaponIdx, weaponsOwned: G.weaponsOwned, ammo: G.ammo,
    stats: G.stats, achievements: G.achievements, ownedProperties: G.ownedProperties,
    pendingIncome: G.pendingIncome, collectedPackages: G.collectedPackages,
    score: G.score, bestScore: G.bestScore, nitro: Math.round(G.nitro), garage: G.garage, v3Story: true,
    activeKey: player.activeKey,
    playerPos: { x: +player.group.position.x.toFixed(1), z: +player.group.position.z.toFixed(1) },
    outfits,
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (show) { toast('💾 Game saved!'); beep(880, .15, 'sine', .1); }
    return true;
  } catch (e) { if (show) toast('💾 Save failed (storage blocked)', 'bad'); return false; }
}
function loadSaveData(d) {
  if (!d) return;
  G.money = d.money ?? 2500; G.health = d.health ?? 100; G.armor = d.armor ?? 40;
  G.hour = d.hour ?? 17.66; G.missionIdx = d.missionIdx ?? 0;
  if (!d.v3Story && G.missionIdx >= 5) G.missionIdx = 9; // v2 free-roam save -> v3 free roam
  G.score = d.score ?? 0; G.bestScore = d.bestScore ?? 0; G.nitro = d.nitro ?? 50;
  G.garage = d.garage || []; G.hotStage = 0; G.bizStops = null; G.missionTimer = 0; G.rivalIdx = 0;
  G.freeReward = d.freeReward ?? 500; G.freeTarget = d.freeTarget || null; G.talked = !!d.talked;
  if (G.missionIdx === 0) G.talked = false; // dialogue timers don't survive reload — let Malik re-brief you
  G.weaponsOwned = Object.assign({ pistol: true }, d.weaponsOwned || {});
  G.ammo = Object.assign({ pistol: 180, smg: 0, shotgun: 0, sniper: 0 }, d.ammo || {});
  G.stats = Object.assign({ packages: 0, robberies: 0, racesWon: 0, stunts: 0, carjacks: 0 }, d.stats || {});
  G.achievements = d.achievements || [];
  G.ownedProperties = d.ownedProperties || {};
  G.pendingIncome = d.pendingIncome || 0;
  G.collectedPackages = d.collectedPackages || [];
  // outfit
  if (d.outfits) for (const k in d.outfits) {
    const ch = chars[k]; if (!ch) continue;
    const o = d.outfits[k], pt = ch.parts;
    if (o.shirt !== undefined) pt.shirtMat.color.setHex(o.shirt);
    if (o.pants !== undefined) pt.pantsMat.color.setHex(o.pants);
    if (pt.capMat && o.cap !== null && o.cap !== undefined) pt.capMat.color.setHex(o.cap);
  }
  // character + position
  if (chars[d.activeKey]) {
    player.activeKey = d.activeKey;
    player.group = chars[d.activeKey].group;
    player.parts = chars[d.activeKey].parts;
    chars[d.activeKey].parts.gun.visible = true;
    chars[player.activeKey === 'lucia' ? 'jason' : 'lucia'].parts.gun.visible = false;
  }
  if (d.playerPos) {
    player.group.position.set(d.playerPos.x, islandAt(d.playerPos.x, d.playerPos.z) ? .55 : 0, d.playerPos.z);
  }
  player.yaw = Math.PI; player.group.rotation.y = Math.PI;
  player.grounded = true; player.velY = 0;
  // packages
  for (const pk of packages) {
    if (G.collectedPackages.includes(pk.id)) { pk.active = false; pk.grp.visible = false; }
  }
  // mission target restore
  G.raceIdx = -1;
  if (G.missionIdx === 0) missionTarget = { x: 148, z: -34 };
  else if (G.missionIdx === 1) missionTarget = { ...LOC.delivery };
  else if (G.missionIdx === 2) missionTarget = { ...LOC.raceStart };
  else if (G.missionIdx === 3) missionTarget = stolenCar ? { x: stolenCar.group.position.x, z: stolenCar.group.position.z } : { x: -98, z: -146 };
  else if (G.missionIdx === 4) missionTarget = { ...LOC.safe };
  else if (G.missionIdx === 5) missionTarget = { ...LOC.van };
  else if (G.missionIdx === 6) { G.bizStops = LOC.bizStops.map(s => ({ ...s, done: false })); G.missionTimer = 150; missionTarget = { ...LOC.bizStops[0] }; }
  else if (G.missionIdx === 7) missionTarget = { ...LOC.skyDrop };
  else if (G.missionIdx === 8) { missionTarget = { ...LOC.raceStart }; resetRival(); }
  else if (G.missionIdx >= 9) missionTarget = G.freeTarget ? { ...G.freeTarget } : randomRoadPoint();
  setWeapon(clamp(d.weaponIdx ?? 1, 0, WEAPONS.length - 1), true);
  G.wanted = 0; G.bust = 0;
  pushMessage('💾 Save loaded', 'Welcome back to Leonida, partner.');
}

/* ----- activities tick ----- */
function updateActivities(dt) {
  updatePackages(dt);
  // passive business income
  let rate = 0;
  for (const it of interactables) if (it.type === 'property' && G.ownedProperties[it.propKey]) rate += it.income;
  if (rate > 0) G.pendingIncome += rate * dt;
  // store clerk panic wave
  for (const cl of shopClerks) {
    if (G.robbery && cl.itId === G.robbery.it.id) cl.parts.armR.rotation.x = -2.7 + Math.sin(performance.now() * .02) * .35;
  }
  // robbery hold-up
  if (G.robbery) {
    const r = G.robbery, pp = playerPos();
    const d = Math.hypot(pp.x - r.it.x, pp.z - r.it.z);
    if (!drive.car && d < 7.5) {
      r.cash += dt * 150; r.tick += dt;
      if (r.tick >= 1) {
        r.tick = 0; beep(1500, .06, 'square', .07);
        toast(`💰 Grabbing cash… $${Math.round(r.cash)} / $${r.goal}`);
      }
      if (r.cash >= r.goal) {
        const amt = Math.round(r.cash);
        G.robbery = null;
        G.stats.robberies++; unlock('robbery');
        addMoney(amt, '🏪 Robbery haul');
        addCrime(2, 'Armed robbery! 🚨');
        banner('STICK-UP COMPLETE! 💰', '#69f0ae');
        say('🏪 CLERK: "Take it, just go!" The LSPD is coming — RUN!', 4000);
        pushMessage('📰 Leonida Herald', 'Masked figure robs 24/7 store in broad daylight. Police "reviewing camera footage."');
      }
    } else {
      r.cash = Math.max(0, r.cash - dt * 250);
      if (r.cash <= 0 && d > 10) {
        G.robbery = null;
        toast('🏪 Robbery fizzled — the clerk hit the silent alarm.', 'warn');
      } else if (d > 10) {
        const amt = Math.round(r.cash * .5);
        G.robbery = null;
        if (amt > 50) { addMoney(amt, '🏪 Partial haul (you bailed early)'); G.stats.robberies++; }
      }
    }
  }
  // taxi fare job
  if (G.activity && G.activity.type === 'taxi') {
    const a = G.activity, pp = playerPos();
    if (a.phase === 'pickup') {
      taxiPassenger.group.position.y = .1 + Math.abs(Math.sin(performance.now() * .005)) * .12;
      taxiPassenger.parts.armR.rotation.x = -2.5 + Math.sin(performance.now() * .008) * .4;
      if (Math.hypot(pp.x - a.target.x, pp.z - a.target.z) < 4) {
        taxiPassenger.group.visible = false;
        let dest = randomRoadPoint(), tries = 0;
        while (Math.hypot(dest.x - a.target.x, dest.z - a.target.z) < 75 && tries++ < 20) dest = randomRoadPoint();
        a.phase = 'deliver'; a.target = dest; a.time = 55;
        a.dist = Math.hypot(dest.x - pp.x, dest.z - pp.z);
        say('🚕 PASSENGER: "Finally! Get me downtown fast — I\'m late for a wedding!"', 4200);
        toast('🚕 Passenger picked up! Follow the ORANGE marker.', 'pink');
        beep(880, .15, 'sine', .1);
      }
    } else if (a.phase === 'deliver') {
      a.time -= dt;
      taxiPassenger.group.visible = false;
      if (a.time <= 0) {
        G.activity = null;
        banner('FARE LOST! ⏱️', '#ff5252');
        say('🚕 PASSENGER: "Unbelievable. I\'m walking." Fare cancelled.', 3800);
      } else if (drive.car && Math.hypot(pp.x - a.target.x, pp.z - a.target.z) < 5.5) {
        const reward = Math.round(300 + (a.dist || 100) * 2.2);
        G.activity = null;
        addMoney(reward, '🚕 Taxi fare');
        banner('FARE COMPLETE! 🚕', '#69f0ae');
        say(`🚕 PASSENGER: "Five stars! Here\'s your tip." +${fmt$(reward)}`, 4200);
        sfxJingle();
      }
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
  // --- v3 story locations ---
  van: { x: -138, z: -138 },
  bizStops: [{ x: 57, z: -141 }, { x: 143, z: 57 }, { x: -168, z: 118 }],
  skyDrop: { x: 318, z: -108 },
};
const RACE_PTS = [
  { x: 150, z: 100 }, { x: 150, z: -100 }, { x: -50, z: -150 },
  { x: -150, z: -50 }, { x: -150, z: 100 }, { x: 50, z: 150 },
];
function randomRoadPoint() {
  return { x: choice(ROADS) + rand(-3, 3), z: choice(ROADS) + rand(-3, 3) };
}
function setStageReward(n) { addMoney(n, '🏆 Mission complete!'); addScore(500); sfxJingle(); cloudSubmitScore(); }
function ensureMissionVan() {
  if (missionVan && missionVan.health > 0) return missionVan;
  missionVan = addCar('van', 0xf5f5f5, LOC.van.x, LOC.van.z, .6, 'parked');
  missionVan.name = 'Hot Wheels Van';
  return missionVan;
}
function ensureRival() {
  if (rivalCar && rivalCar.health > 0) return rivalCar;
  rivalCar = addCar('comet', 0x9d00ff, LOC.raceStart.x + 4, LOC.raceStart.z + 4, Math.PI, 'rival');
  rivalCar.name = 'Vex — Rival Comet';
  return rivalCar;
}
function resetRival() {
  const r = ensureRival();
  placeCar(r, LOC.raceStart.x + 4, LOC.raceStart.z + 4, Math.PI);
  r.speed = 0; r.state = 'rival';
  G.rivalIdx = 0;
}
function rivalWin() {
  G.raceIdx = -1;
  missionTarget = { ...LOC.raceStart };
  resetRival();
  banner('VEX WINS! 😤', '#ff5252');
  say("Vex reached the finish first! Head back to the purple start marker and run it again.", 4500);
  beep(220, .4, 'sawtooth', .14);
}
function updateRival(dt) {
  if (G.missionIdx !== 8 || G.raceIdx < 0 || !rivalCar || rivalCar.state !== 'rival') return;
  if (rivalCar.health <= 0) {
    rivalCar.state = 'parked'; rivalCar.speed = 0;
    toast("💥 Vex's Comet is wrecked — the road is yours!");
    return;
  }
  const t = RACE_PTS[Math.min(G.rivalIdx, RACE_PTS.length - 1)];
  const pos = rivalCar.group.position;
  const dx = t.x - pos.x, dz = t.z - pos.z;
  const d = Math.hypot(dx, dz);
  const pace = 15 + G.rivalIdx * 1.1;
  const desired = Math.atan2(dx, dz);
  rivalCar.yaw = angLerp(rivalCar.yaw, desired, clamp(dt * 2.2, 0, 1));
  rivalCar.speed = lerp(rivalCar.speed, Math.abs(angDiff(desired, rivalCar.yaw)) > .8 ? 6 : pace, clamp(dt * 1.5, 0, 1));
  moveCar(rivalCar, dt);
  if (d < 6) {
    G.rivalIdx++;
    beep(520, .12, 'square', .08);
    if (G.rivalIdx >= RACE_PTS.length) rivalWin();
  }
}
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
            G.stats.racesWon++; unlock('race');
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
        G.missionIdx = 5; G.hotStage = 0;
        missionTarget = { ...LOC.van };
        setStageReward(2000);
        banner('CHAPTER CLEAR! 🏆', '#69f0ae');
        say(`🔥 MALIK: "Easy money's done. New job: a hot van full of 'imported phones' waits by the Port Warehouse, south-west. Deliver it to the airport hangar. No questions."`, 6000);
      }
      break;
    case 5: { // Hot Wheels — steal the port van, deliver to airport
      const van = ensureMissionVan();
      if (van.health <= 0) {
        missionVan = null;
        toast('💥 The van is wrecked! Malik sends another one…', 'warn');
        break;
      }
      if (G.hotStage === 0) {
        const vp = van.group.position;
        setBeacon(vp.x, vp.z, 0xff9100);
        missionTarget = { x: vp.x, z: vp.z };
        setMission('🔥 Hot Wheels', 'Steal the white van by the Port Warehouse (south-west, orange marker).');
        if (drive.car === van) {
          G.hotStage = 1;
          addCrime(1, 'You stole the hot van! 🚐');
          say("Got it! Now take it to the airport hangar, north-east. Drive smooth — Vex's crew watches the roads.", 5000);
        }
      } else {
        setBeacon(112, -162, 0xff9100);
        missionTarget = { x: 112, z: -162 };
        setMission('🔥 Hot Wheels', 'Deliver the van to the airport hangar marker (north-east).');
        if (drive.car === van && d < 7) {
          G.missionIdx = 6; G.hotStage = 0;
          G.bizStops = LOC.bizStops.map(s => ({ ...s, done: false }));
          G.missionTimer = 150;
          missionTarget = { ...LOC.bizStops[0] };
          van.state = 'parked';
          setStageReward(1800);
          banner('VAN DELIVERED! 🚐', '#ffa726');
          say(`📱 Malik: "Phones secured. Next: my businesses owe me cash — collect from all three green markers before the timer dies: Ammu-Nation, Burger Shot, Pay 'n Spray."`, 6000);
          exitCarSilent();
        }
      }
      break;
    }
    case 6: { // Business War — timed 3-stop cash run
      G.missionTimer -= dt;
      if (!G.bizStops) G.bizStops = LOC.bizStops.map(s => ({ ...s, done: false }));
      const stops = G.bizStops;
      const left = stops.filter(s => !s.done).length;
      const cur = stops.find(s => !s.done);
      if (!cur) break;
      if (G.missionTimer <= 0) {
        G.missionTimer = 150;
        stops.forEach(s => s.done = false);
        banner('TIME UP! ⏱️', '#ff5252');
        toast('⏱️ Time! The run restarts — hit all 3 businesses.', 'bad');
        beep(220, .4, 'sawtooth', .14);
        break;
      }
      setBeacon(cur.x, cur.z, 0x69f0ae);
      missionTarget = cur;
      setMission('💰 Business War', `Collect the cash — ${left} stop${left > 1 ? 's' : ''} left • ⏱ ${Math.ceil(G.missionTimer)}s. Follow the green beam!`);
      if (d < 4.5) {
        cur.done = true;
        addMoney(randi(300, 600), '💰 Business cash collected');
        beep(990, .15, 'square', .12); beep(1320, .2, 'square', .1, .08);
        addScore(150);
        const nxt = stops.find(s => !s.done);
        if (!nxt) {
          const timeBonus = Math.floor(G.missionTimer * 5);
          G.missionIdx = 7; G.bizStops = null; G.missionTimer = 0;
          missionTarget = { ...LOC.skyDrop };
          setStageReward(2200 + timeBonus);
          banner('ALL CASH COLLECTED! 💰', '#69f0ae');
          say(`🚁 Malik: "Big money. Last job: take the white Maverick at the airport helipad and fly the package to Isla Seca, the east island. Land low at the cyan drop zone."`, 6000);
        } else {
          missionTarget = { ...nxt };
          toast(`💰 Collected! ${stops.filter(s => !s.done).length} to go…`);
        }
      }
      break;
    }
    case 7: { // Skyline — Maverick delivery to Isla Seca
      setBeacon(LOC.skyDrop.x, LOC.skyDrop.z, 0x00e5ff);
      missionTarget = { ...LOC.skyDrop };
      const inHeli = drive.car && drive.car.kind === 'heli';
      setMission('🚁 Skyline', inHeli ? 'Fly to Isla Seca (east island) and land low at the cyan drop zone.' : 'Take the white Maverick at the airport helipad (north-east), then fly to Isla Seca.');
      if (inHeli && d < 11 && pp.y < 7) {
        G.missionIdx = 8; G.raceIdx = -1; G.rivalIdx = 0;
        resetRival();
        missionTarget = { ...LOC.raceStart };
        setStageReward(3000);
        banner('PACKAGE DELIVERED! 🚁', '#00e5ff');
        say(`🏁 VEX: "Heard you can drive. Beat my purple Comet around South Beach — 6 checkpoints. Try to keep up, hotshot."`, 6000);
        exitCarSilent();
      }
      break;
    }
    case 8: { // Rival Racer — beat Vex to all 6 checkpoints
      if (G.raceIdx < 0) {
        setBeacon(LOC.raceStart.x, LOC.raceStart.z, 0x9d00ff);
        missionTarget = { ...LOC.raceStart };
        setMission('🏁 Rival Racer', 'Get to the purple marker at South Beach race start (need wheels!). Beat Vex!');
        if (d < 5) {
          if (!drive.car) { toast('🏎️ You need a car for the race!', 'warn'); break; }
          G.raceIdx = 0;
          resetRival();
          missionTarget = { ...RACE_PTS[0] };
          banner('RACE START! 🏁', '#9d00ff'); sfxJingle();
          say('Beat Vex to every checkpoint! First to finish takes the $2,500 pot.', 4500);
        }
      } else {
        const cp = RACE_PTS[G.raceIdx];
        setBeacon(cp.x, cp.z, 0x9d00ff);
        missionTarget = cp;
        setMission(`🏁 Checkpoint ${G.raceIdx + 1}/${RACE_PTS.length}`, `Vex is heading for checkpoint ${Math.min(G.rivalIdx + 1, RACE_PTS.length)} — follow the purple beam!`);
        if (d < 5.5) {
          beep(990, .15, 'square', .12); beep(1320, .2, 'square', .1, .08);
          G.raceIdx++;
          if (G.raceIdx >= RACE_PTS.length) {
            G.missionIdx = 9; G.raceIdx = -1;
            if (rivalCar) rivalCar.state = 'parked';
            G.freeTarget = randomRoadPoint(); G.freeReward = randi(500, 1000);
            missionTarget = { ...G.freeTarget };
            G.stats.racesWon++; unlock('race');
            setStageReward(2500);
            banner('YOU BEAT VEX! 🏆', '#ffd54f');
            say("🌴 That's Leonida, baby! Story complete — freelance runs keep coming (purple markers). Cause chaos or cruise the sunset. Your city now.", 6500);
          } else {
            missionTarget = { ...RACE_PTS[G.raceIdx] };
          }
        }
      }
      break;
    }
    default: // free roam deliveries forever (v3 chapter 9)
      setBeacon(missionTarget.x, missionTarget.z, 0xba68c8);
      setMission('💼 Freelance Delivery', `Earn ${fmt$(G.freeReward)} — deliver to the purple marker.`);
      if (d < 4.5) {
        setStageReward(G.freeReward);
        addScore(100);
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
  player.group.position.set(c.group.position.x + 3.4, c.kind === 'heli' ? Math.max(c.group.position.y - .5, 0) : 0, c.group.position.z);
  player.velY = 0;
  player.grounded = !(c.kind === 'heli' && c.group.position.y > 1.6);
  player.group.visible = true;
  c.speed = 0; c.vertSpeed = 0; c.state = 'parked'; c.glowMat.opacity = G.neon ? .3 : 0;
  drive.car = null;
  $('speedo').classList.add('hidden');
  placeCompanionBeside(c);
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
/* ---------------- v3 sky dressing: stars, sun & moon sprites ---------------- */
function glowTexture(inner, outer) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}
function moonTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#e8eef7'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill();
  g.fillStyle = 'rgba(160,175,200,.55)';
  for (const [x, y, r] of [[52, 54, 7], [74, 70, 9], [58, 80, 5], [80, 50, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  return new THREE.CanvasTexture(cv);
}
const stars = (() => {
  const n = 700, posArr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = rand(0, Math.PI * 2), ph = Math.acos(rand(-1, 1)), r = 740;
    posArr[i * 3] = r * Math.sin(ph) * Math.cos(th);
    posArr[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * (Math.random() < .85 ? 1 : -1) * .6 + 20;
    posArr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return pts;
})();
const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,244,205,1)', 'rgba(255,150,50,0)'), transparent: true, opacity: 1, depthWrite: false, fog: false }));
sunSprite.scale.set(170, 170, 1); sunSprite.frustumCulled = false; scene.add(sunSprite);
const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
moonSprite.scale.set(60, 60, 1); moonSprite.frustumCulled = false; scene.add(moonSprite);
function updateSky(dt) {
  const prevHour = G.hour;
  G.hour = (G.hour + dt * (1 / 60) * (G.fastTime ? 12 : 1)) % 24; // 1 real sec = 1 game min
  if (G.hour < prevHour && !G.rain && Math.random() < .3) {
    G.rain = true; rain.visible = true;
    toast('🌧️ A new day — and Leonida rain rolling in off the ocean!');
  }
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
  // v3 sky dressing follows the player
  stars.position.copy(pp);
  stars.material.opacity = G.rain ? 0 : dark * .95;
  const sunDir = sunOff.clone().normalize();
  sunSprite.position.copy(pp).addScaledVector(sunDir, 620);
  sunSprite.material.opacity = night ? 0 : clamp(elev * 1.8, 0, 1) * (G.rain ? .2 : 1);
  const moonDir = sunDir.clone().multiplyScalar(-1);
  moonDir.y = Math.abs(moonDir.y) * .8 + .25; moonDir.normalize();
  moonSprite.position.copy(pp).addScaledVector(moonDir, 620);
  moonSprite.material.opacity = G.rain ? 0 : clamp(1 - elev * 2.4, 0, 1);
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
  const dist = drive.car ? cam.dist : (G.photoMode ? cam.dist : 10.5);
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

/* ---------------- v3 world events: cash drops, roadblocks, stunt rings ---------------- */
const cashDrop = { grp: null, x: 0, z: 0, life: 0, timer: 25 };
function spawnCashDrop() {
  const pp = playerPos();
  let pt = randomRoadPoint();
  for (let i = 0; i < 8 && Math.hypot(pt.x - pp.x, pt.z - pp.z) < 45; i++) pt = randomRoadPoint();
  cashDrop.x = pt.x; cashDrop.z = pt.z;
  cashDrop.life = 60;
  if (!cashDrop.grp) {
    const grp = new THREE.Group();
    const sack = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 9), std(0x2e7d32, .7));
    sack.scale.set(1, 1.15, 1); sack.position.y = 1.05; sack.castShadow = true; grp.add(sack);
    const knot = new THREE.Mesh(new THREE.CylinderGeometry(.32, .5, .6, 8), std(0xffeb3b, .5));
    knot.position.y = 2.25; grp.add(knot);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.3, 70, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 35; grp.add(beam);
    const spr = textSprite('💰 CASH DROP!', { fg: '#ffd54f', scale: [13, 2.6] });
    spr.position.y = 7.5; grp.add(spr);
    cashDrop.grp = grp;
    scene.add(grp);
  }
  cashDrop.grp.position.set(pt.x, 0, pt.z);
  cashDrop.grp.visible = true;
  toast('💰 A cash drop landed in Leonida — follow the gold beam!');
  pushMessage('💰 Leonida Tips', 'Cash drops glow gold. Grab them fast — they vanish in a minute.');
}
function clearCashDrop() { if (cashDrop.grp) cashDrop.grp.visible = false; cashDrop.life = 0; }
const roadblock = { cars: [], cones: [], cooldown: 30, lowTimer: 0 };
function nearestRoadVal(v) { return ROADS.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, ROADS[0]); }
function spawnRoadblock() {
  const pp = playerPos();
  const car = drive.car;
  const yaw = car ? (car.speed >= 0 ? car.yaw : car.yaw + Math.PI) : player.yaw;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  let tx = pp.x + fx * 55, tz = pp.z + fz * 55;
  const nrx = nearestRoadVal(tx), nrz = nearestRoadVal(tz);
  let roadYaw;
  if (Math.abs(nrx - tx) <= Math.abs(nrz - tz)) { tx = nrx; roadYaw = 0; } else { tz = nrz; roadYaw = Math.PI / 2; }
  const perp = roadYaw + Math.PI / 2;
  roadblock.cars = [];
  for (const off of [-4.2, 0, 4.2]) {
    const c = addCar('police', 0xffffff, tx + Math.sin(perp) * off, tz + Math.cos(perp) * off, perp + rand(-.15, .15), 'roadblock');
    roadblock.cars.push(c);
  }
  roadblock.cones = [];
  for (const off of [-7, 7]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.1, 10), std(0xff6d00, .6));
    cone.position.set(tx + Math.sin(perp) * off, .55, tz + Math.cos(perp) * off);
    cone.castShadow = true;
    scene.add(cone);
    roadblock.cones.push(cone);
  }
  roadblock.cooldown = 45;
  toast('🚧 LSPD ROADBLOCK ahead! Smash through or run!', 'warn');
  beep(180, .35, 'sawtooth', .14);
}
function clearRoadblock() {
  for (const c of roadblock.cars) {
    if (c.state !== 'roadblock' || c === drive.car) continue;
    scene.remove(c.group);
    const i = allCars.indexOf(c);
    if (i >= 0) allCars.splice(i, 1);
  }
  for (const cone of roadblock.cones) scene.remove(cone);
  roadblock.cars = []; roadblock.cones = [];
  roadblock.lowTimer = 0;
}
const stuntRings = [];
{
  const ringDefs = [
    { x: 186, y: 5, z: 56 }, { x: 100, y: 4, z: -150 }, { x: -50, y: 26, z: -50 },
    { x: 150, y: 4, z: -30 }, { x: 300, y: 4, z: -92 }, { x: 368, y: 5, z: 128 },
  ];
  for (const rd of ringDefs) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00b8d4, emissiveIntensity: 1.6, roughness: .4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3, .32, 10, 28), mat);
    ring.position.set(rd.x, rd.y, rd.z);
    scene.add(ring);
    stuntRings.push({ mesh: ring, mat, x: rd.x, y: rd.y, z: rd.z, active: true, timer: 0 });
  }
}
function updateStuntRings(dt) {
  const pp = playerPos();
  const fast = drive.car && (drive.car.airborne || drive.car.kind === 'heli' || Math.abs(drive.car.speed) > 13);
  for (const r of stuntRings) {
    r.mesh.rotation.z += dt * .8;
    r.mesh.rotation.y += dt * .3;
    if (!r.active) {
      r.timer -= dt;
      if (r.timer <= 0) { r.active = true; r.mesh.visible = true; }
      continue;
    }
    if (fast && Math.hypot(pp.x - r.x, pp.y - r.y, pp.z - r.z) < 3.4) {
      r.active = false; r.timer = 45; r.mesh.visible = false;
      addMoney(300, '🌀 Stunt ring!');
      addScore(500);
      beep(1320, .18, 'square', .12); beep(1760, .25, 'square', .1, .07);
    }
  }
}
function updateWorldEvents(dt) {
  if (!drive.car) nitroFlames.visible = false;
  const pp = playerPos();
  if (cashDrop.life > 0) {
    cashDrop.life -= dt;
    if (cashDrop.grp) cashDrop.grp.rotation.y += dt * 1.2;
    const d = Math.hypot(pp.x - cashDrop.x, pp.z - cashDrop.z);
    if (d < 3.2) {
      addMoney(randi(600, 1500), '💰 Cash drop!');
      addScore(250);
      sfxJingle();
      clearCashDrop();
      cashDrop.timer = rand(70, 120);
    } else if (cashDrop.life <= 0) {
      clearCashDrop();
      cashDrop.timer = rand(40, 80);
      toast('💰 The cash drop expired… LSPD grabbed the money.');
    }
  } else {
    cashDrop.timer -= dt;
    if (cashDrop.timer <= 0) spawnCashDrop();
  }
  roadblock.cooldown -= dt;
  if (G.wanted >= 3 && drive.car && roadblock.cars.length === 0 && roadblock.cooldown <= 0) spawnRoadblock();
  if (roadblock.cars.length) {
    if (G.wanted < 3) {
      roadblock.lowTimer += dt;
      if (roadblock.lowTimer > 3) clearRoadblock();
    } else roadblock.lowTimer = 0;
    if (roadblock.cars.length) {
      for (const c of roadblock.cars) {
        if (c.state === 'roadblock' && Math.hypot(c.group.position.x - pp.x, c.group.position.z - pp.z) > 140) { clearRoadblock(); break; }
      }
    }
  }
  updateStuntRings(dt);
}

/* ---------------- Minimap ---------------- */
const mmCtx = $('minimap').getContext('2d');
function drawMinimap() {
  const S = 340, c = S / 2, view = G.mapZoom ? 240 : 105; // world units across (Z toggles zoom)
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
  // hidden packages
  mmCtx.fillStyle = '#69f0ae';
  for (const pk of packages) if (pk.active) { mmCtx.beginPath(); mmCtx.arc(X(pk.x), Y(pk.z), 3, 0, 7); mmCtx.fill(); }
  // shop / activity icons
  mmCtx.font = '900 13px Arial'; mmCtx.textAlign = 'center';
  for (const it of interactables) {
    mmCtx.fillStyle = '#fff';
    mmCtx.beginPath(); mmCtx.arc(X(it.x), Y(it.z), 6.5, 0, 7); mmCtx.fill();
    mmCtx.fillStyle = '#111';
    mmCtx.fillText(it.label.split(' ')[0], X(it.x), Y(it.z) + 4.5);
  }
  // taxi passenger / destination
  if (G.activity && G.activity.type === 'taxi') {
    mmCtx.fillStyle = '#ff9100';
    mmCtx.beginPath(); mmCtx.arc(X(G.activity.target.x), Y(G.activity.target.z), 8 + Math.sin(performance.now() * .01) * 2, 0, 7); mmCtx.fill();
    mmCtx.fillStyle = '#000'; mmCtx.font = '900 11px Arial';
    mmCtx.fillText('🚕', X(G.activity.target.x), Y(G.activity.target.z) + 4);
  }
  // police helicopter
  if (policeHeli.state === 'policeHeli') {
    mmCtx.fillStyle = '#ff1744';
    mmCtx.beginPath(); mmCtx.arc(X(policeHeli.group.position.x), Y(policeHeli.group.position.z), 6, 0, 7); mmCtx.fill();
    mmCtx.fillStyle = '#fff'; mmCtx.font = '900 9px Arial';
    mmCtx.fillText('H', X(policeHeli.group.position.x), Y(policeHeli.group.position.z) + 3);
  }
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
  // v3: cash drop + roadblock markers
  if (cashDrop.life > 0) {
    mmCtx.fillStyle = '#ffd54f';
    mmCtx.beginPath(); mmCtx.arc(X(cashDrop.x), Y(cashDrop.z), 6, 0, 7); mmCtx.fill();
    mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 1.5; mmCtx.stroke();
  }
  mmCtx.fillStyle = '#ff5252';
  for (const c of roadblock.cars) if (c.state === 'roadblock') { mmCtx.beginPath(); mmCtx.arc(X(c.group.position.x), Y(c.group.position.z), 5, 0, 7); mmCtx.fill(); }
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
  $('crosshair').classList.toggle('hidden', !!drive.car || player.swimming);
  const wNow = currentWeapon();
  $('weapon-icon').textContent = wNow.icon;
  $('weapon-name').textContent = wNow.name;
  $('ammo').textContent = wNow.id === 'fist' ? '👊 melee' : `${G.ammo[wNow.id] || 0} rounds`;
  if (!$('phone-modal').classList.contains('hidden')) $('phone-clock').textContent = phoneClockText();
  // interact prompt
  const prompt = $('interact-prompt');
  const shopIt = (G.started && !G.ended && !G.modalOpen && !G.photoMode) ? nearestInteractable() : null;
  if (shopIt) {
    const nearC = !drive.car ? nearestCar(4.4) : null;
    prompt.textContent = `E — ${shopIt.label}${nearC ? `  •  F 🚗 ${nearC.name}` : ''}`;
    prompt.classList.remove('hidden');
  } else if (!drive.car && G.started && !G.ended) {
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
  G.robbery = null;
  if (G.activity && G.activity.type === 'taxi') { G.activity = null; taxiPassenger.group.visible = false; }
  const incRespawn = getInactiveChar();
  if (incRespawn) { incRespawn.group.position.set(player.group.position.x - 3.5, 0, player.group.position.z + 6); incRespawn.group.visible = true; }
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
  if (e.code === 'Escape') {
    if (G.photoMode) togglePhoto(false);
    else if (!$('shop-modal').classList.contains('hidden')) closeShop();
    else if (!$('phone-modal').classList.contains('hidden')) closePhone();
    else if ($('mod-menu').classList.contains('open')) toggleMod(false);
    else togglePause();
  }
  if (e.code === 'Tab') { e.preventDefault(); if (!G.paused && !G.ended && !G.modalOpen) switchCharacter(); }
  if (e.code === 'KeyP' && !G.paused && !G.photoMode) togglePhone();
  if (e.code === 'KeyE' && !G.paused && !G.ended && !G.photoMode) {
    if (!$('shop-modal').classList.contains('hidden')) closeShop();
    else if (!$('phone-modal').classList.contains('hidden')) closePhone();
    else openInteractable(nearestInteractable());
  }
  if (e.code === 'KeyC' && !G.paused) togglePhoto();
  if (e.code === 'KeyQ' && !drive.car && !G.modalOpen) cycleWeapon(1);
  if (/^Digit[1-5]$/.test(e.code) && !drive.car && !G.modalOpen) { const wn = WEAPONS[+e.code.slice(5) - 1]; if (wn) setWeapon(+e.code.slice(5) - 1); }
  if (e.code === 'KeyF' && !G.paused && !G.ended && !G.modalOpen && !G.photoMode) { drive.car ? exitCar() : enterCar(nearestCar(4.4)); }
  if (e.code === 'KeyH' && drive.car && !G.modalOpen) sfxHorn();
  if (e.code === 'KeyR') cycleRadio();
  if (e.code === 'KeyZ') { G.mapZoom = !G.mapZoom; toast(G.mapZoom ? '🗺️ Map zoomed out' : '🗺️ Map zoomed in'); }
  if (e.code === 'Space' && !drive.car && player.grounded && !player.swimming && !G.paused && !G.ended && !G.modalOpen && !G.photoMode) {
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
  if (!G.started || G.ended || G.modalOpen || G.photoMode) return;
  G.paused = force !== undefined ? force : !G.paused;
  $('pause-screen').classList.toggle('hidden', !G.paused);
  if (engineGain && AC) engineGain.gain.value = G.paused ? 0 : engineGain.gain.value;
}
$('pause-btn').addEventListener('click', () => togglePause());
$('resume-btn').addEventListener('click', () => togglePause(false));
$('restart-btn').addEventListener('click', () => location.reload());
$('save-btn').addEventListener('click', () => saveGame(true));
$('photo-btn').addEventListener('click', () => { togglePause(false); togglePhoto(true); });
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
  $('btn-interact').addEventListener('touchstart', e => {
    e.preventDefault();
    if (!$('shop-modal').classList.contains('hidden')) closeShop();
    else if (!$('phone-modal').classList.contains('hidden')) closePhone();
    else openInteractable(nearestInteractable());
  }, { passive: false });
  $('btn-char').addEventListener('touchstart', e => { e.preventDefault(); switchCharacter(); }, { passive: false });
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
  for (const k in chars) chars[k].parts.headG.scale.setScalar(on ? 1.85 : 1);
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
$('mod-spawn-heli').addEventListener('click', () => {
  const sp = phoneSpawnPoint();
  spawnHeliNear(sp.x, sp.z, Math.atan2(sp.fx, sp.fz), '🚁 Maverick spawned!');
});
$('mod-spawn-boat').addEventListener('click', () => {
  const pp = playerPos();
  const bx = clamp(pp.x + 14, 218, 245);
  addBoat(choice([0xff2e88, 0x00bcd4, 0xffb300]), bx, pp.z, Math.PI / 2);
  toast('🚤 Speedboat spawned at the shoreline!');
});
$('mod-all-weapons').addEventListener('click', () => {
  for (const w of WEAPONS) if (w.id !== 'fist') { G.weaponsOwned[w.id] = true; G.ammo[w.id] = Math.max(G.ammo[w.id] || 0, w.id === 'pistol' ? 300 : 200); }
  setWeapon(1, true);
  toast('🔫 All weapons unlocked + ammo!');
});
$('mod-tele-airport').addEventListener('click', () => teleport(112, -162, 'Airport ✈️'));
$('mod-tele-island').addEventListener('click', () => teleport(318, -108, 'Isla Seca 🏝️'));
$('mod-tele-beach').addEventListener('click', () => teleport(148, 30, 'Ocean Beach 🏖️'));
$('mod-tele-downtown').addEventListener('click', () => teleport(-48, -48, 'Downtown 🏙️'));
function teleport(x, z, label) {
  const target = drive.car ? drive.car.group.position : player.group.position;
  target.set(x, islandAt(x, z) ? .55 : 0, z);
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
function startGame(loaded) {
  initAudio();
  $('start-screen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  if (isTouch) $('mobile-controls').classList.remove('hidden');
  G.started = true;
  setWeapon(G.weaponIdx ?? 1, true);
  if (loaded) {
    banner('WELCOME BACK 🌴', '#7CFCFF');
    say(`📱 You're back in Leonida — ${fmt$(G.money)} in the pocket, ${G.stats.packages}/30 packages found. TAB switches Lucia/Jason, P opens the phone.`, 6000);
    toast('💾 Save loaded — progress restored!');
  } else {
    banner('WELCOME TO LEONIDA 🌴');
    say('🌅 Welcome to Vila do Sol. Lucia & Jason are ready — Malik waits at Ocean Beach. Follow the pink marker!', 6500);
    toast('🎮 WASD move • F car • E shops • TAB partner • P phone • M mod menu');
    toast('💡 Click = shoot (careful: wanted stars!)', 'warn');
  }
  beep(523, .15, 'triangle', .12); beep(784, .25, 'triangle', .12, .12);
}
$('play-btn').addEventListener('click', () => {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  startGame(false);
});
$('continue-btn').addEventListener('click', () => {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
  if (!d) { toast('💾 No save data found.', 'bad'); return; }
  loadSaveData(d);
  startGame(true);
  saveGame(false);
});
if (hasSave()) $('continue-btn').classList.remove('hidden');

/* ---------------- Main loop ---------------- */
const clock = new THREE.Clock();
let minimapTimer = 0, saveTimer = 18;
function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), .05);
  const dt = (G.paused || G.ended || !G.started || G.modalOpen || G.photoMode) ? 0 : rawDt * G.timeScale;
  if (dt > 0) {
    G.damageCooldown -= dt;
    if (G.damageCooldown <= 0 && G.health < 80 && !drive.car) G.health = Math.min(80, G.health + dt * 1.5); // slow regen on foot
    updatePlayer(dt);
    updateCompanion(dt);
    updateTraffic(dt);
    updatePeds(dt);
    updatePolice(dt);
    updatePoliceHeli(dt);
    updateActivities(dt);
    updateMissions(dt);
    updateRival(dt);
    updateSkids(dt);
    updateWorldEvents(dt);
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
    saveTimer -= dt;
    if (saveTimer <= 0) { saveTimer = 20; saveGame(false); }
    updateHUD();
  } else {
    // still render sky gently before start (attract mode behind splash is hidden, but keep clock sane)
    if (G.started && !G.modalOpen && !G.photoMode) updateSky(rawDt * .2);
  }
  updateCamera(G.started ? Math.max(rawDt, .001) : rawDt);
  renderer.render(scene, camera);
}
camera.position.set(160, 8, 24);
animate();
window.__gameReady = true;
setTimeout(() => $('loading').classList.add('hidden'), 150);
