// DOM user interface: loading, menus, HUD, dialogue, shops, minimap and full map.
import { t, loc, setLanguage } from '../i18n.js';
import { POI_DEFS, GRID, SEA_X, BOUNDS, poiPosition, ROAD_HALF_WIDTH } from '../sim/layout.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(layout) {
    this.layout = layout;
    this.minimap = $('minimap').getContext('2d');
    this.fullmap = $('fullmap').getContext('2d');
    this.toastTimer = null;
    this.dialogTimer = null;
    this.applyI18n();
  }

  applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  }

  /** Re-translate the whole UI when the language changes. */
  setLanguageCode(code) {
    setLanguage(code);
    document.documentElement.lang = code;
    this.applyI18n();
  }

  show(id, on = true) { $(id).classList.toggle('hidden', !on); }

  isMapOpen() { return !$('mapview').classList.contains('hidden'); }

  setLoading(p, text) {
    $('loading-bar').style.width = `${Math.round(p * 100)}%`;
    if (text) $('loading-text').textContent = text;
  }

  setContinueEnabled(on) { $('btn-continue').disabled = !on; }

  toast(text, ms = 2600) {
    const el = $('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  dialog(speaker, text, ms = 4200) {
    $('dialog-speaker').textContent = speaker;
    $('dialog-text').textContent = text;
    $('dialog').classList.remove('hidden');
    clearTimeout(this.dialogTimer);
    this.dialogTimer = setTimeout(() => $('dialog').classList.add('hidden'), ms);
  }

  card(title, text, onContinue) {
    $('card-title').textContent = title;
    $('card-text').textContent = text;
    this.show('card', true);
    const btn = $('card-continue');
    const handler = () => {
      btn.removeEventListener('click', handler);
      this.show('card', false);
      onContinue && onContinue();
    };
    btn.addEventListener('click', handler);
  }

  setSettingsValues(s) {
    $('set-language').value = s.language;
    $('set-quality').value = s.quality;
    $('set-volume').value = s.volume;
    $('set-sens').value = s.sensitivity;
    $('set-fullscreen').checked = !!document.fullscreenElement;
  }

  /** Per-frame HUD update. d: values from the game. */
  updateHud(d) {
    $('money').textContent = `${t('money')} ${d.money.toLocaleString('en-US')}`;
    $('level').textContent = `${t('level')} ${d.level}`;
    $('lbl-hp').textContent = t('hp');
    $('lbl-stamina').textContent = t('stamina');
    $('lbl-fuel').textContent = t('fuel');
    $('bar-hp').style.width = `${Math.max(0, d.hp)}%`;
    $('bar-stamina').style.width = `${Math.max(0, d.stamina)}%`;
    this.show('row-fuel', d.inCar);
    this.show('speedo', d.inCar);
    if (d.inCar) {
      $('bar-fuel').style.width = `${Math.max(0, d.fuel)}%`;
      $('speed-val').textContent = String(Math.round(Math.abs(d.speedKmh)));
    }
    $('weather').textContent = `${t('weather')}: ${t(d.weather)} · ${formatClock(d.hour)}`;
    const wantedEl = $('wanted');
    this.show('wanted', d.wanted > 0);
    if (d.wanted > 0) wantedEl.textContent = `${t('wanted')} ${'★'.repeat(d.wanted)}${'☆'.repeat(3 - d.wanted)}`;

    if (d.mission) {
      $('mission-title').textContent = d.mission.title;
      $('mission-objective').textContent = d.mission.objective;
      $('mission-dist').textContent = d.mission.distance != null ? `${Math.round(d.mission.distance)} m` : '';
    }
  }

  setHudVisible(on) { this.show('hud', on); this.show('loading', false); }

  /** Shop / garage list. items: [{title, subtitle, price, action, label, disabled}] */
  openList(title, moneyText, items, onAction) {
    $('shop-title').textContent = title;
    $('shop-money').textContent = moneyText;
    const list = $('shop-list');
    list.innerHTML = '';
    for (const it of items) {
      const row = document.createElement('div');
      row.className = 'item';
      const info = document.createElement('div');
      info.innerHTML = `<strong></strong><small></small>`;
      info.querySelector('strong').textContent = it.title;
      info.querySelector('small').textContent = it.subtitle || '';
      const btn = document.createElement('button');
      btn.textContent = it.label;
      btn.disabled = !!it.disabled;
      btn.addEventListener('click', () => onAction(it));
      row.append(info, btn);
      list.appendChild(row);
    }
    this.show('shop', true);
  }

  closeList() { this.show('shop', false); }

  /** Draw the minimap centred on the player, north-up. */
  drawMinimap(p) {
    const ctx = this.minimap;
    const size = 200;
    const range = 260; // metres across the minimap
    const s = size / range;
    const ox = p.x, oz = p.z;
    const toX = (x) => size / 2 + (x - ox) * s;
    const toY = (z) => size / 2 + (z - oz) * s;
    this.drawWorld(ctx, size, toX, toY, s * 1.0);
    // Traffic, police, targets, player.
    for (const c of p.traffic) dot(ctx, toX(c.x), toY(c.z), 2.5, '#c8c8c8');
    for (const c of p.police) dot(ctx, toX(c.x), toY(c.z), 3.5, '#4da3ff');
    if (p.target) dot(ctx, toX(p.target.x), toY(p.target.z), 4.5, '#ffd740');
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-p.h); // forward = (-sin h, -cos h) on screen (x right, y down)
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawFullMap(p) {
    const ctx = this.fullmap;
    const size = 640;
    const minX = BOUNDS.minX, maxX = BOUNDS.maxX, minZ = BOUNDS.minZ, maxZ = BOUNDS.maxZ;
    const s = Math.min(size / (maxX - minX), size / (maxZ - minZ));
    const toX = (x) => (x - minX) * s;
    const toY = (z) => (z - minZ) * s;
    this.drawWorld(ctx, size, toX, toY, s, true);
    ctx.font = 'bold 14px sans-serif';
    for (const poi of POI_DEFS) {
      const pos = poiPosition(poi.id);
      dot(ctx, toX(pos.x), toY(pos.z), 6, '#ffb74d');
      ctx.fillStyle = '#fff';
      ctx.fillText(loc(poi.name), toX(pos.x) + 8, toY(pos.z) + 4);
    }
    for (const c of p.police) dot(ctx, toX(c.x), toY(c.z), 4, '#4da3ff');
    if (p.target) dot(ctx, toX(p.target.x), toY(p.target.z), 7, '#ffd740');
    dot(ctx, toX(p.x), toY(p.z), 6, '#ff4d4d');
  }

  drawWorld(ctx, size, toX, toY, s, full = false) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#7d9b5e';
    ctx.fillRect(0, 0, size, size);
    // Sea.
    ctx.fillStyle = '#1b7ba3';
    ctx.fillRect(toX(SEA_X), 0, size, size);
    ctx.fillStyle = '#e6d3a3';
    ctx.fillRect(toX(400), 0, toX(SEA_X) - toX(400), size);
    // Roads.
    ctx.strokeStyle = '#3b3f46';
    ctx.lineWidth = Math.max(2, ROAD_HALF_WIDTH * 2 * s);
    for (const r of this.layout.roads) {
      ctx.beginPath();
      ctx.moveTo(toX(r.x0), toY(r.z0));
      ctx.lineTo(toX(r.x1), toY(r.z1));
      ctx.stroke();
    }
    // Blocks as subtle shading for orientation.
    ctx.fillStyle = 'rgba(60,50,40,0.35)';
    for (const b of this.layout.buildings) {
      ctx.fillRect(toX(b.x0), toY(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s);
    }
    if (full) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`N ↑  ${GRID.length}×${GRID.length} grid`, 8, 18);
    }
    ctx.restore();
  }
}

function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function formatClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
