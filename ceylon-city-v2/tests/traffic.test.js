import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLayout } from '../src/sim/layout.js';
import { lightAt, createTrafficCar, updateTraffic, nearestEdgePoint } from '../src/sim/traffic.js';
import { VEHICLES } from '../src/sim/vehicles.js';
import { rng, forwardOf } from '../src/sim/math.js';

const layout = buildLayout(2026);
const rand = rng(1);
const env = (clock) => ({ clock, graph: layout, rand });

test('signal phases alternate with no conflicting greens', () => {
  for (let t = 0; t < 24; t += 0.5) {
    const x = lightAt(t, 'x'), z = lightAt(t, 'z');
    assert.ok(!(x === 'green' && z === 'green'), `both green at ${t}`);
    assert.ok(!(x === 'green' && z === 'yellow') && !(z === 'green' && x === 'yellow'));
  }
  assert.equal(lightAt(5, 'x'), 'green');
  assert.equal(lightAt(15, 'z'), 'green');
});

test('traffic keeps to the left: car position is left of the road centreline', () => {
  const edge = layout.edges.find((e) => e.id === '0_2>1_2'); // heading +X (east)
  const car = createTrafficCar('t', edge, 10, VEHICLES.sedan, rand);
  // Heading +X: forward = (dx,dz)=(1,0); left = (dz,-dx) = (0,-1) -> negative Z.
  assert.ok(car.z < edge.az, `z=${car.z} should be on the left (-Z) side`);
});

test('cars stop at a red light and do not run it', () => {
  const edge = layout.edges.find((e) => e.id === '0_2>1_2'); // axis x
  const car = createTrafficCar('t', edge, edge.len - 60, VEHICLES.sedan, rand);
  car.cruise = 12;
  car.speed = 12;
  // At clock 14 the x-axis is red.
  for (let i = 0; i < 60 * 12; i++) updateTraffic([car], 1 / 60, env(14));
  assert.ok(car.edge.id === edge.id, 'should still be on the edge (not through junction)');
  assert.ok(car.progress < edge.len - 3, `car stopped before the line at ${car.progress}/${edge.len}`);
  assert.ok(car.speed < 0.5);
});

test('cars on green proceed through the junction and turn onto another edge', () => {
  const edge = layout.edges.find((e) => e.id === '0_2>1_2');
  const car = createTrafficCar('t', edge, edge.len - 30, VEHICLES.sedan, rand);
  car.speed = 10;
  car.cruise = 10;
  for (let i = 0; i < 60 * 6; i++) updateTraffic([car], 1 / 60, env(5)); // x green
  assert.notEqual(car.edge.id, edge.id, 'should have moved to the next edge');
  assert.equal(car.edge.from, '1_2');
});

test('following car keeps a gap', () => {
  const edge = layout.edges.find((e) => e.id === '0_2>1_2');
  const lead = createTrafficCar('a', edge, 80, VEHICLES.sedan, rand);
  const follow = createTrafficCar('b', edge, 60, VEHICLES.sedan, rand);
  lead.cruise = 3; // slow leader
  lead.speed = 3;
  follow.cruise = 14;
  follow.speed = 14;
  const cars = [lead, follow];
  for (let i = 0; i < 60 * 20; i++) updateTraffic(cars, 1 / 60, env(5));
  assert.ok(lead.progress - follow.progress > 4, 'no collision with leader');
});

test('nearestEdgePoint returns a point on a road edge', () => {
  const p = nearestEdgePoint(layout.edges, 3, 1);
  assert.ok(p.edge && p.progress >= 0 && p.progress <= p.edge.len);
});

test('forwardOf matches heading convention', () => {
  const f = forwardOf(0);
  assert.ok(Math.abs(f.z + 1) < 1e-9 && Math.abs(f.x) < 1e-9);
});
