// Collision and ground queries against the static city (buildings + sea).
import { clamp } from './math.js';
import { SEA_X, SEA_FLOOR } from './layout.js';

/** Floor height under a point for a body whose feet are at height y. */
export function groundHeightAt(layout, x, z, y) {
  if (x >= SEA_X) return SEA_FLOOR;
  let g = 0;
  for (const b of layout.buildings) {
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.top <= y + 0.7) {
      if (b.top > g) g = b.top;
    }
  }
  return g;
}

/**
 * Push a vertical cylinder (radius r) out of buildings it overlaps horizontally.
 * Bodies above a roof (feet y >= roof - 0.7) are not blocked. Mutates pos.
 * Returns the list of contacts { box, nx, nz } (normal points away from the box).
 */
export function resolveCollisions(layout, pos, r, y) {
  const contacts = [];
  for (const b of layout.buildings) {
    if (b.top <= y + 0.7) continue;
    const cx = clamp(pos.x, b.x0, b.x1);
    const cz = clamp(pos.z, b.z0, b.z1);
    const dx = pos.x - cx, dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) {
      const d = Math.sqrt(d2);
      const push = r - d;
      const nx = dx / d, nz = dz / d;
      pos.x += nx * push;
      pos.z += nz * push;
      contacts.push({ box: b, nx, nz });
    } else {
      // Centre inside the box: eject through the nearest face.
      const opts = [
        { d: pos.x - b.x0, nx: -1, nz: 0 },
        { d: b.x1 - pos.x, nx: 1, nz: 0 },
        { d: pos.z - b.z0, nx: 0, nz: -1 },
        { d: b.z1 - pos.z, nx: 0, nz: 1 },
      ].sort((a, c) => a.d - c.d)[0];
      pos.x += opts.nx * (opts.d + r);
      pos.z += opts.nz * (opts.d + r);
      contacts.push({ box: b, nx: opts.nx, nz: opts.nz });
    }
  }
  return contacts;
}

/** Keep a point inside the playable map. */
export function clampToBounds(bounds, pos) {
  pos.x = clamp(pos.x, bounds.minX, bounds.maxX);
  pos.z = clamp(pos.z, bounds.minZ, bounds.maxZ);
}

/** Building whose top is within reach to mantle onto from a point, or null. */
export function findMantleTarget(layout, x, z, y, maxRise = 8) {
  let best = null;
  for (const b of layout.buildings) {
    const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1);
    if (Math.hypot(x - cx, z - cz) > 1.6) continue;
    const rise = b.top - y;
    if (rise > 0.7 && rise <= maxRise && (!best || b.top > best.top)) best = b;
  }
  return best;
}
