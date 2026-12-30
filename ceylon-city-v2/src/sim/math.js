// Small math helpers shared by simulation and rendering code.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// Frame-rate independent exponential smoothing.
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function dist2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

// Deterministic PRNG (mulberry32) so the city layout is identical every run.
export function rng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Heading convention used everywhere in the simulation:
// forward = (-sin h, -cos h); h = 0 faces -Z (Three.js default forward for our models).
export function forwardOf(h) {
  return { x: -Math.sin(h), z: -Math.cos(h) };
}
// Left of travel (left-hand traffic and walking side in Sri Lanka).
export function leftOf(h) {
  const f = forwardOf(h);
  return { x: f.z, z: -f.x };
}
// Heading that faces a direction vector (dx, dz).
export function headingOf(dx, dz) {
  return Math.atan2(-dx, -dz);
}
