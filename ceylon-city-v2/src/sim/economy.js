// Fictional in-game economy (Sri Lankan rupee used as game currency only: "Rs.").
import { VEHICLES, PAINT_OPTIONS } from './vehicles.js';

export const CLOTHING = [
  { id: 'hoodie_black', name: 'Black Hoodie', nameSi: 'කළු හූඩි', price: 0, shirt: '#16181d', pants: '#2b3445' },
  { id: 'tee_white', name: 'White Tee', nameSi: 'සුදු ටී-ෂර්ට්', price: 1200, shirt: '#e8e8ea', pants: '#3a3f4b' },
  { id: 'sarong_green', name: 'Batik Shirt', nameSi: 'බැටික් කමිසය', price: 2500, shirt: '#2a7d4f', pants: '#8c6b3c' },
  { id: 'kurta_cream', name: 'Cream Kurta', nameSi: 'ක්‍රීම් කුර්තා', price: 3000, shirt: '#efe2c4', pants: '#d9cbb0' },
  { id: 'jersey_red', name: 'Red Jersey', nameSi: 'රතු ජර්සිය', price: 4000, shirt: '#b3202c', pants: '#1c1f26' },
];

export const DEFAULT_CLOTHING = ['hoodie_black'];
export const START_MONEY = 50000;

export class Economy {
  constructor(state = {}) {
    this.money = Number.isFinite(state.money) ? state.money : START_MONEY;
    this.ownedClothing = new Set(state.ownedClothing || DEFAULT_CLOTHING);
    this.outfitId = state.outfitId && this.ownedClothing.has(state.outfitId) ? state.outfitId : DEFAULT_CLOTHING[0];
  }

  earn(amount) { this.money += Math.max(0, Math.round(amount)); }

  /** Deduct money if affordable. Returns true on success. */
  spend(amount) {
    if (amount < 0 || this.money < amount) return false;
    this.money -= amount;
    return true;
  }

  buyClothing(id) {
    const item = CLOTHING.find((c) => c.id === id);
    if (!item) return { ok: false, reason: 'unknown' };
    if (this.ownedClothing.has(id)) { this.outfitId = id; return { ok: true, reason: 'equipped' }; }
    if (!this.spend(item.price)) return { ok: false, reason: 'funds' };
    this.ownedClothing.add(id);
    this.outfitId = id;
    return { ok: true, reason: 'bought' };
  }

  outfit() {
    return CLOTHING.find((c) => c.id === this.outfitId) || CLOTHING[0];
  }

  /** Price of a vehicle (0 for the starter). Returns {ok, reason}. */
  buyVehicle(id, owned) {
    const v = VEHICLES[id];
    if (!v) return { ok: false, reason: 'unknown' };
    if (owned.has(id)) return { ok: false, reason: 'owned' };
    if (!this.spend(v.price)) return { ok: false, reason: 'funds' };
    return { ok: true, reason: 'bought' };
  }

  /** Price for repairing `missingHp` points of damage. */
  repairCost(missingHp) {
    return Math.ceil(Math.max(0, missingHp) * 12);
  }

  refuelCost(missingFuel) {
    return Math.ceil(Math.max(0, missingFuel) * 25);
  }

  paintOption(id) {
    return PAINT_OPTIONS.find((p) => p.id === id);
  }
}
