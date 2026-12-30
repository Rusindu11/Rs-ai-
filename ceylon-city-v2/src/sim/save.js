// Save / load. Versioned JSON so future builds can migrate old saves.
export const SAVE_VERSION = 1;
export const SAVE_KEY = 'ceylon-city-v2-save';

export function serializeSave(data) {
  return JSON.stringify({ version: SAVE_VERSION, savedAt: new Date().toISOString(), ...data });
}

/** Parse and validate a save string. Returns the save object or null if unusable. */
export function parseSave(text) {
  if (!text) return null;
  let obj;
  try { obj = JSON.parse(text); } catch { return null; }
  if (!obj || typeof obj !== 'object') return null;
  if (obj.version !== SAVE_VERSION) return null;
  const p = obj.player;
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  if (!Array.isArray(obj.vehicles) || !Number.isFinite(obj.money)) return null;
  return obj;
}

/** Minimal storage adapter so the logic can run in Node tests. */
export function createStorage(backend) {
  return {
    read() { return backend.getItem(SAVE_KEY); },
    write(text) { backend.setItem(SAVE_KEY, text); },
    clear() { backend.removeItem(SAVE_KEY); },
    exists() { return backend.getItem(SAVE_KEY) !== null; },
  };
}
