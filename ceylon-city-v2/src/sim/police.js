// Police AI: patrol like traffic until the player has a wanted level,
// then pursue, and report an arrest when they catch the player.
import { clamp, wrapAngle, forwardOf } from './math.js';

export const ARREST_RANGE = 4.5;

/**
 * Pursue `target` ({x,z}) with a simple steering controller.
 * Returns distance to target after the step.
 */
export function updateChase(car, target, dt, spec) {
  const dx = target.x - car.x;
  const dz = target.z - car.z;
  const d = Math.hypot(dx, dz);
  const desired = Math.atan2(-dx, -dz);
  const diff = wrapAngle(desired - car.h);
  car.h = wrapAngle(car.h + clamp(diff * 3, -2.5, 2.5) * dt);
  // Slow down for sharp turns, speed up when far away.
  let want = Math.min(spec.maxSpeed * 0.95, 6 + d * 0.9);
  if (Math.abs(diff) > 1) want *= 0.45;
  car.speed += clamp(want - car.speed, -10 * dt, 6 * dt);
  car.speed = Math.max(0, car.speed);
  const f = forwardOf(car.h);
  car.x += f.x * car.speed * dt;
  car.z += f.z * car.speed * dt;
  return d;
}

/** Switch a patrol car into pursuit or back to patrol. */
export function setPoliceMode(car, mode) {
  car.mode = mode;
}
