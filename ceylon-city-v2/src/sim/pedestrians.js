// Pedestrian AI: walks the left pavement, waits at crossings for a WALK signal,
// sometimes detours to visit a shop or landmark, pauses, then continues.
import { SIDEWALK_OFFSET, POI_DEFS, poiPosition } from './layout.js';
import { lightAt } from './traffic.js';

const WALK_SPEED = 1.4;
const VISIT_SPEED = 1.2;

export function createPedestrian(id, edge, progress, rand) {
  return {
    id, edge, progress, speed: WALK_SPEED * (0.85 + rand() * 0.3),
    x: 0, z: 0, h: 0, state: 'walk', next: null, target: null, timer: 0,
    lineIndex: Math.floor(rand() * 5), outfit: null,
  };
}

function place(p) {
  const e = p.edge;
  // Left of travel = (dz, -dx); pavement sits SIDEWALK_OFFSET to the left.
  p.x = e.ax + e.dx * p.progress + e.dz * SIDEWALK_OFFSET;
  p.z = e.az + e.dz * p.progress - e.dx * SIDEWALK_OFFSET;
  p.h = Math.atan2(-e.dx, -e.dz);
}

/** Pick the position a pedestrian is walking to for a visit. */
export function visitTarget(poiId) {
  const pos = poiPosition(poiId);
  return { x: pos.x + 9, z: pos.z + 9 };
}

export function updatePedestrians(peds, dt, env) {
  for (const p of peds) {
    if (p.state === 'walk') {
      if (p.target) {
        // Straight-line walk to a shop/landmark.
        const dx = p.target.x - p.x, dz = p.target.z - p.z;
        const d = Math.hypot(dx, dz);
        const step = VISIT_SPEED * dt;
        if (d <= step) { p.x = p.target.x; p.z = p.target.z; p.state = 'pause'; p.timer = 5 + env.rand() * 4; }
        else { p.x += (dx / d) * step; p.z += (dz / d) * step; p.h = Math.atan2(-dx, -dz); }
        continue;
      }
      p.progress += p.speed * dt;
      if (p.progress >= p.edge.len) {
        // Reached the corner: choose the next street.
        const outs = env.graph.outgoing[p.edge.to] || [];
        let opts = outs.filter((o) => o.to !== p.edge.from);
        if (opts.length === 0) opts = outs;
        p.next = opts[Math.floor(env.rand() * opts.length)];
        p.progress = p.edge.len;
        place(p);
        p.state = 'wait';
        p.timer = 0;
        continue;
      }
      place(p);
    } else if (p.state === 'wait') {
      // Cross only when the road being crossed (perpendicular axis) shows red.
      const crossAxis = p.next.axis === 'x' ? 'z' : 'x';
      if (lightAt(env.clock, crossAxis) === 'red' || p.timer > 25) {
        if (env.rand() < 0.12 && env.pois.length) {
          const poi = env.pois[Math.floor(env.rand() * env.pois.length)];
          p.target = visitTarget(poi);
          p.state = 'walk';
          p.edge = p.next;
          p.progress = 0;
          continue;
        }
        p.edge = p.next;
        p.progress = 0;
        p.state = 'walk';
        place(p);
      } else {
        p.timer += dt;
      }
    } else if (p.state === 'pause') {
      p.timer -= dt;
      if (p.timer <= 0) {
        // Return to the nearest street after a visit.
        p.target = null;
        const outs = env.nearestOutgoing(p.x, p.z);
        p.edge = outs.edge;
        p.progress = outs.progress;
        p.state = 'walk';
        place(p);
      }
    }
  }
}

export const PEDESTRIAN_POIS = POI_DEFS.filter((p) => p.kind === 'shop' || p.kind === 'landmark').map((p) => p.id);
