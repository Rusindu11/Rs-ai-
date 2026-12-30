import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCarState, stepCar } from '../src/sim/carPhysics.js';
import { VEHICLES } from '../src/sim/vehicles.js';

const sedan = VEHICLES.sedan;
const run = (car, input, seconds, spec = sedan) => {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) stepCar(car, input, spec, dt);
  return car;
};

test('throttle accelerates forward (heading 0 faces -Z)', () => {
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1 }, 2);
  assert.ok(car.speed > 5, `speed ${car.speed}`);
  assert.ok(car.z < -5, `z should decrease, got ${car.z}`);
  assert.ok(Math.abs(car.x) < 0.01);
});

test('top speed is respected', () => {
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1 }, 120);
  assert.ok(car.speed <= sedan.maxSpeed * 1.08 + 1e-6);
  assert.ok(car.speed > sedan.maxSpeed * 0.9, `should approach top speed, got ${car.speed}`);
});

test('service brake stops the car (holding brake after standstill would reverse)', () => {
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1 }, 10);
  const dt = 1 / 60;
  let t = 0;
  while (car.speed > 0.5 && t < 10) { stepCar(car, { throttle: -1 }, sedan, dt); t += dt; }
  assert.ok(car.speed <= 0.5, `stopped in ${t}s`);
  assert.ok(t < 5, `braked within 5 s, took ${t}`);
});

test('steering left turns the car left (heading increases)', () => {
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1 }, 3);
  const h0 = car.h;
  run(car, { throttle: 1, steer: 1 }, 1);
  assert.ok(car.h > h0 + 0.1, `heading ${h0} -> ${car.h}`);
});

test('left-hand traffic: moving left of travel is -X when facing -Z', () => {
  // Facing -Z, the car's left is -X. Steering left and driving forward should drift toward -X over time.
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1, steer: 1 }, 4);
  assert.ok(car.x < 0, `expected to drift left, x=${car.x}`);
});

test('out of fuel stops accelerating', () => {
  const car = createCarState(0, 0, 0, 100, 0);
  run(car, { throttle: 1 }, 5);
  assert.ok(car.speed < 0.5);
});

test('fuel burns while moving', () => {
  const car = createCarState(0, 0, 0, 100, 100);
  run(car, { throttle: 1 }, 10);
  assert.ok(car.fuel < 100);
});

test('handbrake shortens speed quickly', () => {
  const car = createCarState(0, 0, 0);
  run(car, { throttle: 1 }, 6);
  const before = car.speed;
  run(car, { handbrake: true }, 1);
  assert.ok(before - car.speed > 5, `dropped ${before - car.speed} m/s`);
});

test('supercar is quicker than tuk-tuk to 36 km/h', () => {
  const tuk = createCarState(0, 0, 0);
  const sc = createCarState(0, 0, 0);
  const dt = 1 / 60;
  let tTuk = null, tSc = null;
  for (let t = 0; t < 30; t += dt) {
    stepCar(tuk, { throttle: 1 }, VEHICLES.tuktuk, dt);
    stepCar(sc, { throttle: 1 }, VEHICLES.supercar, dt);
    if (tTuk === null && tuk.speed >= 10) tTuk = t;
    if (tSc === null && sc.speed >= 10) tSc = t;
  }
  assert.ok(tSc < tTuk, `supercar ${tSc}s vs tuk-tuk ${tTuk}s`);
});
