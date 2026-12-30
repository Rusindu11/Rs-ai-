// Traffic AI: cars follow the directed road graph in the left lane,
// obey traffic lights, keep a safe gap to the car ahead and turn at junctions.
import { LANE_OFFSET } from './layout.js';
import { clamp, headingOf } from './math.js';

const DECEL = 6; // comfortable braking, m/s^2

/** Signal state for vehicles travelling along `axis` ('x' or 'z'). clock in seconds. */
export function lightAt(clock, axis) {
  const t = ((clock % 24) + 24) % 24;
  if (axis === 'x') {
    if (t < 10) return 'green';
    if (t < 12) return 'yellow';
    return 'red';
  }
  if (t < 12) return 'red';
  if (t < 22) return 'green';
  return 'yellow';
}

export function createTrafficCar(id, edge, progress, spec, rand, kind = 'traffic', extra = {}) {
  const car = {
    id, kind, mode: 'patrol', spec, edge, progress,
    speed: 0, cruise: 8 + rand() * 6, x: 0, z: 0, h: 0,
    paint: extra.paint || spec.defaultPaint, lights: 0,
  };
  placeTrafficCar(car);
  return car;
}

/** Position and heading for a car from its edge and progress. */
export function placeTrafficCar(car) {
  const e = car.edge;
  const p = clampProgress(car.progress, e.len);
  // Left-of-travel offset: left = (dz, -dx)
  const lx = e.dz * LANE_OFFSET;
  const lz = -e.dx * LANE_OFFSET;
  car.x = e.ax + e.dx * p + lx;
  car.z = e.az + e.dz * p + lz;
  car.h = headingOf(e.dx, e.dz);
}

function clampProgress(p, len) {
  return clamp(p, 0, len);
}

/**
 * Advance all patrol/traffic cars.
 * env: { clock, graph: { outgoing }, rand }  (chase-mode police are skipped here)
 */
export function updateTraffic(cars, dt, env) {
  for (const car of cars) {
    if (car.mode === 'chase') continue;
    const e = car.edge;
    const remaining = e.len - car.progress;
    let target = car.cruise;

    // Traffic lights: stop 5 m before the junction when the signal is red or yellow.
    const light = lightAt(env.clock, e.axis);
    if (light === 'red' || light === 'yellow') {
      if (remaining > 5 && remaining < 45) {
        const canClear = light === 'yellow' && car.speed * 1.5 > remaining; // too close to stop
        if (!canClear) {
          const stopDist = remaining - 5;
          target = Math.min(target, Math.sqrt(Math.max(0, 2 * DECEL * stopDist)));
        }
      } else if (remaining <= 5 && car.speed < 4) {
        target = 0; // already at the stop line and nearly stopped: wait for green
      }
      // Already inside the junction at speed: keep clearing it at cruise speed.
    }

    // Car following on the same edge.
    let ahead = null;
    for (const other of cars) {
      if (other === car || other.edge.id !== e.id || other.mode === 'chase') continue;
      if (other.progress > car.progress && (!ahead || other.progress < ahead.progress)) ahead = other;
    }
    if (ahead) {
      const gap = ahead.progress - car.progress - 5.5;
      if (gap < 3) target = 0;
      else if (gap < 14) target = Math.min(target, Math.max(0, ahead.speed * 0.9 + (gap - 6) * 0.8));
    }

    if (car.stopTimer > 0) {
      car.stopTimer -= dt; // stunned after a collision
      target = 0;
    }

    const diff = target - car.speed;
    car.speed += clamp(diff, -9 * dt, 2.5 * dt);
    car.speed = Math.max(0, car.speed);
    car.progress += car.speed * dt;

    if (car.progress >= e.len) {
      const outs = env.graph.outgoing[e.to] || [];
      let options = outs.filter((o) => o.to !== e.from);
      if (options.length === 0) options = outs;
      const next = options[Math.floor(env.rand() * options.length)];
      car.progress -= e.len;
      car.edge = next;
    }
    placeTrafficCar(car);
  }
}

/** Closest road position for a world point: { edge, progress } (used when a chase ends). */
export function nearestEdgePoint(edges, x, z) {
  let best = null;
  for (const e of edges) {
    const rx = x - e.ax, rz = z - e.az;
    const p = clamp(rx * e.dx + rz * e.dz, 0, e.len);
    const px = e.ax + e.dx * p, pz = e.az + e.dz * p;
    const d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { edge: e, progress: p, d };
  }
  return { edge: best.edge, progress: best.progress };
}
