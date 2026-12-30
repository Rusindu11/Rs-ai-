// Day/night cycle, sun and shadows, sky colour, fog, clouds, rain and weather.
import * as THREE from 'three';
import { clamp } from '../sim/math.js';

const DAY_SKY = new THREE.Color('#8fcdf2');
const NIGHT_SKY = new THREE.Color('#0b1030');
const DUSK = new THREE.Color('#f08c5a');
const DIM = new THREE.Color('#5d6670');

const WEATHER = {
  clear: { fog: 0.0009, rain: 0, dim: 1, cloud: 0.6 },
  cloudy: { fog: 0.0013, rain: 0, dim: 0.75, cloud: 1 },
  rain: { fog: 0.0024, rain: 1, dim: 0.5, cloud: 1 },
  fog: { fog: 0.0065, rain: 0, dim: 0.6, cloud: 0.7 },
};

export class Environment {
  constructor(scene, { quality = 'medium', rainDrops = 1800 } = {}) {
    this.scene = scene;
    this.weather = 'clear';
    this.rainAmount = 0;
    this.fogTarget = WEATHER.clear.fog;

    this.hemi = new THREE.HemisphereLight(0xbfd9ff, 0x586a4a, 0.6);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.2);
    this.sun.castShadow = true;
    this.sun.shadow.camera.left = -120;
    this.sun.shadow.camera.right = 120;
    this.sun.shadow.camera.top = 120;
    this.sun.shadow.camera.bottom = -120;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 600;
    this.sun.shadow.bias = -0.0008;
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sun, this.sunTarget);
    this.sun.target = this.sunTarget;
    scene.background = DAY_SKY.clone();
    scene.fog = new THREE.FogExp2(DAY_SKY.clone(), WEATHER.clear.fog);

    this.clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.9 });
    const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(cloudGeo, cloudMat);
        m.position.set((k - 1.5) * 9, (k % 2) * 3, (k % 3) * 4);
        m.scale.setScalar(10 + (k % 2) * 4);
        g.add(m);
      }
      g.position.set((i * 137) % 900 - 450, 150 + (i % 4) * 12, (i * 91) % 800 - 400);
      g.userData.speed = 1.5 + (i % 5) * 0.4;
      scene.add(g);
      this.clouds.push(g);
    }

    // Rain as line segments that fall around the player.
    this.rainCount = rainDrops;
    const pos = new Float32Array(rainDrops * 6);
    this.rainBase = new Float32Array(rainDrops * 3);
    for (let i = 0; i < rainDrops; i++) {
      this.rainBase[i * 3] = (Math.random() - 0.5) * 160;
      this.rainBase[i * 3 + 1] = Math.random() * 60;
      this.rainBase[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: '#b8d4ff', transparent: true, opacity: 0.45 });
    this.rain = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    scene.add(this.rain);
    this.quality = quality;
  }

  setWeather(name) {
    if (!WEATHER[name]) return;
    this.weather = name;
    this.fogTarget = WEATHER[name].fog;
  }

  /**
   * hour: game clock 0..24. player: {x, z}. city: object returned by buildCity.
   */
  update(dt, hour, player, city) {
    const theta = (Math.PI * (hour - 6)) / 12;
    const elev = Math.sin(theta);               // -1 (midnight) .. 1 (noon)
    const day = clamp((elev + 0.12) / 0.3, 0, 1); // 0 night, 1 day
    const night = 1 - day;
    this.night = night;
    const warm = clamp(1 - Math.abs(elev) * 3.2, 0, 1); // sunrise/sunset glow
    const w = WEATHER[this.weather];

    // Sun position and light.
    const r = 320;
    this.sun.position.set(player.x - Math.cos(theta) * r, Math.max(20, Math.sin(theta) * r), player.z + 120);
    this.sunTarget.position.set(player.x, 0, player.z);
    this.sun.intensity = (0.05 + day * 1.25) * w.dim;
    this.sun.color.setRGB(1, 1 - warm * 0.25, 1 - warm * 0.45);
    this.sun.castShadow = this.quality !== 'low' && day > 0.02;
    this.hemi.intensity = (0.15 + day * 0.5) * (0.7 + 0.3 * w.dim);

    // Sky and fog colour: blend day/night then add dusk tint.
    const sky = NIGHT_SKY.clone().lerp(DAY_SKY, day).lerp(DUSK, warm * 0.55);
    sky.lerp(DIM, this.rainAmount * 0.35);
    this.scene.background.copy(sky);
    this.scene.fog.color.copy(sky);
    this.scene.fog.density += (this.fogTarget - this.scene.fog.density) * Math.min(1, dt * 0.5);

    if (city && city.setNight) city.setNight(night);

    // Rain intensity eases toward target weather.
    const target = w.rain;
    this.rainAmount += (target - this.rainAmount) * Math.min(1, dt * 0.6);
    this.rain.visible = this.rainAmount > 0.02;
    this.rainMat.opacity = 0.2 + 0.4 * this.rainAmount;
    this.rainGeo.setDrawRange(0, Math.floor(this.rainCount * Math.max(0.15, this.rainAmount)) * 2);
    this.updateRain(dt, player);

    // Clouds drift and wrap around the map.
    for (const c of this.clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 700) c.position.x -= 1400;
    }
    // Clouds take on the night tint.
    for (const c of this.clouds) {
      for (const m of c.children) m.material.color.setRGB(1, 1 - night * 0.7, 1 - night * 0.6);
    }
    this.cloudCover = w.cloud;
  }

  updateRain(dt, player) {
    const p = this.rainGeo.attributes.position;
    const arr = p.array;
    const fall = 28 * dt;
    for (let i = 0; i < this.rainCount; i++) {
      const bx = this.rainBase[i * 3];
      let by = this.rainBase[i * 3 + 1] - fall;
      if (by < 0) by += 60;
      this.rainBase[i * 3 + 1] = by;
      const bz = this.rainBase[i * 3 + 2];
      const x = player.x + bx, y = by, z = player.z + bz;
      arr[i * 6] = x; arr[i * 6 + 1] = y; arr[i * 6 + 2] = z;
      arr[i * 6 + 3] = x - 0.15; arr[i * 6 + 4] = y + 1.1; arr[i * 6 + 5] = z;
    }
    p.needsUpdate = true;
  }
}

export const WEATHER_NAMES = Object.keys(WEATHER);
