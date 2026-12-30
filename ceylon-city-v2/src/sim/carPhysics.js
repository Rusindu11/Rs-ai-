// Arcade-realistic car model (kinematic bicycle + lateral grip).
// Pure functions: no rendering, no globals. Used by the game and by unit tests.
import { clamp, wrapAngle, forwardOf, leftOf } from './math.js';

export function createCarState(x, z, h = 0, hp = 100, fuel = 100) {
  return { x, z, h, speed: 0, lat: 0, yawRate: 0, hp, fuel, wreck: false };
}

/**
 * Advance a car by dt seconds.
 * input: { throttle: -1..1 (+ forward / - reverse or brake), steer: -1..1 (+ = left), handbrake: bool }
 * spec: entry from vehicles.js
 */
export function stepCar(car, input, spec, dt) {
  const throttle = clamp(input.throttle || 0, -1, 1);
  const steer = clamp(input.steer || 0, -1, 1);
  const maxF = spec.maxSpeed;
  let s = car.speed;

  if (car.fuel <= 0) {
    // Out of fuel: coast only.
  } else if (throttle > 0) {
    if (s < -0.5) s += spec.brake * throttle * dt; // braking while reversing
    else s += spec.accel * throttle * Math.max(0, 1 - Math.max(0, s) / maxF) * dt;
  } else if (throttle < 0) {
    if (s > 0.5) s -= spec.brake * -throttle * dt; // service brake
    else s = Math.max(-maxF * 0.35, s - spec.accel * 0.6 * -throttle * dt); // reverse
  }

  if (input.handbrake) {
    s -= Math.sign(s) * spec.brake * 0.8 * dt;
    if (Math.abs(s) < 0.05) s = 0;
  }

  if (throttle === 0 && !input.handbrake) {
    s -= Math.sign(s) * Math.min(Math.abs(s), 1.2 * dt); // rolling resistance
  }
  s -= Math.sign(s) * 0.0006 * s * s * dt; // aerodynamic drag
  s = clamp(s, -maxF * 0.35, maxF * 1.08);
  car.speed = s;

  // Steering: effective steer angle reduces with speed for stability.
  const steerAngle = steer * spec.maxSteer / (1 + Math.abs(s) / 30);
  const yawRate = ((s / spec.wheelbase) * Math.tan(steerAngle)) * 0.7;
  car.yawRate = yawRate;
  car.h = wrapAngle(car.h + yawRate * dt);

  // Lateral grip: sideways velocity decays; hard turns at speed push the car outward (slide).
  const grip = input.handbrake ? spec.grip * 0.25 : spec.grip;
  car.lat = clamp(car.lat - yawRate * s * 0.02 * dt, -8, 8);
  car.lat *= Math.exp(-grip * dt);

  const f = forwardOf(car.h);
  const l = leftOf(car.h);
  car.x += (f.x * s + l.x * car.lat) * dt;
  car.z += (f.z * s + l.z * car.lat) * dt;

  // Fuel burn (per second). Tank is a percentage.
  car.fuel = Math.max(0, car.fuel - (Math.abs(s) * 0.012 + 0.01) * dt);
  if (car.fuel <= 0) car.speed *= Math.exp(-2 * dt);
  return car;
}

/** Radius used for building collision. */
export function carRadius(spec) {
  return Math.max(1.3, spec.size.l * 0.45);
}
