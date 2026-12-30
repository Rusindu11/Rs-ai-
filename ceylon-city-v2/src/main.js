// Entry point: renderer, UI wiring, settings, menus and the frame loop.
import * as THREE from 'three';
import { Game, makeStorage } from './game.js';
import { UI } from './ui/ui.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { buildLayout } from './sim/layout.js';
import { setLanguage, loc } from './i18n.js';
import { MISSIONS } from './sim/missions.js';

const SETTINGS_KEY = 'ceylon-city-v2-settings';
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

function loadSettings() {
  const defaults = {
    language: 'en',
    quality: isMobile ? 'low' : 'medium',
    volume: 0.6,
    sensitivity: 1,
  };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return defaults;
  }
}

async function boot() {
  const settings = loadSettings();
  setLanguage(settings.language);

  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.quality !== 'low', powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = settings.quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 1400);
  camera.position.set(-75, 8, 30);
  camera.lookAt(-75, 1, 9);

  const layout = buildLayout(2026);
  const ui = new UI(layout);
  const input = new Input(window);
  const audio = new Audio();
  audio.setVolume(settings.volume);
  const storage = makeStorage(window);
  const game = new Game({ scene, camera, renderer, ui, input, audio, storage, settings, layout });

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, game.quality === 'high' ? 1.5 : game.quality === 'medium' ? 1.25 : 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  // ----- Loading -------------------------------------------------------------
  ui.setLoading(0, '');
  await game.init((p, text) => ui.setLoading(p, text));
  ui.setContinueEnabled(storage.exists());
  ui.setSettingsValues(settings);
  ui.show('loading', false);
  ui.show('menu', true);
  resize();

  let gameStarted = false;
  const showSettings = (fromGame) => {
    ui.setSettingsValues(settings);
    ui.show('settings', true);
    settings._fromGame = fromGame;
  };
  const saveSettings = () => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage may be unavailable */ }
  };

  const startIntro = () => {
    const m = MISSIONS[0];
    game.showCard(loc(m.title), loc(m.intro));
  };

  // ----- Main menu ----------------------------------------------------------
  document.querySelectorAll('[data-menu]').forEach((el) => {
    el.addEventListener('click', () => {
      const a = el.dataset.menu;
      audio.init();
      if (a === 'new') {
        game.newGame();
        gameStarted = true;
        ui.show('menu', false);
        ui.setHudVisible(true);
        startIntro();
      } else if (a === 'continue') {
        if (game.loadGame()) {
          gameStarted = true;
          ui.show('menu', false);
          ui.setHudVisible(true);
        }
      } else if (a === 'settings') {
        showSettings(false);
      } else if (a === 'back') {
        ui.show('settings', false);
        if (gameStarted) ui.show('pause', true);
        else ui.show('menu', true);
        saveSettings();
      }
    });
  });

  // ----- Pause menu and HUD buttons ----------------------------------------
  document.querySelectorAll('[data-pause]').forEach((el) => {
    el.addEventListener('click', () => {
      const a = el.dataset.pause;
      if (!gameStarted) return;
      if (a === 'pause') { game.pause('pause'); ui.show('pause', true); }
      else if (a === 'resume') game.resume();
      else if (a === 'save') game.saveGame();
      else if (a === 'settings') showSettings(true);
      else if (a === 'menu') {
        game.resume();
        game.paused.clear();
        gameStarted = false;
        ui.show('pause', false);
        ui.setHudVisible(false);
        ui.show('menu', true);
        ui.setContinueEnabled(storage.exists());
      }
    });
  });
  document.getElementById('shop-close').addEventListener('click', () => game.closeShop());
  document.getElementById('map-close').addEventListener('click', () => game.closeMap());

  // ----- Settings ------------------------------------------------------------
  document.getElementById('set-language').addEventListener('change', (e) => {
    settings.language = e.target.value;
    setLanguage(settings.language);
    ui.setLanguageCode(settings.language);
    ui.setSettingsValues(settings);
    saveSettings();
  });
  document.getElementById('set-quality').addEventListener('change', (e) => {
    settings.quality = e.target.value;
    game.setQuality(settings.quality);
    resize();
    saveSettings();
  });
  document.getElementById('set-volume').addEventListener('input', (e) => {
    settings.volume = Number(e.target.value);
    audio.setVolume(settings.volume);
    saveSettings();
  });
  document.getElementById('set-sens').addEventListener('input', (e) => {
    settings.sensitivity = Number(e.target.value);
    saveSettings();
  });
  document.getElementById('set-fullscreen').addEventListener('change', async (e) => {
    try {
      if (e.target.checked) await document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
    } catch { e.target.checked = !!document.fullscreenElement; }
  });
  document.addEventListener('fullscreenchange', () => {
    document.getElementById('set-fullscreen').checked = !!document.fullscreenElement;
  });

  // ----- Frame loop ------------------------------------------------------------
  game.setQuality(settings.quality);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Expose for debugging and automated checks.
  window.__ceylon = { game, ui, settings };
}

boot().catch((err) => {
  console.error(err);
  const el = document.getElementById('loading-text');
  if (el) el.textContent = `Error: ${err.message}`;
});
