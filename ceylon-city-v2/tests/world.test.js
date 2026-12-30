import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLayout, SEA_FLOOR, SEA_X } from '../src/sim/layout.js';
import { groundHeightAt, resolveCollisions, findMantleTarget } from '../src/sim/world.js';

const layout = buildLayout(2026);
const sample = layout.buildings.find((b) => b.id.startsWith('b_')) || layout.buildings[0];

test('ground is 0 on open land and the sea floor past the beach', () => {
  assert.equal(groundHeightAt(layout, -440, -460, 0), 0);
  assert.equal(groundHeightAt(layout, SEA_X + 5, 0, 0), SEA_FLOOR);
});

test('a body at ground level is pushed out of a building', () => {
  const pos = { x: sample.x0 - 0.2, z: sample.cz };
  const contacts = resolveCollisions(layout, pos, 0.5, 0);
  assert.ok(contacts.length >= 1);
  assert.ok(pos.x < sample.x0, 'pushed back out of the wall');
});

test('a body above a roof is not blocked', () => {
  const pos = { x: sample.cx, z: sample.cz };
  const contacts = resolveCollisions(layout, pos, 0.5, sample.top + 1);
  assert.equal(contacts.filter((c) => c.box === sample).length, 0);
});

test('standing on a roof gives roof height', () => {
  assert.equal(groundHeightAt(layout, sample.cx, sample.cz, sample.top), sample.top);
});

test('mantle target found next to a building wall within 8 m rise', () => {
  const pos = { x: sample.x0 - 1, z: sample.cz };
  const target = findMantleTarget(layout, pos.x, pos.z, 0, 8);
  if (sample.top <= 8) assert.equal(target, sample);
  else assert.ok(target === null || target.top <= 8);
});
