// Game controller: owns the world state and runs every system once per frame.
import * as THREE from 'three';
import { buildLayout, POI_DEFS, poiPosition, BOUNDS, SEA_X } from './sim/layout.js';
import { clamp, forwardOf, headingOf, leftOf, wrapAngle } from './sim/math.js';
import { createCarState, stepCar, carRadius } from './sim/carPhysics.js';
import { VEHICLES, PAINT_OPTIONS, getVehicle } from './sim/vehicles.js';
import { groundHeightAt, resolveCollisions, clampToBounds, findMantleTarget } from './sim/world.js';
import { lightAt, createTrafficCar, updateTraffic, nearestEdgePoint, placeTrafficCar } from './sim/traffic.js';
import { createPedestrian, updatePedestrians, PEDESTRIAN_POIS } from './sim/pedestrians.js';
import { updateChase, ARREST_RANGE } from './sim/police.js';
import { MissionTracker, SIDE_MISSIONS, MISSIONS } from './sim/missions.js';
import { Economy, CLOTHING, START_MONEY } from './sim/economy.js';
import { serializeSave, parseSave, createStorage } from './sim/save.js';
import { t, loc, getLanguage } from './i18n.js';
import { buildCity } from './render/city.js';
import { Environment } from './render/environment.js';
import { buildVehicleMesh, setVehicleLights } from './render/vehicleMesh.js';
import { buildCharacter, animateCharacter } from './render/character.js';

const SECONDS_PER_GAME_HOUR = 75;
const QUALITY = {
  low: { traffic: 8, peds: 12, pixel: 1, shadowMap: 512, shadows: false },
  medium: { traffic: 14, peds: 22, pixel: 1.25, shadowMap: 1024, shadows: true },
  high: { traffic: 20, peds: 34, pixel: 1.5, shadowMap: 2048, shadows: true },
};
const DIALOGUE = {
  en: ['Ayubowan! Welcome to Colombo.', 'Traffic is heavy on Galle Road today.', 'Watch out for tuk-tuks, they turn without warning!', 'The sea breeze is lovely this evening.', 'Going to the Fort? Keep left and you will be fine.'],
  si: ['ආයුබෝවන්! කොළඹට සාදරයෙන් පිළිගන්නවා.', 'අද ගාල්ල පාරේ තදබදයි.', 'ටුක් ටුක් හදිසියේ හැරෙයි, පරිස්සමට!', 'හවස් වරුවේ මුහුදු සුළඟ හොඳයි.', 'කොටුවට යනවාද? වමට තබාගෙන යන්න.'],
};
const WEATHER_ROLLS = [['clear', 0.55], ['cloudy', 0.2], ['rain', 0.15], ['fog', 0.1]];

export class Game {
  constructor({ scene, camera, renderer, ui, input, audio, storage, settings, layout }) {
    Object.assign(this, { scene, camera, renderer, ui, input, audio, settings, layout });
    this.storage = storage;
    this.paused = new Set();
    this.time = 0;
    this.clock = 16.5;
    this.weatherTimer = 120;
    this.nodeCooldown = {};
    this.wanted = 0;
    this.heat = 0;
    this.visited = new Set();
    this.explorerDone = false;
    this.active = -1;
    this.vehicles = [];
    this.traffic = [];
    this.police = [];
    this.peds = [];
    this.lastContacts = [];
    this.hudTimer = 0;
    this.quality = settings.quality || 'medium';
    this.cam = { yaw: 0, pitch: 0.35, dist: 6, first: false, idle: 0 };
    this.built = false;
  }

  /** Build the world. onProgress(0..1, text). */
  async init(onProgress = () => {}) {
    onProgress(0.05, t('loading'));
    if (!this.layout) this.layout = buildLayout(2026);
    onProgress(0.25, t('loading'));
    this.city = buildCity(this.layout, this.scene, { quality: this.quality });
    onProgress(0.5, t('loading'));
    this.env = new Environment(this.scene, { quality: this.quality });
    this.env.sun.shadow.mapSize.set(QUALITY[this.quality].shadowMap, QUALITY[this.quality].shadowMap);

    // Player.
    this.player = { x: -75, z: 9, y: 0, vy: 0, h: 0, onGround: true, swimming: false, hp: 100, stamina: 100 };
    this.playerMesh = buildCharacter(CLOTHING[0]);
    this.scene.add(this.playerMesh.root);

    // Headlight for the active car.
    this.carLight = new THREE.SpotLight(0xfff1cf, 0, 70, 0.55, 0.45, 1.2);
    this.carLightTarget = new THREE.Object3D();
    this.scene.add(this.carLight, this.carLightTarget);
    this.carLight.target = this.carLightTarget;

    // Beacon marking the current mission target.
    this.beacon = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 60, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffd740', transparent: true, opacity: 0.28, depthWrite: false }));
    beam.position.y = 30;
    const ring = new THREE.Mesh(new THREE.RingGeometry(4, 5, 24), new THREE.MeshBasicMaterial({ color: '#ffd740', side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15;
    this.beacon.add(beam, ring);
    this.beacon.visible = false;
    this.scene.add(this.beacon);

    onProgress(0.7, t('loading'));
    this.spawnTrafficAndPeds();
    this.built = true;
    onProgress(1, t('loading'));
  }

  spawnTrafficAndPeds() {
    const q = QUALITY[this.quality];
    const rand = Math.random;
    for (const c of this.traffic) this.scene.remove(c.mesh.group);
    for (const c of this.police) this.scene.remove(c.mesh.group);
    for (const p of this.peds) this.scene.remove(p.mesh.root);
    this.traffic = []; this.police = []; this.peds = [];
    const edges = this.layout.edges;
    const kinds = ['sedan', 'suv', 'tuktuk', 'sports', 'sedan'];
    for (let i = 0; i < q.traffic; i++) {
      const e = edges[Math.floor(rand() * edges.length)];
      const spec = VEHICLES[kinds[i % kinds.length]];
      const paint = ['#d9dde3', '#1f5fbf', '#c2182b', '#e8e8ea', '#2a7d4f'][i % 5];
      const car = createTrafficCar(`t${i}`, e, rand() * e.len, spec, rand, 'traffic', { paint });
      car.mesh = buildVehicleMesh(spec, paint, { plate: `CC-${1000 + i}` });
      this.scene.add(car.mesh.group);
      this.traffic.push(car);
    }
    for (let i = 0; i < 3; i++) {
      const e = edges[Math.floor(rand() * edges.length)];
      const car = createTrafficCar(`p${i}`, e, rand() * e.len, VEHICLES.sedan, rand, 'police', { paint: '#f5f7fa' });
      car.kind = 'police';
      car.mesh = buildVehicleMesh(VEHICLES.sedan, '#f5f7fa', { police: true, plate: `POLICE ${i + 1}` });
      this.scene.add(car.mesh.group);
      this.police.push(car);
    }
    for (let i = 0; i < q.peds; i++) {
      const e = edges[Math.floor(rand() * edges.length)];
      const ped = createPedestrian(`w${i}`, e, rand() * e.len, rand);
      ped.outfit = CLOTHING[i % CLOTHING.length];
      ped.mesh = buildCharacter({ shirt: ['#c2182b', '#1f5fbf', '#f2c200', '#2a7d4f', '#e8e8ea', '#8a6a4a'][i % 6], pants: ['#2b3445', '#3a3f4b', '#6b4a2e'][i % 3] });
      this.scene.add(ped.mesh.root);
      this.peds.push(ped);
    }
  }

  // ----- Save / load / new game ---------------------------------------------------

  newGame() {
    this.economy = new Economy({ money: START_MONEY });
    this.tracker = new MissionTracker().start(MISSIONS[0].id, 0);
    for (const v of this.vehicles) this.scene.remove(v.mesh.group);
    this.vehicles = [];
    this.spawnVehicle('tuktuk', -100, 6, 0);
    this.active = -1;
    this.visited = new Set();
    this.explorerDone = false;
    this.wanted = 0; this.heat = 0;
    this.time = 0; this.clock = 16.5;
    this.player.x = -75; this.player.z = 9; this.player.y = 0; this.player.h = 0; this.player.hp = 100; this.player.stamina = 100;
    this.applyOutfit();
    this.spawnTrafficAndPeds();
  }

  spawnVehicle(id, x, z, h, extra = {}) {
    const spec = getVehicle(id);
    const paint = extra.paint || spec.defaultPaint;
    const v = {
      id, paint, ...createCarState(x, z, h, extra.hp ?? 100, extra.fuel ?? spec.tank),
      mesh: null,
    };
    v.mesh = buildVehicleMesh(spec, paint, { plate: `CC-${1001 + this.vehicles.length}` });
    this.scene.add(v.mesh.group);
    this.vehicles.push(v);
    return v;
  }

  toSave() {
    return {
      money: this.economy.money,
      ownedClothing: [...this.economy.ownedClothing],
      outfitId: this.economy.outfitId,
      vehicles: this.vehicles.map((v) => ({ id: v.id, x: v.x, z: v.z, h: v.h, fuel: v.fuel, hp: v.hp, paint: v.paint })),
      active: this.active,
      player: { x: this.player.x, z: this.player.z, h: this.player.h, hp: this.player.hp, stamina: this.player.stamina },
      clock: this.clock, time: this.time,
      mission: this.tracker.toJSON(),
      visited: [...this.visited],
      explorerDone: this.explorerDone,
    };
  }

  saveGame() {
    this.storage.write(serializeSave(this.toSave()));
    this.ui.toast(t('saved'));
  }

  /** Returns true when a valid save was loaded. */
  loadGame() {
    const data = parseSave(this.storage.read());
    if (!data) { this.ui.toast(t('noSave')); return false; }
    this.economy = new Economy({ money: data.money, ownedClothing: data.ownedClothing, outfitId: data.outfitId });
    this.tracker = new MissionTracker(data.mission);
    for (const v of this.vehicles) this.scene.remove(v.mesh.group);
    this.vehicles = [];
    for (const v of data.vehicles) {
      if (!VEHICLES[v.id]) continue;
      this.spawnVehicle(v.id, v.x, v.z, v.h, { fuel: v.fuel, hp: v.hp, paint: v.paint });
    }
    this.visited = new Set(data.visited || []);
    this.explorerDone = !!data.explorerDone;
    this.clock = data.clock ?? 16.5;
    this.time = data.time ?? 0;
    Object.assign(this.player, { x: data.player.x, z: data.player.z, h: data.player.h ?? 0, hp: data.player.hp ?? 100, stamina: data.player.stamina ?? 100, y: 0, vy: 0 });
    this.active = Number.isInteger(data.active) && data.active >= 0 && data.active < this.vehicles.length ? data.active : -1;
    if (this.active >= 0) {
      const v = this.vehicles[this.active];
      this.player.x = v.x; this.player.z = v.z; this.player.h = v.h;
    }
    this.wanted = 0; this.heat = 0;
    this.applyOutfit();
    this.spawnTrafficAndPeds();
    this.ui.toast(t('loaded'));
    return true;
  }

  applyOutfit() {
    const o = this.economy.outfit();
    // Rebuild the character with the new clothing colours.
    this.scene.remove(this.playerMesh.root);
    this.playerMesh = buildCharacter(o);
    this.scene.add(this.playerMesh.root);
  }

  // ----- Frame update ----------------------------------------------------------------

  update(dt) {
    const inp = this.input.read();
    if (inp.pause) this.togglePause('pause');
    if (inp.map) this.togglePause('map', true);
    if (this.paused.size > 0) { this.renderHudIfNeeded(dt, true); return; }
    if (!this.built || !this.economy) return;

    this.time += dt;
    this.clock = (this.clock + dt / SECONDS_PER_GAME_HOUR) % 24;
    this.updateWeather(dt);

    const p = this.player;
    if (this.active >= 0) this.updateCar(inp, dt);
    else this.updateFoot(inp, dt);

    this.updateTrafficAll(dt);
    this.updatePedestriansAll(dt);
    this.updatePolice(dt);
    this.checkInteractions(inp);
    this.updateMissions(inp);
    this.updateExplorer();
    this.updateWanted(dt);

    // Environment, meshes, camera, audio, HUD.
    this.env.update(dt, this.clock, p, this.city);
    this.city.seaUpdate(this.time);
    this.updateMeshes(dt);
    this.updateCamera(inp, dt);
    const nearSea = clamp((p.x - (SEA_X - 60)) / 60, 0, 1);
    const curSpeed = this.active >= 0 ? this.vehicles[this.active].speed : 0;
    const siren = this.wanted > 0 && this.police.some((c) => c.mode === 'chase');
    this.audio.update(curSpeed, this.active >= 0, nearSea, siren, this.time);
    this.renderHudIfNeeded(dt, false);
  }

  updateWeather(dt) {
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 120 + Math.random() * 120;
      let r = Math.random();
      let pick = 'clear';
      for (const [name, w] of WEATHER_ROLLS) { if ((r -= w) < 0) { pick = name; break; } }
      this.env.setWeather(pick);
    }
  }

  updateFoot(inp, dt) {
    const p = this.player;
    const fwd = forwardOf(this.cam.yaw);
    const right = { x: -fwd.z, z: fwd.x };
    let dx = fwd.x * inp.move.y + right.x * inp.move.x;
    let dz = fwd.z * inp.move.y + right.z * inp.move.x;
    const raw = Math.hypot(dx, dz);
    const mag = Math.min(1, raw);
    if (raw > 1e-6) { dx /= raw; dz /= raw; } // unit direction; speed scales by mag

    const running = inp.run && p.stamina > 5 && mag > 0.01 && !p.swimming;
    const speed = (p.swimming ? 2.2 : running ? 6.5 : 3.4) * mag;
    p.x += dx * speed * dt;
    p.z += dz * speed * dt;
    if (mag > 0.01) p.h = turnToward(p.h, headingOf(dx, dz), 12 * dt);

    // Vertical: gravity, floating in the sea, roofs.
    const g0 = groundHeightAt(this.layout, p.x, p.z, p.y);
    p.swimming = g0 < -0.5 && p.y < 0.5;
    if (p.swimming) {
      p.vy = 0;
      p.y += (-0.7 - p.y) * Math.min(1, dt * 4);
      p.stamina = Math.max(0, p.stamina - 6 * dt);
      if (p.stamina <= 0) p.hp = Math.max(0, p.hp - 6 * dt);
    } else {
      p.vy -= 24 * dt;
      p.y += p.vy * dt;
    }

    const pos = { x: p.x, z: p.z };
    const contacts = resolveCollisions(this.layout, pos, 0.4, p.y);
    p.x = pos.x; p.z = pos.z;
    this.lastContacts = contacts;
    // Solid vehicles push the player out.
    for (const v of this.vehiclesAndTraffic()) {
      const d = Math.hypot(p.x - v.x, p.z - v.z);
      if (d < 2.0 && d > 1e-4) { const k = (2.0 - d) / d; p.x += (p.x - v.x) * k; p.z += (p.z - v.z) * k; }
    }
    clampToBounds(BOUNDS, p);

    const ground = groundHeightAt(this.layout, p.x, p.z, p.y);
    if (!p.swimming) {
      if (inp.jump && contacts.length && !p.onGround) {
        this.tryMantle(contacts[0]);
      } else if (inp.jump && p.onGround && p.stamina > 3) {
        p.vy = 7.5;
        p.stamina -= 8;
        p.onGround = false;
      }
      if (p.y <= ground && p.vy <= 0) { p.y = ground; p.vy = 0; p.onGround = true; }
      else if (p.y > ground + 0.05) p.onGround = false;
    }

    const moving = mag > 0.05;
    if (running && moving) p.stamina = Math.max(0, p.stamina - 14 * dt);
    else if (!p.swimming) p.stamina = Math.min(100, p.stamina + 12 * dt);
    if (p.hp <= 0) this.onPlayerDeath();

    // Camera auto-follow when the player walks and the user is not dragging.
    this.cam.idle += dt;
  }

  tryMantle(contact) {
    const b = contact.box;
    const p = this.player;
    if (b.top - p.y > 8 || b.top <= p.y + 0.7) return;
    p.y = b.top; p.vy = 0; p.onGround = true;
    p.x = clamp(p.x - contact.nx * 1.2, b.x0 + 0.6, b.x1 - 0.6);
    p.z = clamp(p.z - contact.nz * 1.2, b.z0 + 0.6, b.z1 - 0.6);
    this.ui.toast(t('mantle').split(' (')[0]);
  }

  onPlayerDeath() {
    // Taken to hospital: keep most money, lose a fee, respawn at the Fort.
    this.economy.spend(Math.min(this.economy.money, 500));
    const fort = poiPosition('fort');
    Object.assign(this.player, { x: fort.x, z: fort.z, y: 0, vy: 0, hp: 100, stamina: 100 });
    this.active = -1;
    this.wanted = 0; this.heat = 0;
  }

  updateCar(inp, dt) {
    const v = this.vehicles[this.active];
    const spec = getVehicle(v.id);
    if (v.fuel <= 0 && !v.outOfFuelShown) { v.outOfFuelShown = true; this.ui.toast(t('fuel') + ' 0'); }
    if (v.fuel > 0) v.outOfFuelShown = false;
    const before = Math.abs(v.speed);
    stepCar(v, { throttle: inp.move.y, steer: -inp.move.x, handbrake: inp.handbrake }, spec, dt);
    v.braking = inp.move.y < -0.1 || inp.handbrake;

    // Buildings.
    const pos = { x: v.x, z: v.z };
    const r = carRadius(spec);
    const contacts = resolveCollisions(this.layout, pos, r, 0);
    v.x = pos.x; v.z = pos.z;
    if (contacts.length && before > 3) this.impact(v, before, spec);

    // Other cars and pedestrians.
    for (const tc of this.traffic.concat(this.police)) {
      const d = Math.hypot(v.x - tc.x, v.z - tc.z);
      if (d < 3.4) {
        const k = ((3.4 - d) / Math.max(d, 1e-3)) * 0.5;
        v.x += (v.x - tc.x) * k; v.z += (v.z - tc.z) * k; // push our car out of the overlap
        if (before > 4 && tc.kind === 'traffic') { tc.stopTimer = 2.5; this.impact(v, before, spec); }
      }
    }
    for (const w of this.peds) {
      if (w.state === 'down') continue;
      if (Math.hypot(v.x - w.x, v.z - w.z) < 2.2 && Math.abs(v.speed) > 5) {
        w.state = 'down'; w.timer = 4;
        this.addCrime(2, t('hit'));
      }
    }

    // Traffic light violations: passing a node on red at speed.
    for (const n of this.layout.nodes) {
      const cd = this.nodeCooldown[n.id] || 0;
      if (cd > 0) { this.nodeCooldown[n.id] = cd - dt; continue; }
      if (Math.hypot(v.x - n.x, v.z - n.z) < 6 && Math.abs(v.speed) > 3) {
        const axis = Math.abs(Math.sin(v.h)) > Math.abs(Math.cos(v.h)) ? 'x' : 'z';
        if (lightAt(this.clock, axis) === 'red' && this.policeSeesPlayer(70)) this.addCrime(1, t('redLight'));
        this.nodeCooldown[n.id] = 6;
      }
    }

    if (v.hp <= 0 && !v.wreck) { v.wreck = true; this.ui.toast(t('crash')); }
    Object.assign(this.player, { x: v.x, z: v.z, h: v.h, y: 0, vy: 0 });
    this.player.onGround = true;
    this.player.swimming = false;
    this.player.stamina = Math.min(100, this.player.stamina + 10 * dt);
    this.cam.idle += dt;
    if (v.speed > 0.5 || v.speed < -0.5) v.lastMoveTime = this.time;
  }

  impact(v, before, spec) {
    const dmg = before * 2.2;
    v.hp = Math.max(0, v.hp - dmg);
    v.speed *= 0.25;
    v.lat = 0;
    this.audio.crash();
    if (before > 8) this.ui.toast(`${t('crash')} (${Math.round(v.hp)}%)`, 1600);
    void spec;
  }

  policeSeesPlayer(range) {
    return this.police.some((c) => Math.hypot(c.x - this.player.x, c.z - this.player.z) < range);
  }

  vehiclesAndTraffic() {
    const list = this.traffic.concat(this.police).map((c) => ({ x: c.x, z: c.z }));
    this.vehicles.forEach((v, i) => { if (i !== this.active) list.push({ x: v.x, z: v.z }); });
    return list;
  }

  updateTrafficAll(dt) {
    const env = { clock: this.clock, graph: this.layout, rand: Math.random };
    updateTraffic(this.traffic.concat(this.police), dt, env);
  }

  updatePedestriansAll(dt) {
    const env = {
      clock: this.clock, graph: this.layout, rand: Math.random, pois: PEDESTRIAN_POIS,
      nearestOutgoing: (x, z) => nearestEdgePoint(this.layout.edges, x, z),
    };
    for (const w of this.peds) {
      if (w.state === 'down') {
        w.timer -= dt;
        if (w.timer <= 0) {
          w.state = 'walk';
          const np = nearestEdgePoint(this.layout.edges, w.x, w.z);
          w.edge = np.edge; w.progress = np.progress; w.target = null;
        }
      }
    }
    updatePedestrians(this.peds.filter((w) => w.state !== 'down'), dt, env);
    // Pedestrians dislike cars: a simple sidestep when a car is very close.
  }

  updatePolice(dt) {
    const chasing = this.wanted > 0;
    for (const c of this.police) {
      if (chasing && c.mode !== 'chase') {
        c.mode = 'chase';
      } else if (!chasing && c.mode === 'chase') {
        c.mode = 'patrol';
        const np = nearestEdgePoint(this.layout.edges, c.x, c.z);
        c.edge = np.edge; c.progress = np.progress;
        placeTrafficCar(c);
      }
      if (c.mode !== 'chase') continue;
      const target = this.active >= 0 ? this.vehicles[this.active] : this.player;
      updateChase(c, target, dt, VEHICLES.sedan);
      const pos = { x: c.x, z: c.z };
      resolveCollisions(this.layout, pos, carRadius(VEHICLES.sedan), 0);
      c.x = pos.x; c.z = pos.z;
    }
    // Arrest when a chasing officer catches a stopped or on-foot player.
    const arrestable = this.active < 0 || Math.abs(this.vehicles[this.active].speed) < 3;
    if (chasing && arrestable && this.police.some((c) => c.mode === 'chase' && Math.hypot(c.x - this.player.x, c.z - this.player.z) < ARREST_RANGE)) {
      this.arrest();
    }
  }

  arrest() {
    this.wanted = 0; this.heat = 0;
    const fine = Math.min(this.economy.money, 1000 + Math.floor(this.economy.money * 0.1));
    this.economy.spend(fine);
    const station = poiPosition('police');
    if (this.active >= 0) this.active = -1;
    Object.assign(this.player, { x: station.x, z: station.z + 12, y: 0, vy: 0, h: 0 });
    for (const c of this.police) { c.mode = 'patrol'; const np = nearestEdgePoint(this.layout.edges, c.x, c.z); c.edge = np.edge; c.progress = np.progress; placeTrafficCar(c); }
    this.showCard(t('wanted') + ' 0', t('arrested'));
  }

  /** Modal story card: pauses the simulation until the player continues. */
  showCard(title, text) {
    this.pause('card');
    this.ui.card(title, text, () => this.unpause('card'));
  }

  addCrime(stars, reason) {
    this.wanted = Math.min(3, this.wanted + stars);
    this.heat = 25;
    this.ui.toast(`${reason} — ${t('wanted')} ${'★'.repeat(this.wanted)}`, 2200);
  }

  updateWanted(dt) {
    if (this.wanted === 0) return;
    const chasing = this.police.some((c) => c.mode === 'chase' && Math.hypot(c.x - this.player.x, c.z - this.player.z) < 90);
    if (!chasing) this.heat -= dt; else this.heat = Math.max(this.heat, 12);
    if (this.heat <= 0) {
      this.wanted = 0;
      for (const c of this.police) c.mode = 'patrol';
    }
  }

  checkInteractions(inp) {
    if (!inp.interact) return;
    const p = this.player;
    if (this.active >= 0) {
      const v = this.vehicles[this.active];
      const fuelPoi = this.nearPoi(v.x, v.z, 'fuel');
      if (fuelPoi) { this.refuel(v); return; }
      if (Math.abs(v.speed) < 3) { this.exitVehicle(); }
      return;
    }
    // Enter the nearest parked vehicle within reach.
    let best = -1, bestD = 4.5;
    this.vehicles.forEach((v, i) => {
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      if (d < bestD && !v.wreck) { best = i; bestD = d; }
    });
    if (best >= 0) { this.enterVehicle(best); return; }

    // Points of interest.
    const poi = this.nearPoi(p.x, p.z);
    if (poi) { this.usePoi(poi); return; }

    // Pedestrians nearby: talk.
    let talker = null, td = 2.6;
    for (const w of this.peds) {
      const d = Math.hypot(w.x - p.x, w.z - p.z);
      if (d < td && w.state !== 'down') { talker = w; td = d; }
    }
    if (talker) {
      const lines = DIALOGUE[getLanguage()] || DIALOGUE.en;
      this.ui.dialog(t('ped'), lines[Math.floor(Math.random() * lines.length)]);
    }
  }

  nearPoi(x, z, kind = null) {
    for (const def of POI_DEFS) {
      if (kind && def.kind !== kind) continue;
      const pos = poiPosition(def.id);
      if (Math.hypot(pos.x - x, pos.z - z) < def.radius + 2) return def;
    }
    return null;
  }

  usePoi(def) {
    if (this.tracker.currentObjective && this.tracker.currentObjective.type === 'pickup' && def.id === this.tracker.currentObjective.poi) {
      return; // mission pickup takes precedence (handled by the tracker)
    }
    switch (def.kind) {
      case 'shop': this.openClothingShop(); break;
      case 'garage': this.openGarage(); break;
      case 'hospital': {
        if (this.player.hp >= 100) { this.ui.toast(loc(def.name)); break; }
        const fee = Math.max(200, this.economy.repairCost(100 - this.player.hp));
        if (this.economy.spend(fee)) { this.player.hp = 100; this.ui.toast(`${loc(def.name)} ✓`); }
        else this.ui.toast(t('notEnoughMoney'));
        break;
      }
      case 'fuel': this.ui.toast(t('refuel')); break;
      default: this.ui.toast(loc(def.name));
    }
  }

  enterVehicle(i) {
    this.active = i;
    const v = this.vehicles[i];
    Object.assign(this.player, { x: v.x, z: v.z, h: v.h });
    this.ui.toast(t('enterVehicle').split(' (')[0]);
  }

  exitVehicle() {
    const v = this.vehicles[this.active];
    const l = leftOf(v.h);
    const p = this.player;
    p.x = v.x + l.x * 2.2; p.z = v.z + l.z * 2.2; p.h = v.h; p.y = 0; p.vy = 0;
    this.active = -1;
    v.speed = 0;
    this.ui.toast(t('exitVehicle').split(' (')[0]);
  }

  refuel(v) {
    const missing = 100 - v.fuel;
    if (missing < 1) { this.ui.toast(`${t('fuel')} ✓`); return; }
    const price = this.economy.refuelCost(missing);
    if (this.economy.spend(price)) { v.fuel = 100; this.ui.toast(`${t('refuel')} · Rs. ${price}`); }
    else this.ui.toast(t('notEnoughMoney'));
  }

  // ----- Shops -----------------------------------------------------------------

  openClothingShop() {
    this.pause('shop');
    this.renderClothing();
  }

  renderClothing() {
    const items = CLOTHING.map((c) => {
      const owned = this.economy.ownedClothing.has(c.id);
      const equipped = this.economy.outfitId === c.id;
      return {
        id: c.id, title: loc({ en: c.name, si: c.nameSi }),
        subtitle: owned ? (equipped ? t('owned') + ' ✓' : t('owned')) : `Rs. ${c.price.toLocaleString('en-US')}`,
        label: owned ? t('equip') : t('buy'), disabled: equipped,
      };
    });
    this.ui.openList(t('shopTitle'), `${t('money')} ${this.economy.money.toLocaleString('en-US')}`, items, (it) => {
      const res = this.economy.buyClothing(it.id);
      if (res.ok) { this.applyOutfit(); this.ui.toast(t(res.reason === 'bought' ? 'bought' : 'equip')); }
      else this.ui.toast(t('notEnoughMoney'));
      this.renderClothing();
    });
  }

  openGarage() {
    this.pause('shop');
    this.renderGarage();
  }

  /** Owned vehicle nearest the garage (used for paint and repair). */
  garageVehicle() {
    const g = poiPosition('garage');
    let best = null, bd = Infinity;
    this.vehicles.forEach((v, i) => {
      const d = Math.hypot(v.x - g.x, v.z - g.z);
      if (d < bd) { best = i; bd = d; }
    });
    return best;
  }

  renderGarage() {
    const items = [];
    for (const spec of Object.values(VEHICLES)) {
      const owned = this.vehicles.some((v) => v.id === spec.id);
      items.push({
        kind: 'vehicle', id: spec.id,
        title: loc({ en: spec.name, si: spec.nameSi }),
        subtitle: owned ? t('owned') : `Rs. ${spec.price.toLocaleString('en-US')} · ${Math.round(spec.maxSpeed * 3.6)} km/h`,
        label: owned ? t('owned') : t('buy'), disabled: owned,
      });
    }
    const gi = this.garageVehicle();
    if (gi !== null) {
      const v = this.vehicles[gi];
      const missing = 100 - v.hp;
      items.push({ kind: 'repair', title: `${t('repairAll')}: ${getVehicle(v.id).name}`, subtitle: `HP ${Math.round(v.hp)}%`, label: t('repair'), disabled: missing < 1 });
      for (const pt of PAINT_OPTIONS) {
        items.push({ kind: 'paint', id: pt.id, title: `${t('paint')}: ${pt.id}`, subtitle: `Rs. ${pt.price}`, label: t('buy'), disabled: v.paint === pt.color });
      }
    }
    this.ui.openList(t('garageTitle'), `${t('money')} ${this.economy.money.toLocaleString('en-US')}`, items, (it) => {
      if (it.kind === 'vehicle') {
        const spec = getVehicle(it.id);
        const g = poiPosition('garage');
        const res = this.economy.buyVehicle(spec.id, new Set(this.vehicles.map((v) => v.id)));
        if (res.ok) {
          this.spawnVehicle(spec.id, g.x - 4, g.z + 14, 0);
          this.ui.toast(`${loc({ en: spec.name, si: spec.nameSi })} ✓`);
        } else this.ui.toast(res.reason === 'funds' ? t('notEnoughMoney') : t('owned'));
      } else if (it.kind === 'repair') {
        const v = this.vehicles[this.garageVehicle()];
        const cost = this.economy.repairCost(100 - v.hp);
        if (this.economy.spend(cost)) { v.hp = 100; v.wreck = false; this.ui.toast(`${t('repairAll')} ✓`); }
        else this.ui.toast(t('notEnoughMoney'));
      } else if (it.kind === 'paint') {
        const v = this.vehicles[this.garageVehicle()];
        const opt = this.economy.paintOption(it.id);
        if (this.economy.spend(opt.price)) { this.repaint(v, opt.color); this.ui.toast(`${t('paint')} ✓`); }
        else this.ui.toast(t('notEnoughMoney'));
      }
      this.renderGarage();
    });
  }

  repaint(v, color) {
    v.paint = color;
    this.scene.remove(v.mesh.group);
    v.mesh = buildVehicleMesh(getVehicle(v.id), color, { plate: `CC-${1001 + this.vehicles.indexOf(v)}` });
    this.scene.add(v.mesh.group);
  }

  // ----- Missions and exploration ----------------------------------------------

  updateMissions(inp) {
    if (!this.tracker || this.tracker.finished) return;
    const p = this.player;
    const events = this.tracker.update({ x: p.x, z: p.z, inVehicle: this.active >= 0, interact: inp.interact, time: this.time });
    for (const ev of events) {
      if (ev.type === 'objective') this.ui.toast(loc(ev.text));
      if (ev.type === 'failed') this.ui.toast(t('missionFailed'));
      if (ev.type === 'complete') {
        this.economy.earn(ev.reward);
        const m = MISSIONS.find((x) => x.id === ev.missionId); // eslint-disable-line no-unused-vars
        this.ui.toast(`${t('missionComplete')} ${t('reward')}: Rs. ${ev.reward.toLocaleString('en-US')}`, 3600);
        const next = this.tracker.nextMainMissionId();
        if (next) {
          this.tracker.start(next, this.time);
          const nm = MISSIONS.find((x) => x.id === next);
          this.showCard(loc(nm.title), loc(nm.intro));
        } else {
          this.ui.toast(t('storyComplete'), 4000);
        }
        void m;
      }
    }
  }

  updateExplorer() {
    if (this.explorerDone) return;
    const p = this.player;
    for (const def of POI_DEFS) {
      if (!def.explore || this.visited.has(def.id)) continue;
      const pos = poiPosition(def.id);
      if (Math.hypot(pos.x - p.x, pos.z - p.z) < def.radius + 4) this.visited.add(def.id);
    }
    if (this.visited.size >= POI_DEFS.filter((d) => d.explore).length) {
      this.explorerDone = true;
      this.economy.earn(SIDE_MISSIONS[0].reward);
      this.ui.toast(`${t('explorerDone')} · Rs. ${SIDE_MISSIONS[0].reward}`, 3600);
    }
  }

  currentTarget() {
    if (this.tracker && !this.tracker.finished) return this.tracker.target();
    const left = POI_DEFS.filter((d) => d.explore && !this.visited.has(d.id));
    if (!left.length) return null;
    const p = this.player;
    left.sort((a, b) => dist(poiPosition(a.id), p) - dist(poiPosition(b.id), p));
    return poiPosition(left[0].id);
  }

  // ----- Visual state ----------------------------------------------------------

  updateMeshes(dt) {
    const p = this.player;
    const inCar = this.active >= 0;
    const night = this.env.night;

    // Player character.
    this.playerMesh.root.visible = !inCar;
    this.playerMesh.root.position.set(p.x, p.y, p.z);
    this.playerMesh.root.rotation.y = p.h;
    animateCharacter(this.playerMesh, {
      speed: this.playerSpeedEstimate(), running: this.input.held.has('run') || this.input.keys.has('ShiftLeft'),
      airborne: !p.onGround && !p.swimming, swimming: p.swimming, seated: false,
    }, dt);

    // Player vehicles.
    this.vehicles.forEach((v, i) => {
      v.mesh.group.position.set(v.x, 0, v.z);
      v.mesh.group.rotation.y = v.h;
      setVehicleLights(v.mesh, { headlights: night > 0.4 || this.env.rainAmount > 0.4, braking: !!v.braking && i === this.active });
    });

    // Headlight cone on the active vehicle at night.
    if (inCar) {
      const v = this.vehicles[this.active];
      const f = forwardOf(v.h);
      this.carLight.position.set(v.x + f.x * 2.2, 1.0, v.z + f.z * 2.2);
      this.carLightTarget.position.set(v.x + f.x * 20, 0, v.z + f.z * 20);
      this.carLight.intensity = night > 0.4 || this.env.rainAmount > 0.4 ? 60 : 0;
    } else {
      this.carLight.intensity = 0;
    }

    // Traffic, police and pedestrians.
    const lampsOn = night > 0.4 || this.env.rainAmount > 0.4;
    const flash = Math.floor(this.time * 4) % 2 === 0;
    for (const c of this.traffic) {
      c.mesh.group.position.set(c.x, 0, c.z);
      c.mesh.group.rotation.y = c.h;
      setVehicleLights(c.mesh, { headlights: lampsOn, braking: c.speed < 1 });
    }
    for (const c of this.police) {
      c.mesh.group.position.set(c.x, 0, c.z);
      c.mesh.group.rotation.y = c.h;
      const chase = c.mode === 'chase';
      if (c.mesh.lightBar) {
        c.mesh.lightBar.red.emissiveIntensity = chase && flash ? 3 : 0.2;
        c.mesh.lightBar.blue.emissiveIntensity = chase && !flash ? 3 : 0.2;
      }
      setVehicleLights(c.mesh, { headlights: lampsOn || chase, braking: false });
    }
    for (const w of this.peds) {
      const moving = w.state === 'walk';
      w.mesh.root.visible = true;
      w.mesh.root.position.set(w.x, 0, w.z);
      w.mesh.root.rotation.y = w.h || 0;
      if (w.state === 'down') { w.mesh.root.rotation.x = -Math.PI / 2; w.mesh.root.position.y = 0.2; }
      else { w.mesh.root.rotation.x = 0; w.mesh.root.position.y = 0; }
      animateCharacter(w.mesh, { speed: moving ? (w.speed || 1.4) : 0, running: false, airborne: false, swimming: false, seated: w.state === 'pause' }, dt);
    }

    // Mission beacon.
    const target = this.currentTarget();
    if (target) {
      this.beacon.visible = true;
      this.beacon.position.set(target.x, 0, target.z);
      this.beacon.rotation.y += dt * 0.8;
      this.beacon.children[0].material.opacity = 0.18 + 0.1 * Math.sin(this.time * 3);
    } else this.beacon.visible = false;

  }

  playerSpeedEstimate() {
    if (this.lastPlayerX === undefined) { this.lastPlayerX = this.player.x; this.lastPlayerZ = this.player.z; this.lastSpeedT = this.time; }
    const dtp = Math.max(1e-3, this.time - this.lastSpeedT);
    const sp = Math.hypot(this.player.x - this.lastPlayerX, this.player.z - this.lastPlayerZ) / dtp;
    this.lastPlayerX = this.player.x; this.lastPlayerZ = this.player.z; this.lastSpeedT = this.time;
    return Math.min(10, sp);
  }

  updateCamera(inp, dt) {
    const c = this.cam;
    const sens = this.settings.sensitivity || 1;
    if (inp.camDX || inp.camDY) {
      c.yaw -= inp.camDX * 0.006 * sens;
      c.pitch = clamp(c.pitch + inp.camDY * 0.004 * sens, 0.05, 1.2);
      c.idle = 0;
    }
    if (inp.zoom) c.dist = clamp(c.dist + inp.zoom * 0.8, 3, 16);
    if (inp.camera) c.first = !c.first;
    if (this.active < 0) c.first = false;

    const inCar = this.active >= 0;
    const tgt = inCar ? this.vehicles[this.active] : this.player;
    // Follow the target's heading when the player is not orbiting.
    if (c.idle > 1.2) c.yaw = lerpAngle(c.yaw, tgt.h, 1 - Math.exp(-1.5 * dt));

    const tx = tgt.x, tz = tgt.z;
    const ty = inCar ? 1.0 : this.player.y;
    if (c.first && inCar) {
      const f = forwardOf(tgt.h);
      this.camera.position.set(tx + f.x * 0.2, ty + 1.25, tz + f.z * 0.2);
      this.camera.lookAt(tx + f.x * 20, ty + 1.0, tz + f.z * 20);
      return;
    }
    const dist = inCar ? Math.max(c.dist, 8) : c.dist;
    const cp = Math.cos(c.pitch);
    const desired = new THREE.Vector3(
      tx + Math.sin(c.yaw) * dist * cp,
      ty + 1.8 + Math.sin(c.pitch) * dist,
      tz + Math.cos(c.yaw) * dist * cp,
    );
    this.camera.position.lerp(desired, 1 - Math.exp(-10 * dt));
    this.camera.lookAt(tx, ty + 1.3, tz);
  }

  // ----- HUD / pause / render -------------------------------------------------

  pause(reason) { this.paused.add(reason); }
  resume() { this.unpause('pause'); this.ui.show('pause', false); }
  closeShop() { this.unpause('shop'); this.ui.closeList(); }
  closeMap() { this.unpause('map'); this.ui.show('mapview', false); }
  unpause(reason) { this.paused.delete(reason); }
  togglePause(reason, mapOnly = false) {
    if (this.paused.has(reason)) this.paused.delete(reason);
    else this.paused.add(reason);
    if (reason === 'map') this.ui.show('mapview', this.paused.has('map'));
    else if (reason === 'pause') this.ui.show('pause', this.paused.has('pause'));
    void mapOnly;
  }

  renderHudIfNeeded(dt, paused) {
    this.hudTimer -= dt;
    if (this.hudTimer > 0 && !paused) return;
    this.hudTimer = 0.1;
    if (!this.economy) return;
    const p = this.player;
    const inCar = this.active >= 0;
    const v = inCar ? this.vehicles[this.active] : null;
    const target = this.currentTarget();
    const obj = this.tracker && !this.tracker.finished ? this.tracker.currentObjective : null;
    const mission = this.tracker && !this.tracker.finished && obj
      ? { title: loc(this.tracker.mission.title), objective: loc(obj.text), distance: target ? dist(target, p) : null }
      : { title: t('sideMission') + ' · ' + loc(SIDE_MISSIONS[0].title), objective: this.explorerDone ? '✓' : `${this.visited.size}/${POI_DEFS.filter((d) => d.explore).length}`, distance: target ? dist(target, p) : null };
    this.ui.updateHud({
      money: this.economy.money, level: 1 + this.tracker.completed.size + Math.min(this.visited.size, 10),
      hp: p.hp, stamina: p.stamina, inCar, fuel: v ? v.fuel : 0, speedKmh: v ? v.speed * 3.6 : 0,
      wanted: this.wanted, weather: this.env.weather, hour: this.clock, mission,
    });
    this.ui.drawMinimap({
      x: p.x, z: p.z, h: inCar ? v.h : p.h,
      traffic: this.traffic.map((c) => ({ x: c.x, z: c.z })),
      police: this.police.map((c) => ({ x: c.x, z: c.z })),
      target,
    });
    if (this.paused.has('map')) this.ui.drawFullMap({ x: p.x, z: p.z, police: this.police, target });
    void paused;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  setQuality(q) {
    this.quality = q;
    const cfg = QUALITY[q];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.pixel));
    this.renderer.shadowMap.enabled = cfg.shadows;
    const sun = this.env.sun;
    sun.shadow.mapSize.set(cfg.shadowMap, cfg.shadowMap);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    this.env.quality = q;
    if (this.built) this.spawnTrafficAndPeds();
  }
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

function turnToward(current, target, maxStep) {
  const d = wrapAngle(target - current);
  return current + clamp(d, -maxStep, maxStep);
}

function lerpAngle(a, b, t) {
  return a + wrapAngle(b - a) * t;
}

export function makeStorage(win = window) {
  return createStorage(win.localStorage);
}

